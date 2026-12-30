"""E-posta gönderimi. BREVO_API_KEY varsa web üzerinden, yoksa SMTP ile gönderir.

Render'ın ücretsiz planı SMTP bağlantı noktalarını kapattığı için canlı sitede Brevo kullanılır.
"""

from email.message import EmailMessage
from email.utils import parseaddr
import os
import smtplib
import ssl

import httpx

TIMEOUT_SECONDS = 15
BREVO_URL = "https://api.brevo.com/v3/smtp/email"


def is_mail_configured() -> bool:
    has_service = os.getenv("BREVO_API_KEY", "").strip() or os.getenv("SMTP_HOST", "").strip()
    return bool(has_service and os.getenv("MAIL_FROM", "").strip())


def _send_with_brevo(key: str, to: str, subject: str, body: str) -> None:
    name, address = parseaddr(os.environ["MAIL_FROM"].strip())
    try:
        response = httpx.post(
            BREVO_URL,
            headers={"api-key": key, "accept": "application/json"},
            json={"sender": {"name": name or "Kokunu Bul", "email": address}, "to": [{"email": to}],
                  "subject": subject, "textContent": body},
            timeout=TIMEOUT_SECONDS,
        )
        response.raise_for_status()
    except httpx.HTTPError as exc:
        raise OSError(f"Brevo: {exc.__class__.__name__}") from exc


def send_mail(to: str, subject: str, body: str) -> None:
    key = os.getenv("BREVO_API_KEY", "").strip()
    if key:
        _send_with_brevo(key, to, subject, body)
        return
    message = EmailMessage()
    message["From"] = os.environ["MAIL_FROM"].strip()
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)

    host, port = os.environ["SMTP_HOST"].strip(), int(os.getenv("SMTP_PORT") or "587")
    user, password = os.getenv("SMTP_USER", ""), os.getenv("SMTP_PASSWORD", "")
    context = ssl.create_default_context()
    if port == 465:
        server = smtplib.SMTP_SSL(host, port, timeout=TIMEOUT_SECONDS, context=context)
    else:
        server = smtplib.SMTP(host, port, timeout=TIMEOUT_SECONDS)
    with server:
        if port != 465:
            server.starttls(context=context)
        if user:
            server.login(user, password)
        server.send_message(message)
