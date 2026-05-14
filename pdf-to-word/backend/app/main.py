from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import router

app = FastAPI(
    title="Razex PDF to Word",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "X-Page-Count",
        "X-Converted-Pages",
        "X-Output-Size",
        "X-Mode",
        "X-OCR-Applied",
        "X-Fallback-Used",
    ],
)

app.include_router(router)
