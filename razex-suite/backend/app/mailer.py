import os
import smtplib
import ssl
from email.message import EmailMessage

from app.env_utils import load_dotenv

load_dotenv()


def _env_flag(name: str, default: bool = False) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def smtp_is_configured() -> bool:
    required = [
        "SMTP_HOST",
        "SMTP_PORT",
        "SMTP_USERNAME",
        "SMTP_PASSWORD",
        "SMTP_FROM_EMAIL",
        "SMTP_TO_EMAIL",
    ]
    return all(os.getenv(name, "").strip() for name in required)


def _build_delivery_modes(port: int, use_ssl: bool, use_tls: bool) -> list[str]:
    preferred = "ssl" if use_ssl else "tls" if use_tls else "plain"
    modes = [preferred]

    if port == 465:
        fallbacks = ["ssl", "tls", "plain"]
    elif port == 587:
        fallbacks = ["tls", "ssl", "plain"]
    else:
        fallbacks = ["tls", "ssl", "plain"]

    for mode in fallbacks:
        if mode not in modes:
            modes.append(mode)

    return modes


def _send_with_mode(
    mode: str,
    host: str,
    port: int,
    username: str,
    password: str,
    message: EmailMessage,
) -> None:
    if mode == "ssl":
        with smtplib.SMTP_SSL(host, port, context=ssl.create_default_context(), timeout=20) as server:
            server.login(username, password)
            server.send_message(message)
        return

    with smtplib.SMTP(host, port, timeout=20) as server:
        server.ehlo()
        if mode == "tls":
            server.starttls(context=ssl.create_default_context())
            server.ehlo()
        server.login(username, password)
        server.send_message(message)


def send_lead_notification(record: dict) -> None:
    if not smtp_is_configured():
        raise RuntimeError("SMTP is not configured.")

    host = os.getenv("SMTP_HOST", "").strip()
    port = int(os.getenv("SMTP_PORT", "587"))
    username = os.getenv("SMTP_USERNAME", "").strip()
    password = os.getenv("SMTP_PASSWORD", "")
    from_email = os.getenv("SMTP_FROM_EMAIL", "").strip()
    from_name = os.getenv("SMTP_FROM_NAME", "Razex Tools").strip()
    to_email = os.getenv("SMTP_TO_EMAIL", "").strip()
    reply_to_lead = _env_flag("SMTP_REPLY_TO_LEAD", default=True)
    use_ssl = _env_flag("SMTP_USE_SSL", default=False)
    use_tls = _env_flag("SMTP_USE_TLS", default=not use_ssl)

    lead_name = record.get("name") or "Not provided"
    lead_company = record.get("company") or "Not provided"
    lead_use_case = record.get("use_case") or "Not provided"
    lead_source = record.get("source") or "homepage-popup"
    lead_page = record.get("page") or "/"
    lead_email = record["email"]
    submitted_at = record.get("submitted_at", "")
    user_agent = record.get("user_agent") or "Unknown"

    message = EmailMessage()
    message["Subject"] = f"New Razex lead: {lead_email}"
    message["From"] = f"{from_name} <{from_email}>"
    message["To"] = to_email
    if reply_to_lead:
        message["Reply-To"] = lead_email

    plain_text = "\n".join(
        [
            "A new lead was submitted on Razex Tools.",
            "",
            f"Email: {lead_email}",
            f"Name: {lead_name}",
            f"Company: {lead_company}",
            f"Use case: {lead_use_case}",
            f"Source: {lead_source}",
            f"Page: {lead_page}",
            f"Submitted at: {submitted_at}",
            f"User agent: {user_agent}",
        ]
    )
    html_text = f"""
    <html>
      <body style="font-family:Arial,sans-serif;background:#f8fafc;color:#0f172a;padding:24px;">
        <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:24px;">
          <p style="margin:0 0 16px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#0f766e;font-weight:700;">Razex Lead Alert</p>
          <h2 style="margin:0 0 18px;font-size:28px;">New lead captured</h2>
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:10px 0;color:#64748b;">Email</td><td style="padding:10px 0;font-weight:700;">{lead_email}</td></tr>
            <tr><td style="padding:10px 0;color:#64748b;">Name</td><td style="padding:10px 0;">{lead_name}</td></tr>
            <tr><td style="padding:10px 0;color:#64748b;">Company</td><td style="padding:10px 0;">{lead_company}</td></tr>
            <tr><td style="padding:10px 0;color:#64748b;">Use case</td><td style="padding:10px 0;">{lead_use_case}</td></tr>
            <tr><td style="padding:10px 0;color:#64748b;">Source</td><td style="padding:10px 0;">{lead_source}</td></tr>
            <tr><td style="padding:10px 0;color:#64748b;">Page</td><td style="padding:10px 0;">{lead_page}</td></tr>
            <tr><td style="padding:10px 0;color:#64748b;">Submitted at</td><td style="padding:10px 0;">{submitted_at}</td></tr>
            <tr><td style="padding:10px 0;color:#64748b;">User agent</td><td style="padding:10px 0;">{user_agent}</td></tr>
          </table>
        </div>
      </body>
    </html>
    """

    message.set_content(plain_text)
    message.add_alternative(html_text, subtype="html")

    last_error = None
    for mode in _build_delivery_modes(port, use_ssl, use_tls):
        try:
            _send_with_mode(mode, host, port, username, password, message)
            return
        except Exception as exc:
            last_error = exc

    if last_error is not None:
        raise last_error
