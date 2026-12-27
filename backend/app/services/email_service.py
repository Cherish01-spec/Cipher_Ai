"""Synchronous SMTP delivery runs on the FastAPI request worker."""

import logging
import smtplib
import ssl
from email.headerregistry import Address
from email.message import EmailMessage

from app.core.config import Settings

logger = logging.getLogger(__name__)
TIMEOUT = 15


def otp_message(settings: Settings, email: str, otp: str) -> EmailMessage:
    message = EmailMessage()
    message["From"] = Address(settings.smtp_from_name, addr_spec=settings.smtp_from_email)
    message["To"] = Address(addr_spec=email)
    message["Subject"] = "Cipher AI - Your Secure Login Code"
    notice = "If you did not request this login, please ignore this email."
    message.set_content(
        f"Your Cipher AI verification code is {otp}. It will expire in 5 minutes.\n\n{notice}"
    )
    message.add_alternative(
        f"""
    <div style="font-family:Arial,sans-serif;padding:30px;text-align:center;color:#f3f4f6;background:#070b14;border-radius:12px;max-width:500px;margin:auto">
      <h2 style="color:#669cff">Cipher AI</h2>
      <p>Here is your secure verification code. It will expire in 5 minutes.</p>
      <div style="letter-spacing:8px;font-size:32px;font-weight:bold;background:#1f2937;padding:20px;border-radius:8px">{otp}</div>
      <p style="font-size:12px;color:#9ca3af">{notice}</p>
    </div>""",
        subtype="html",
    )
    return message


def send_otp(settings: Settings, email: str, otp: str) -> None:
    if not settings.smtp_host or not settings.smtp_from_email:
        logger.error("SMTP delivery unavailable: missing host or sender")
        return
    stage = "compose"
    try:
        message = otp_message(settings, email, otp)
        context = ssl.create_default_context()
        stage = "connect"
        connection = (
            smtplib.SMTP_SSL(
                settings.smtp_host, settings.smtp_port, timeout=TIMEOUT, context=context
            )
            if settings.smtp_use_ssl
            else smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=TIMEOUT)
        )
        with connection as server:
            if settings.smtp_use_tls:
                stage = "starttls"
                server.starttls(context=context)
            if settings.smtp_username:
                stage = "login"
                server.login(settings.smtp_username, settings.smtp_password.get_secret_value())
            stage = "send"
            server.send_message(message)
    except (OSError, ValueError, UnicodeError) as exc:
        # Preserve request acknowledgement. Server replies can include credentials or addresses.
        logger.error("SMTP delivery failed stage=%s type=%s", stage, type(exc).__name__)
