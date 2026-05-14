import io
import os

import fitz
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from PIL import Image

router = APIRouter()

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "50"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024

COMPRESSION_PROFILES = {
    "light": {"scale": 1.0, "quality": 90},
    "balanced": {"scale": 0.9, "quality": 82},
    "strong": {"scale": 0.75, "quality": 70},
    "extreme": {"scale": 0.6, "quality": 55},
}


@router.get("/")
def health_check():
    return {
        "status": "running",
        "tool": "pdf-compressor",
        "engine": "safe-image-compression",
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


def compress_image(image_bytes: bytes, profile: dict) -> bytes:
    image = Image.open(io.BytesIO(image_bytes))

    if image.mode not in ("RGB", "L"):
        image = image.convert("RGB")

    width, height = image.size
    scale = profile["scale"]

    if scale < 1:
        new_width = max(1, int(width * scale))
        new_height = max(1, int(height * scale))
        image = image.resize((new_width, new_height), Image.Resampling.LANCZOS)

    output = io.BytesIO()
    image.save(
        output,
        format="JPEG",
        quality=profile["quality"],
        optimize=True,
    )

    return output.getvalue()


@router.post("/compress-pdf")
async def compress_pdf(
    file: UploadFile = File(...),
    level: str = Form("balanced"),
):
    if level not in COMPRESSION_PROFILES:
        raise HTTPException(
            status_code=400,
            detail="Compression level must be light, balanced, strong, or extreme",
        )

    file_bytes = await file.read()
    validate_pdf(file, file_bytes)

    profile = COMPRESSION_PROFILES[level]

    doc = None
    images_found = 0
    images_compressed = 0

    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")

        for page_index in range(len(doc)):
            page = doc[page_index]
            images = page.get_images(full=True)

            for image_info in images:
                xref = image_info[0]
                images_found += 1

                try:
                    extracted = doc.extract_image(xref)
                    original_image_bytes = extracted.get("image")

                    if not original_image_bytes:
                        continue

                    compressed_image_bytes = compress_image(original_image_bytes, profile)

                    if len(compressed_image_bytes) < len(original_image_bytes):
                        page.replace_image(xref, stream=compressed_image_bytes)
                        images_compressed += 1

                except Exception:
                    continue

        doc.set_metadata({})

        output_buffer = io.BytesIO()
        doc.save(
            output_buffer,
            garbage=4,
            deflate=True,
            clean=True,
        )

        output_bytes = output_buffer.getvalue()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"PDF compression failed: {str(exc)}",
        ) from exc

    finally:
        if doc is not None:
            doc.close()

    original_size = len(file_bytes)
    compressed_size = len(output_bytes)

    if compressed_size >= original_size:
        output_bytes = file_bytes
        compressed_size = original_size
        compression_percent = 0
    else:
        compression_percent = round((1 - compressed_size / original_size) * 100, 2)

    return StreamingResponse(
        io.BytesIO(output_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": "attachment; filename=razex-compressed.pdf",
            "X-Original-Size": str(original_size),
            "X-Compressed-Size": str(compressed_size),
            "X-Compression-Level": level,
            "X-Compression-Percent": str(compression_percent),
            "X-Images-Found": str(images_found),
            "X-Images-Compressed": str(images_compressed),
        },
    )