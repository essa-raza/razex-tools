import io
import os
import re
import zipfile

import fitz
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

router = APIRouter()

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "80"))
MAX_TOTAL_MB = int(os.getenv("MAX_TOTAL_MB", "160"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
MAX_TOTAL_BYTES = MAX_TOTAL_MB * 1024 * 1024
MAX_FILES = int(os.getenv("MAX_FILES", "20"))


@router.get("/")
def health_check():
    return {
        "status": "running",
        "tool": "pdf-merge-split",
        "engine": "pymupdf",
    }


def validate_pdf(file: UploadFile, file_bytes: bytes):
    if file.content_type not in ["application/pdf", "application/x-pdf"]:
        raise HTTPException(status_code=400, detail=f"{file.filename} must be a PDF")

    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"{file.filename} is too large. Max size is {MAX_UPLOAD_MB} MB",
        )

    if not file_bytes.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail=f"{file.filename} is not a valid PDF")


def open_pdf(file: UploadFile, file_bytes: bytes):
    try:
        return fitz.open(stream=file_bytes, filetype="pdf")
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"{file.filename} could not be opened as a PDF",
        ) from exc


def save_pdf(doc: fitz.Document) -> bytes:
    output = io.BytesIO()
    doc.save(output, garbage=4, deflate=True, clean=True)
    return output.getvalue()


def parse_page_ranges(ranges: str, page_count: int) -> list[int]:
    if not ranges.strip():
        raise HTTPException(status_code=400, detail="Enter at least one page or range")

    pages: list[int] = []
    parts = [part.strip() for part in ranges.split(",") if part.strip()]

    for part in parts:
        if re.fullmatch(r"\d+", part):
            page = int(part)
            start = end = page
        elif re.fullmatch(r"\d+\s*-\s*\d+", part):
            start_text, end_text = re.split(r"\s*-\s*", part)
            start = int(start_text)
            end = int(end_text)
        else:
            raise HTTPException(
                status_code=400,
                detail="Use page numbers like 1,3,5-8",
            )

        if start < 1 or end < 1 or start > end:
            raise HTTPException(status_code=400, detail=f"Invalid range: {part}")

        if end > page_count:
            raise HTTPException(
                status_code=400,
                detail=f"Range {part} exceeds the PDF's {page_count} pages",
            )

        pages.extend(range(start - 1, end))

    return pages


def zip_pages(doc: fitz.Document) -> bytes:
    output = io.BytesIO()

    with zipfile.ZipFile(output, mode="w", compression=zipfile.ZIP_DEFLATED) as archive:
        for page_index in range(len(doc)):
            page_doc = fitz.open()
            page_doc.insert_pdf(doc, from_page=page_index, to_page=page_index)
            archive.writestr(f"page-{page_index + 1}.pdf", save_pdf(page_doc))
            page_doc.close()

    return output.getvalue()


@router.post("/merge-pdfs")
async def merge_pdfs(files: list[UploadFile] = File(...)):
    if len(files) < 2:
        raise HTTPException(status_code=400, detail="Upload at least two PDFs to merge")

    if len(files) > MAX_FILES:
        raise HTTPException(status_code=400, detail=f"Upload no more than {MAX_FILES} PDFs")

    file_payloads = []
    total_size = 0

    for file in files:
        file_bytes = await file.read()
        validate_pdf(file, file_bytes)
        total_size += len(file_bytes)

        if total_size > MAX_TOTAL_BYTES:
            raise HTTPException(
                status_code=400,
                detail=f"Combined files are too large. Max total is {MAX_TOTAL_MB} MB",
            )

        file_payloads.append((file, file_bytes))

    merged = fitz.open()
    page_count = 0

    try:
        for file, file_bytes in file_payloads:
            source = open_pdf(file, file_bytes)
            page_count += len(source)
            merged.insert_pdf(source)
            source.close()

        output_bytes = save_pdf(merged)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"PDF merge failed: {str(exc)}") from exc
    finally:
        merged.close()

    return StreamingResponse(
        io.BytesIO(output_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": "attachment; filename=razex-merged.pdf",
            "X-File-Count": str(len(files)),
            "X-Page-Count": str(page_count),
            "X-Output-Size": str(len(output_bytes)),
            "X-Mode": "merge",
        },
    )


@router.post("/split-pdf")
async def split_pdf(
    file: UploadFile = File(...),
    mode: str = Form("pages"),
    ranges: str = Form(""),
):
    if mode not in ["pages", "ranges"]:
        raise HTTPException(status_code=400, detail="Split mode must be pages or ranges")

    file_bytes = await file.read()
    validate_pdf(file, file_bytes)

    doc = open_pdf(file, file_bytes)

    try:
        if len(doc) == 0:
            raise HTTPException(status_code=400, detail="PDF has no pages")

        if mode == "pages":
            output_bytes = zip_pages(doc)
            media_type = "application/zip"
            filename = "razex-split-pages.zip"
            page_count = len(doc)
        else:
            selected_pages = parse_page_ranges(ranges, len(doc))
            output_doc = fitz.open()

            for page_index in selected_pages:
                output_doc.insert_pdf(doc, from_page=page_index, to_page=page_index)

            output_bytes = save_pdf(output_doc)
            output_doc.close()
            media_type = "application/pdf"
            filename = "razex-extracted-pages.pdf"
            page_count = len(selected_pages)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"PDF split failed: {str(exc)}") from exc
    finally:
        doc.close()

    return StreamingResponse(
        io.BytesIO(output_bytes),
        media_type=media_type,
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
            "X-File-Count": "1",
            "X-Page-Count": str(page_count),
            "X-Output-Size": str(len(output_bytes)),
            "X-Mode": mode,
        },
    )
