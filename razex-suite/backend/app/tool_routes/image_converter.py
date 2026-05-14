import io
import os
import re
import zipfile
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from PIL import Image, ImageOps, UnidentifiedImageError

try:
    import pillow_heif

    pillow_heif.register_heif_opener()
except Exception:
    pillow_heif = None

router = APIRouter()

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "60"))
MAX_TOTAL_MB = int(os.getenv("MAX_TOTAL_MB", "220"))
MAX_FILES = int(os.getenv("MAX_FILES", "80"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
MAX_TOTAL_BYTES = MAX_TOTAL_MB * 1024 * 1024

FORMAT_MAP = {
    "jpg": {"pil": "JPEG", "ext": "jpg", "mime": "image/jpeg"},
    "jpeg": {"pil": "JPEG", "ext": "jpg", "mime": "image/jpeg"},
    "png": {"pil": "PNG", "ext": "png", "mime": "image/png"},
    "webp": {"pil": "WEBP", "ext": "webp", "mime": "image/webp"},
    "bmp": {"pil": "BMP", "ext": "bmp", "mime": "image/bmp"},
    "tiff": {"pil": "TIFF", "ext": "tiff", "mime": "image/tiff"},
    "tif": {"pil": "TIFF", "ext": "tiff", "mime": "image/tiff"},
    "gif": {"pil": "GIF", "ext": "gif", "mime": "image/gif"},
    "ico": {"pil": "ICO", "ext": "ico", "mime": "image/x-icon"},
    "heic": {"pil": "HEIF", "ext": "heic", "mime": "image/heic"},
    "heif": {"pil": "HEIF", "ext": "heic", "mime": "image/heic"},
    "avif": {"pil": "AVIF", "ext": "avif", "mime": "image/avif"},
}

CONTENT_TYPE_TO_FORMAT = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/bmp": "bmp",
    "image/x-ms-bmp": "bmp",
    "image/tiff": "tiff",
    "image/gif": "gif",
    "image/x-icon": "ico",
    "image/vnd.microsoft.icon": "ico",
    "image/heic": "heic",
    "image/heif": "heif",
    "image/avif": "avif",
}


@router.get("/")
def health_check():
    return {
        "status": "running",
        "tool": "image-converter",
        "engine": "pillow",
        "heif": pillow_heif is not None,
        "formats": sorted(set(FORMAT_MAP.keys()) - {"jpeg", "tif", "heif"}),
    }


def clean_name(filename: str) -> str:
    stem = Path(filename).stem or "converted"
    stem = re.sub(r"[^a-zA-Z0-9._-]+", "-", stem).strip(".-_")
    return stem or "converted"


def detect_format(file: UploadFile, image: Image.Image) -> str:
    suffix = Path(file.filename or "").suffix.lower().lstrip(".")
    if suffix in FORMAT_MAP:
        return suffix

    content_type = (file.content_type or "").lower()
    if content_type in CONTENT_TYPE_TO_FORMAT:
        return CONTENT_TYPE_TO_FORMAT[content_type]

    image_format = (image.format or "").lower()
    if image_format in FORMAT_MAP:
        return image_format

    if image_format == "jpeg":
        return "jpg"

    return "unknown"


def ensure_source_format(file: UploadFile, image: Image.Image, source_format: str):
    if source_format == "auto":
        return

    detected = detect_format(file, image)
    aliases = {
        "jpg": {"jpg", "jpeg"},
        "jpeg": {"jpg", "jpeg"},
        "tiff": {"tiff", "tif"},
        "tif": {"tiff", "tif"},
        "heic": {"heic", "heif"},
        "heif": {"heic", "heif"},
    }
    allowed = aliases.get(source_format, {source_format})

    if detected not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"{file.filename} does not match selected input format {source_format.upper()}",
        )


def flatten_transparency(image: Image.Image, background=(255, 255, 255)) -> Image.Image:
    image = image.convert("RGBA")
    canvas = Image.new("RGBA", image.size, background + (255,))
    canvas.alpha_composite(image)
    return canvas.convert("RGB")


def normalize_for_output(image: Image.Image, output_format: str) -> Image.Image:
    image = ImageOps.exif_transpose(image)

    if getattr(image, "is_animated", False):
        image.seek(0)

    if output_format in {"jpg", "jpeg", "bmp"}:
        if image.mode in {"RGBA", "LA", "P"} or "transparency" in image.info:
            return flatten_transparency(image)
        return image.convert("RGB")

    if output_format == "ico":
        if image.mode not in {"RGBA", "RGB"}:
            image = image.convert("RGBA")
        image.thumbnail((256, 256), Image.Resampling.LANCZOS)
        return image

    if output_format in {"webp", "png", "tiff", "tif", "gif", "heic", "heif", "avif"}:
        if image.mode == "CMYK":
            return image.convert("RGB")
        return image

    return image


