import io
import os
import re
import zipfile

import fitz
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from PIL import Image

router = APIRouter()

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "100"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
MAX_RENDERED_PAGES = int(os.getenv("MAX_RENDERED_PAGES", "300"))


@router.get("/")
def health_check():
    return {
        "status": "running",
        "tool": "pdf-to-jpg",
        "engine": "pymupdf-pillow",
    }


def validate_pdf(file: UploadFile, file_bytes: bytes):
    if file.content_type not in ["application/pdf", "application/x-pdf"]:
        raise HTTPException(status_code=400, detail="File must be a PDF")

    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Max size is {MAX_UPLOAD_MB} MB",
        )

    if not file_bytes.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file")


def parse_page_ranges(ranges: str, page_count: int) -> list[int]:
    if not ranges.strip():
        return list(range(page_count))

    pages: list[int] = []
    parts = [part.strip() for part in ranges.split(",") if part.strip()]

    for part in parts:
        if re.fullmatch(r"\d+", part):
            start = end = int(part)
        elif re.fullmatch(r"\d+\s*-\s*\d+", part):
            start_text, end_text = re.split(r"\s*-\s*", part)
            start = int(start_text)
            end = int(end_text)
        else:
            raise HTTPException(status_code=400, detail="Use page numbers like 1,3,5-8")

        if start < 1 or end < 1 or start > end:
            raise HTTPException(status_code=400, detail=f"Invalid range: {part}")

        if end > page_count:
            raise HTTPException(
                status_code=400,
                detail=f"Range {part} exceeds the PDF's {page_count} pages",
            )

        pages.extend(range(start - 1, end))

    return pages


def render_page_to_jpg(page: fitz.Page, dpi: int, quality: int) -> bytes:
    pixmap = page.get_pixmap(dpi=dpi, alpha=False)
    image = Image.frombytes("RGB", [pixmap.width, pixmap.height], pixmap.samples)
    output = io.BytesIO()
    image.save(output, format="JPEG", quality=quality, optimize=True, progressive=True)
    return output.getvalue()


@router.post("/convert")
async def convert_pdf_to_jpg(
    file: UploadFile = File(...),
    ranges: str = Form(""),
    dpi: int = Form(180),
    quality: int = Form(92),
):
    dpi = max(72, min(400, dpi))
    quality = max(1, min(100, quality))

    file_bytes = await file.read()
    validate_pdf(file, file_bytes)

    doc = None

    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")

        if len(doc) == 0:
            raise HTTPException(status_code=400, detail="PDF has no pages")

        selected_pages = parse_page_ranges(ranges, len(doc))

        if len(selected_pages) > MAX_RENDERED_PAGES:
            raise HTTPException(
                status_code=400,
                detail=f"Select no more than {MAX_RENDERED_PAGES} pages at once",
            )

        rendered = [
            (page_index + 1, render_page_to_jpg(doc[page_index], dpi, quality))
            for page_index in selected_pages
        ]
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"PDF conversion failed: {str(exc)}") from exc
    finally:
        if doc is not None:
            doc.close()

    if len(rendered) == 1:
        page_number, data = rendered[0]
        filename = f"page-{page_number}.jpg"
        media_type = "image/jpeg"
        output_kind = "file"
    else:
        zip_buffer = io.BytesIO()

        with zipfile.ZipFile(zip_buffer, mode="w", compression=zipfile.ZIP_DEFLATED) as archive:
            for page_number, data in rendered:
                archive.writestr(f"page-{page_number}.jpg", data)

        data = zip_buffer.getvalue()
        filename = "razex-pdf-pages-jpg.zip"
        media_type = "application/zip"
        output_kind = "zip"

    return StreamingResponse(
        io.BytesIO(data),
        media_type=media_type,
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
            "X-Page-Count": str(len(rendered)),
            "X-Rendered-Pages": str(len(rendered)),
            "X-Output-Size": str(len(data)),
            "X-Output-Kind": output_kind,
            "X-DPI": str(dpi),
            "X-Quality": str(quality),
        },
    )
