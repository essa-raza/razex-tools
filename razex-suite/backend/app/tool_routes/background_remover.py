import io
import os
import time
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from threading import Lock
from uuid import uuid4

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse
from PIL import Image
from rembg import new_session, remove

router = APIRouter()

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "20"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
MAX_PROCESSING_SIDE = int(os.getenv("MAX_PROCESSING_SIDE", "1600"))
CACHE_DIR = Path(os.getenv("RESULT_CACHE_DIR", ".cache/results"))
CACHE_DIR.mkdir(parents=True, exist_ok=True)
MODEL_NAME = os.getenv("REMBG_MODEL", "u2net")
SESSION = new_session(MODEL_NAME)
MAX_WORKERS = int(os.getenv("BACKGROUND_WORKERS", "1"))
EXECUTOR = ThreadPoolExecutor(max_workers=MAX_WORKERS)
JOBS: dict[str, dict] = {}
JOBS_LOCK = Lock()


@router.get("/")
def health_check():
    return {"status": "running"}


@router.get("/cache/stats")
def cache_stats():
    cached_files = list(CACHE_DIR.glob("*.png"))
    cache_bytes = sum(path.stat().st_size for path in cached_files)

    return {
        "cached_results": len(cached_files),
        "cache_bytes": cache_bytes,
        "max_processing_side": MAX_PROCESSING_SIDE,
        "model": MODEL_NAME,
    }


def public_job(job: dict) -> dict:
    payload = {
        "job_id": job["job_id"],
        "status": job["status"],
        "cached": job["cached"],
        "created_at": job["created_at"],
        "updated_at": job["updated_at"],
    }

    if job.get("error"):
        payload["error"] = job["error"]

    if job["status"] == "completed":
        payload["result_url"] = f"/remove-bg/jobs/{job['job_id']}/result"

    return payload


def get_job_or_404(job_id: str) -> dict:
    with JOBS_LOCK:
        job = JOBS.get(job_id)

    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    return job


def update_job(job_id: str, **updates):
    with JOBS_LOCK:
        job = JOBS[job_id]
        job.update(updates)
        job["updated_at"] = time.time()


def validate_image_upload(input_bytes: bytes, content_type: str | None):
    if not content_type or not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    if len(input_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail=f"File too large (max {MAX_UPLOAD_MB} MB)")

    try:
        original_image = Image.open(io.BytesIO(input_bytes))
        original_size = original_image.size
    except Exception as exc:
        raise HTTPException(status_code=400, detail="File must be a valid image") from exc

    cache_key = sha256(
        b"|".join(
            [
                input_bytes,
                str(original_size).encode("utf-8"),
                str(MAX_PROCESSING_SIDE).encode("utf-8"),
                MODEL_NAME.encode("utf-8"),
            ]
        )
    ).hexdigest()

    return original_image, original_size, CACHE_DIR / f"{cache_key}.png"


def normalize_for_processing(image: Image.Image) -> bytes:
    image = image.convert("RGBA")
    image.thumbnail((MAX_PROCESSING_SIDE, MAX_PROCESSING_SIDE), Image.Resampling.LANCZOS)

    buffer = io.BytesIO()
    image.save(buffer, format="PNG", optimize=True)
    return buffer.getvalue()


def remove_background_sync(processing_bytes: bytes, original_size: tuple[int, int]) -> bytes:
    output_bytes = remove(processing_bytes, session=SESSION)
    output_image = Image.open(io.BytesIO(output_bytes)).convert("RGBA")

    if output_image.size != original_size:
        output_image = output_image.resize(original_size, Image.Resampling.LANCZOS)

    output_buffer = io.BytesIO()
    output_image.save(output_buffer, format="PNG", optimize=True)
    return output_buffer.getvalue()


def process_job(job_id: str, processing_bytes: bytes, original_size: tuple[int, int], cache_path: Path):
    update_job(job_id, status="processing")

    try:
        output_bytes = remove_background_sync(processing_bytes, original_size)
        cache_path.write_bytes(output_bytes)
        update_job(job_id, status="completed")
    except Exception as exc:
        update_job(job_id, status="failed", error=str(exc) or "Background removal failed")


@router.post("/remove-bg")
async def remove_background(file: UploadFile = File(...)):
    input_bytes = await file.read()
    original_image, original_size, cache_path = validate_image_upload(input_bytes, file.content_type)

    if cache_path.exists():
        output_buffer = io.BytesIO(cache_path.read_bytes())
        output_buffer.seek(0)
        cache_status = "HIT"
    else:
        try:
            processing_bytes = normalize_for_processing(original_image)
            output_bytes = await run_in_threadpool(
                remove_background_sync,
                processing_bytes,
                original_size,
            )
            cache_path.write_bytes(output_bytes)
            output_buffer = io.BytesIO(output_bytes)
            output_buffer.seek(0)
            cache_status = "MISS"
        except Exception as exc:
            raise HTTPException(status_code=500, detail="Could not prepare output image") from exc

    return StreamingResponse(
        output_buffer,
        media_type="image/png",
        headers={
            "Content-Disposition": "attachment; filename=output.png",
            "X-Cache": cache_status,
        },
    )


@router.post("/remove-bg/jobs")
async def create_remove_background_job(file: UploadFile = File(...)):
    input_bytes = await file.read()
    original_image, original_size, cache_path = validate_image_upload(input_bytes, file.content_type)
    job_id = uuid4().hex
    now = time.time()
    cached = cache_path.exists()
    job = {
        "job_id": job_id,
        "status": "completed" if cached else "queued",
        "cached": cached,
        "cache_path": str(cache_path),
        "created_at": now,
        "updated_at": now,
        "error": "",
    }

    with JOBS_LOCK:
        JOBS[job_id] = job

    if not cached:
        processing_bytes = normalize_for_processing(original_image)
        EXECUTOR.submit(process_job, job_id, processing_bytes, original_size, cache_path)

    return public_job(job)


@router.get("/remove-bg/jobs/{job_id}")
def get_remove_background_job(job_id: str):
    return public_job(get_job_or_404(job_id))


@router.get("/remove-bg/jobs/{job_id}/result")
def get_remove_background_job_result(job_id: str):
    job = get_job_or_404(job_id)

    if job["status"] == "failed":
        raise HTTPException(status_code=500, detail=job.get("error") or "Background removal failed")

    if job["status"] != "completed":
        raise HTTPException(status_code=409, detail="Job is not complete")

    cache_path = Path(job["cache_path"])
    if not cache_path.exists():
        raise HTTPException(status_code=404, detail="Result not found")

    output_buffer = io.BytesIO(cache_path.read_bytes())
    output_buffer.seek(0)

    return StreamingResponse(
        output_buffer,
        media_type="image/png",
        headers={
            "Content-Disposition": "attachment; filename=output.png",
            "X-Cache": "HIT" if job["cached"] else "MISS",
        },
    )
