import json
import logging
import re
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from app.env_utils import load_dotenv
from app.mailer import send_lead_notification, smtp_is_configured

router = APIRouter()
load_dotenv()
logger = logging.getLogger(__name__)

LEADS_DIR = Path(__file__).resolve().parents[2] / ".cache" / "leads"
LEADS_FILE = LEADS_DIR / "subscribers.jsonl"
EMAIL_RE = re.compile(r"^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$", re.IGNORECASE)


class LeadSubmission(BaseModel):
    email: str = Field(..., min_length=5, max_length=320)
    name: str = Field(default="", max_length=80)
    company: str = Field(default="", max_length=120)
    use_case: str = Field(default="", max_length=280)
    source: str = Field(default="homepage-popup", max_length=80)
    page: str = Field(default="/", max_length=200)


def _normalize_email(value: str) -> str:
    email = value.strip().lower()
    if not EMAIL_RE.fullmatch(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    return email


@router.get("/")
def leads_health():
    return {
        "status": "ready",
        "path": str(LEADS_FILE),
        "smtpConfigured": smtp_is_configured(),
    }


@router.post("/subscribe")
async def subscribe(payload: LeadSubmission, request: Request):
    email = _normalize_email(payload.email)
    LEADS_DIR.mkdir(parents=True, exist_ok=True)

    record = {
        "email": email,
        "name": payload.name.strip(),
        "company": payload.company.strip(),
        "use_case": payload.use_case.strip(),
        "source": payload.source.strip() or "homepage-popup",
        "page": payload.page.strip() or "/",
        "submitted_at": datetime.now(timezone.utc).isoformat(),
        "user_agent": request.headers.get("user-agent", ""),
    }

    with LEADS_FILE.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(record, ensure_ascii=True) + "\n")

    email_sent = False
    email_error = ""
    try:
        send_lead_notification(record)
        email_sent = True
    except Exception as exc:
        email_error = str(exc)
        logger.warning("Lead notification email failed: %s", exc)

    return {
        "ok": True,
        "message": "Thanks. Your email has been saved.",
        "emailSent": email_sent,
        "emailError": email_error,
    }
