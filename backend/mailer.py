"""SMTP ile e-posta gönderimi. Ayarlar .env içindedir; ek paket gerektirmez."""

from email.message import EmailMessage
import os
import smtplib
import ssl

TIMEOUT_SECONDS = 15


def is_mail_configured() -> bool:
    return bool(os.getenv("SMTP_HOST", "").strip() and os.getenv("MAIL_FROM", "").strip())


def send_mail(to: str, subject: str, body: str) -> None:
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