def save_image(image: Image.Image, output_format: str, quality: int) -> bytes:
    config = FORMAT_MAP[output_format]
    output = io.BytesIO()
    save_kwargs = {}

    if output_format in {"jpg", "jpeg", "webp", "heic", "heif", "avif"}:
        save_kwargs["quality"] = quality

    if output_format in {"jpg", "jpeg"}:
        save_kwargs["optimize"] = True
        save_kwargs["progressive"] = True

    if output_format == "png":
        save_kwargs["optimize"] = True

    if output_format in {"tiff", "tif"}:
        save_kwargs["compression"] = "tiff_deflate"

    if output_format == "webp":
        save_kwargs["method"] = 6

    if output_format == "ico":
        save_kwargs["sizes"] = [(image.width, image.height)]

    image.save(output, format=config["pil"], **save_kwargs)
    return output.getvalue()


def convert_one(
    file: UploadFile,
    file_bytes: bytes,
    source_format: str,
    output_format: str,
    quality: int,
) -> tuple[str, bytes]:
    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"{file.filename} is too large. Max size is {MAX_UPLOAD_MB} MB",
        )

    try:
        with Image.open(io.BytesIO(file_bytes)) as image:
            ensure_source_format(file, image, source_format)
            normalized = normalize_for_output(image, output_format)
            converted = save_image(normalized, output_format, quality)
    except UnidentifiedImageError as exc:
        raise HTTPException(
            status_code=400,
            detail=f"{file.filename} is not a supported image",
        ) from exc
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Could not convert {file.filename}: {str(exc)}",
        ) from exc

    ext = FORMAT_MAP[output_format]["ext"]
    return f"{clean_name(file.filename)}.{ext}", converted


@router.post("/convert")
async def convert_images(
    files: list[UploadFile] = File(...),
    source_format: str = Form("auto"),
    output_format: str = Form("png"),
    quality: int = Form(92),
):
    source_format = source_format.lower()
    output_format = output_format.lower()
    quality = max(1, min(100, quality))

    if source_format != "auto" and source_format not in FORMAT_MAP:
        raise HTTPException(status_code=400, detail="Unsupported input format")

    if output_format not in FORMAT_MAP:
        raise HTTPException(status_code=400, detail="Unsupported output format")

    if output_format in {"heic", "heif"} and pillow_heif is None:
        raise HTTPException(status_code=400, detail="HEIC output is not available")

    if not files:
        raise HTTPException(status_code=400, detail="Upload at least one image")

    if len(files) > MAX_FILES:
        raise HTTPException(status_code=400, detail=f"Upload no more than {MAX_FILES} images")

    payloads = []
    total_size = 0

    for file in files:
        file_bytes = await file.read()
        total_size += len(file_bytes)

        if total_size > MAX_TOTAL_BYTES:
            raise HTTPException(
                status_code=400,
                detail=f"Combined images are too large. Max total is {MAX_TOTAL_MB} MB",
            )

        payloads.append((file, file_bytes))

    converted_files = [
        convert_one(file, file_bytes, source_format, output_format, quality)
        for file, file_bytes in payloads
    ]

    if len(converted_files) == 1:
        filename, data = converted_files[0]
        media_type = FORMAT_MAP[output_format]["mime"]
        output_kind = "file"
    else:
        zip_buffer = io.BytesIO()
        seen_names: dict[str, int] = {}

        with zipfile.ZipFile(zip_buffer, mode="w", compression=zipfile.ZIP_DEFLATED) as archive:
            for filename, data in converted_files:
                count = seen_names.get(filename, 0)
                seen_names[filename] = count + 1

                if count:
                    stem = Path(filename).stem
                    suffix = Path(filename).suffix
                    filename = f"{stem}-{count + 1}{suffix}"

                archive.writestr(filename, data)

        data = zip_buffer.getvalue()
        filename = f"razex-converted-{output_format}.zip"
        media_type = "application/zip"
        output_kind = "zip"

    return StreamingResponse(
        io.BytesIO(data),
        media_type=media_type,
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
            "X-File-Count": str(len(converted_files)),
            "X-Output-Format": output_format,
            "X-Output-Size": str(len(data)),
            "X-Output-Kind": output_kind,
        },
    )
