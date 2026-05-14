import io
import os
import shutil
from dataclasses import dataclass
from pathlib import Path

import fitz
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from PIL import Image, ImageOps, UnidentifiedImageError

router = APIRouter()

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "40"))
MAX_TOTAL_MB = int(os.getenv("MAX_TOTAL_MB", "160"))
MAX_FILES = int(os.getenv("MAX_FILES", "60"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
MAX_TOTAL_BYTES = MAX_TOTAL_MB * 1024 * 1024
POINTS_PER_PIXEL = 72 / 96

ALLOWED_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}


@dataclass
class OcrResult:
    applied: bool = False
    text_blocks: int = 0


@router.get("/")
def health_check():
    return {
        "status": "running",
        "tool": "jpg-to-pdf",
        "engine": "pillow-pymupdf",
        "ocr": "optional-tesseract",
    }


def validate_image(file: UploadFile, file_bytes: bytes):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"{file.filename} must be a JPG, PNG, or WEBP image",
        )

    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"{file.filename} is too large. Max size is {MAX_UPLOAD_MB} MB",
        )


def normalize_image(file: UploadFile, file_bytes: bytes) -> tuple[bytes, int, int]:
    try:
        image = Image.open(io.BytesIO(file_bytes))
        image = ImageOps.exif_transpose(image)

        if image.mode not in ("RGB", "L"):
            image = image.convert("RGB")
        elif image.mode == "L":
            image = image.convert("RGB")

        output = io.BytesIO()
        image.save(output, format="JPEG", quality=92, optimize=True)
        return output.getvalue(), image.width, image.height
    except UnidentifiedImageError as exc:
        raise HTTPException(
            status_code=400,
            detail=f"{file.filename} could not be opened as an image",
        ) from exc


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


def append_standard_page(
    output_doc: fitz.Document,
    image_bytes: bytes,
    width: int,
    height: int,
):
    page_width = width * POINTS_PER_PIXEL
    page_height = height * POINTS_PER_PIXEL
    page = output_doc.new_page(width=page_width, height=page_height)
    page.insert_image(page.rect, stream=image_bytes)


def append_searchable_page(
    output_doc: fitz.Document,
    image_bytes: bytes,
    tessdata: str | None,
) -> OcrResult:
    try:
        pixmap = fitz.Pixmap(image_bytes)
        page_pdf = pixmap.pdfocr_tobytes(
            compress=True,
            language="eng",
            tessdata=tessdata,
        )
        page_doc = fitz.open(stream=page_pdf, filetype="pdf")
        text_blocks = len(page_doc[0].get_text("words"))
        output_doc.insert_pdf(page_doc)
        page_doc.close()
        return OcrResult(applied=text_blocks > 0, text_blocks=text_blocks)
    except Exception:
        return OcrResult()


@router.post("/convert")
async def convert_images(
    files: list[UploadFile] = File(...),
    mode: str = Form("standard"),
):
    if mode not in ["standard", "ocr"]:
        raise HTTPException(status_code=400, detail="Mode must be standard or ocr")

    if not files:
        raise HTTPException(status_code=400, detail="Upload at least one image")

    if len(files) > MAX_FILES:
        raise HTTPException(status_code=400, detail=f"Upload no more than {MAX_FILES} images")

    payloads = []
    total_size = 0

    for file in files:
        file_bytes = await file.read()
        validate_image(file, file_bytes)
        total_size += len(file_bytes)

        if total_size > MAX_TOTAL_BYTES:
            raise HTTPException(
                status_code=400,
                detail=f"Combined images are too large. Max total is {MAX_TOTAL_MB} MB",
            )

        payloads.append((file, file_bytes))

    tesseract_path, tessdata = find_tesseract() if mode == "ocr" else (None, None)
    output_doc = fitz.open()
    ocr_blocks = 0
    ocr_applied = False
    ocr_engine_available = bool(tesseract_path)

    try:
        for file, file_bytes in payloads:
            image_bytes, width, height = normalize_image(file, file_bytes)
            page_before = len(output_doc)

            if tesseract_path is not None:
                result = append_searchable_page(output_doc, image_bytes, tessdata)
                ocr_blocks += result.text_blocks
                ocr_applied = ocr_applied or result.applied

                if len(output_doc) > page_before:
                    continue

            append_standard_page(output_doc, image_bytes, width, height)

        output = io.BytesIO()
        output_doc.save(output, garbage=4, deflate=True)
        output_bytes = output.getvalue()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Image to PDF conversion failed: {str(exc)}",
        ) from exc
    finally:
        output_doc.close()

    return StreamingResponse(
        io.BytesIO(output_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": "attachment; filename=razex-images.pdf",
            "X-Image-Count": str(len(files)),
            "X-Output-Size": str(len(output_bytes)),
            "X-OCR-Requested": str(mode == "ocr").lower(),
            "X-OCR-Applied": str(ocr_applied).lower(),
            "X-OCR-Engine": str(ocr_engine_available).lower(),
            "X-OCR-Text-Blocks": str(ocr_blocks),
        },
    )
