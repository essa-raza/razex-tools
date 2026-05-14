import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.env_utils import load_dotenv
from app.tool_routes import (
    background_remover,
    image_converter,
    jpg_to_pdf,
    leads,
    pdf_compressor,
    pdf_merge_split,
    pdf_to_jpg,
    pdf_to_word,
)

load_dotenv()


def get_allowed_origins() -> list[str]:
    configured = os.getenv("CORS_ALLOW_ORIGINS", "*").strip()
    if configured == "*":
        return ["*"]

    return [origin.strip() for origin in configured.split(",") if origin.strip()]


app = FastAPI(
    title="Razex Tools Suite",
    version="1.0.0",
    root_path=os.getenv("APP_ROOT_PATH", "").strip(),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "X-Original-Size",
        "X-Compressed-Size",
        "X-Compression-Level",
        "X-Compression-Percent",
        "X-Images-Found",
        "X-Images-Compressed",
        "X-File-Count",
        "X-Page-Count",
        "X-Rendered-Pages",
        "X-Image-Count",
        "X-Output-Format",
        "X-Output-Size",
        "X-Output-Kind",
        "X-Mode",
        "X-OCR-Requested",
        "X-OCR-Applied",
        "X-OCR-Engine",
        "X-OCR-Text-Blocks",
        "X-Fallback-Used",
        "X-DPI",
        "X-Quality",
        "X-Cache",
    ],
)

TOOL_ROUTERS = {
    "background-remover": background_remover.router,
    "pdf-compressor": pdf_compressor.router,
    "pdf-merge-split": pdf_merge_split.router,
    "jpg-to-pdf": jpg_to_pdf.router,
    "image-converter": image_converter.router,
    "leads": leads.router,
    "pdf-to-jpg": pdf_to_jpg.router,
    "pdf-to-word": pdf_to_word.router,
}

for tool_name, router in TOOL_ROUTERS.items():
    app.include_router(router, prefix=f"/{tool_name}", tags=[tool_name])


@app.get("/")
def health_check():
    return {
        "status": "running",
        "tool": "razex-suite",
        "tools": sorted(TOOL_ROUTERS.keys()),
    }
