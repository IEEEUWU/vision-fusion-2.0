import logging
import smtplib
from email.message import EmailMessage
from app.core.config import settings

logger = logging.getLogger(__name__)


def is_smtp_configured() -> bool:
    """Return True when SMTP credentials are configured in environment settings."""
    return bool(settings.SMTP_USER.strip() and settings.SMTP_PASSWORD.strip())


def send_password_reset_email(to_email: str, full_name: str, code: str) -> None:
    """Send a 6-digit password reset verification code to the user's email via SMTP."""
    sender_email = (settings.SMTP_FROM_EMAIL or settings.SMTP_USER).strip()
    sender_header = f"{settings.SMTP_FROM_NAME} <{sender_email}>"

    msg = EmailMessage()
    msg["Subject"] = f"Vision Fusion 2.0 – Password Reset Code: {code}"
    msg["From"] = sender_header
    msg["To"] = to_email

    plain_body = (
        f"Hello {full_name},\n\n"
        f"We received a request to reset your Vision Fusion 2.0 password.\n\n"
        f"Your 6-digit verification code is: {code}\n\n"
        f"This code expires in 15 minutes. If you did not request this, you can safely ignore this email.\n\n"
        f"— IEEE IAS & WIE UWU | Vision Fusion 2.0"
    )

    html_body = f"""\
<!DOCTYPE html>
<html>
  <body style="font-family: Arial, sans-serif; background-color: #020617; color: #e2e8f0; padding: 24px;">
    <div style="max-width: 480px; margin: 0 auto; background-color: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 24px;">
      <p style="font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: #22d3ee; margin: 0 0 8px;">
        Vision Fusion 2.0 • IEEE IAS &amp; WIE UWU
      </p>
      <h2 style="margin: 0 0 16px; color: #f8fafc;">Password Reset Verification</h2>
      <p style="font-size: 14px; line-height: 1.5; color: #cbd5e1;">
        Hello <strong>{full_name}</strong>,<br><br>
        Use the 6-digit verification code below to reset your password:
      </p>
      <div style="margin: 20px 0; padding: 16px; text-align: center; background-color: #020617; border: 1px solid #06b6d4; border-radius: 10px;">
        <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #22d3ee; font-family: monospace;">
          {code}
        </span>
      </div>
      <p style="font-size: 12px; color: #94a3b8; line-height: 1.5;">
        This code expires in 15 minutes. If you did not request a password reset, please ignore this email.
      </p>
    </div>
  </body>
</html>
"""

    msg.set_content(plain_body)
    msg.add_alternative(html_body, subtype="html")

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
        server.starttls()
        server.login(settings.SMTP_USER.strip(), settings.SMTP_PASSWORD.strip())
        server.send_message(msg)

    logger.info(f"Password reset email sent to {to_email}")
