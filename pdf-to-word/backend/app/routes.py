import io
import os
import re
import shutil
import tempfile
from pathlib import Path

import fitz
from docx import Document
from docx.shared import Inches
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from pdf2docx import Converter

router = APIRouter()

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "100"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
MAX_CONVERTED_PAGES = int(os.getenv("MAX_CONVERTED_PAGES", "120"))
SCAN_TEXT_THRESHOLD = int(os.getenv("SCAN_TEXT_THRESHOLD", "30"))


@router.get("/")
def health_check():
    return {
        "status": "running",
        "tool": "pdf-to-word",
        "engine": "pdf2docx-pymupdf",
        "ocr": bool(find_tesseract()[0]),
    }


def find_tesseract() -> tuple[str | None, str | None]:
    executable = shutil.which("tesseract")
    candidate_roots = [
        Path(os.getenv("ProgramFiles", "")) / "Tesseract-OCR",
        Path(os.getenv("ProgramFiles(x86)", "")) / "Tesseract-OCR",
    ]

    if executable is None:
        for root in candidate_roots:
            candidate = root / "tesseract.exe"
            if candidate.exists():
                executable = str(candidate)
                break

    if executable is None:
        return None, None

    executable_path = Path(executable)
    tessdata = executable_path.parent / "tessdata"

    if not tessdata.exists():
        for root in candidate_roots:
            candidate = root / "tessdata"
            if candidate.exists():
                tessdata = candidate
                break

    os.environ["PATH"] = f"{executable_path.parent}{os.pathsep}{os.environ.get('PATH', '')}"
    os.environ.setdefault("TESSDATA_PREFIX", str(tessdata))

    return str(executable_path), str(tessdata) if tessdata.exists() else None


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


def selected_text_length(doc: fitz.Document, pages: list[int]) -> int:
    return sum(len(doc[index].get_text("text").strip()) for index in pages)


def create_selected_pdf(doc: fitz.Document, pages: list[int], output_path: Path):
    selected = fitz.open()
    try:
        for page_index in pages:
            selected.insert_pdf(doc, from_page=page_index, to_page=page_index)
        selected.save(output_path, garbage=4, deflate=True)
    finally:
        selected.close()


def create_ocr_pdf(source_path: Path, output_path: Path, tessdata: str | None) -> bool:
    source = fitz.open(source_path)
    output = fitz.open()
    text_blocks = 0

    try:
        for page in source:
            pixmap = page.get_pixmap(dpi=220, alpha=False)
            page_pdf = pixmap.pdfocr_tobytes(
                compress=True,
                language="eng",
                tessdata=tessdata,
            )
            page_doc = fitz.open(stream=page_pdf, filetype="pdf")
            text_blocks += len(page_doc[0].get_text("words"))
            output.insert_pdf(page_doc)
            page_doc.close()

        output.save(output_path, garbage=4, deflate=True)
    finally:
        output.close()
        source.close()

    return text_blocks > 0


def convert_with_pdf2docx(source_path: Path, output_path: Path):
    converter = Converter(str(source_path))
    try:
        converter.convert(str(output_path), start=0, end=None, multi_processing=False)
    finally:
        converter.close()


def create_visual_fallback_docx(source_path: Path, output_path: Path):
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.25)
    section.bottom_margin = Inches(0.25)
    section.left_margin = Inches(0.25)
    section.right_margin = Inches(0.25)
    usable_width = section.page_width - section.left_margin - section.right_margin

    source = fitz.open(source_path)

    try:
        for page_index, page in enumerate(source):
            if page_index:
                doc.add_page_break()

            pixmap = page.get_pixmap(dpi=170, alpha=False)
            png_bytes = pixmap.tobytes("png")
            run = doc.add_paragraph().add_run()
            run.add_picture(io.BytesIO(png_bytes), width=usable_width)

            text = page.get_text("text").strip()
            if text:
                paragraph = doc.add_paragraph()
                paragraph.style = doc.styles["Normal"]
                paragraph.add_run(text)
    finally:
        source.close()

    doc.save(output_path)


@router.post("/convert")
async def convert_pdf_to_word(
    file: UploadFile = File(...),
    mode: str = Form("auto"),
    ranges: str = Form(""),
):
    if mode not in ["auto", "editable", "ocr", "visual"]:
        raise HTTPException(status_code=400, detail="Mode must be auto, editable, ocr, or visual")

    file_bytes = await file.read()
    validate_pdf(file, file_bytes)

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        source_path = tmp_path / "source.pdf"
        selected_path = tmp_path / "selected.pdf"
        ocr_path = tmp_path / "ocr.pdf"
        output_path = tmp_path / "converted.docx"
        source_path.write_bytes(file_bytes)

        source_doc = fitz.open(source_path)
        try:
            pages = parse_page_ranges(ranges, len(source_doc))

            if not pages:
                raise HTTPException(status_code=400, detail="No pages selected")

            if len(pages) > MAX_CONVERTED_PAGES:
                raise HTTPException(
                    status_code=400,
                    detail=f"Select no more than {MAX_CONVERTED_PAGES} pages at once",
                )

            text_length = selected_text_length(source_doc, pages)
            create_selected_pdf(source_doc, pages, selected_path)
            page_count = len(source_doc)
        finally:
            source_doc.close()

        fallback_used = False
        ocr_applied = False
        conversion_source = selected_path

        try:
            should_ocr = mode == "ocr" or (mode == "auto" and text_length < SCAN_TEXT_THRESHOLD)

            if should_ocr:
                tesseract_path, tessdata = find_tesseract()
                if tesseract_path:
                    ocr_applied = create_ocr_pdf(selected_path, ocr_path, tessdata)
                    conversion_source = ocr_path
                elif mode == "ocr":
                    fallback_used = True

            if mode == "visual":
                create_visual_fallback_docx(conversion_source, output_path)
            else:
                convert_with_pdf2docx(conversion_source, output_path)

            if not output_path.exists() or output_path.stat().st_size == 0:
                raise RuntimeError("DOCX output was empty")
        except Exception:
            fallback_used = True
            create_visual_fallback_docx(conversion_source, output_path)

        output_bytes = output_path.read_bytes()

    return StreamingResponse(
        io.BytesIO(output_bytes),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={
            "Content-Disposition": "attachment; filename=razex-converted.docx",
            "X-Page-Count": str(page_count),
            "X-Converted-Pages": str(len(pages)),
            "X-Output-Size": str(len(output_bytes)),
            "X-Mode": mode,
            "X-OCR-Applied": str(ocr_applied).lower(),
            "X-Fallback-Used": str(fallback_used).lower(),
        },
    )
