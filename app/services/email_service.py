"""
E-posta Gönderim Servisi
========================
PRD §17.3 — e-posta doğrulama akışı için SMTP üzerinden gerçek e-posta
gönderimi.

* SMTP ayarları eksikse (``settings.EMAIL_ENABLED == False``) gönderim
  sessizce atlanır; geliştirme ortamında doğrulama linki API yanıtında
  döndürülmeye devam eder ("demo modu").
* Gönderim FastAPI ``BackgroundTasks`` ile endpoint yanıtını bloklamadan
  yapılır (bkz. ``app.api.v1.auth``).

Gmail kullanımı: https://myaccount.google.com/apppasswords adresinden
"Uygulama Şifresi" oluşturup ``SMTP_PASSWORD`` olarak verin.
"""

from __future__ import annotations

import logging
import smtplib
from datetime import datetime
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr

from app.core.config import settings

logger = logging.getLogger(__name__)

_VERIFICATION_HTML = """\
<!DOCTYPE html>
<html lang="tr">
<body style="margin:0;padding:0;background-color:#faf7f2;font-family:Georgia,'Times New Roman',serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#faf7f2;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0"
             style="background:#ffffff;border:1px solid #e7e0d6;border-radius:14px;overflow:hidden;">
        <tr>
          <td style="background:#a0522d;padding:24px 32px;">
            <h1 style="margin:0;color:#ffffff;font-size:24px;letter-spacing:0.5px;">KültürRota</h1>
            <p style="margin:4px 0 0;color:#f3e3d3;font-size:13px;">İzmir'in kültürel mirasını birlikte keşfedelim</p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;">
            <h2 style="margin:0 0 12px;color:#3d3329;font-size:20px;">Merhaba{username_part},</h2>
            <p style="margin:0 0 20px;color:#5c5247;font-size:15px;line-height:1.6;">
              KültürRota'ya hoş geldiniz! Hesabınızı aktif etmek için aşağıdaki
              butona tıklayarak e-posta adresinizi doğrulayın.
            </p>
            <p style="text-align:center;margin:28px 0;">
              <a href="{verification_url}"
                 style="background:#a0522d;color:#ffffff;text-decoration:none;
                        padding:14px 32px;border-radius:10px;font-size:15px;
                        display:inline-block;">
                E-postamı Doğrula
              </a>
            </p>
            <p style="margin:0 0 8px;color:#8a7f72;font-size:13px;line-height:1.6;">
              Buton çalışmazsa bu bağlantıyı tarayıcınıza yapıştırın:<br>
              <a href="{verification_url}" style="color:#a0522d;word-break:break-all;">{verification_url}</a>
            </p>
            <p style="margin:16px 0 0;color:#8a7f72;font-size:13px;">
              Bu bağlantı <strong>{expires_text}</strong> tarihine kadar geçerlidir
              ve tek kullanımlıktır. Bu kaydı siz oluşturmadıysanız bu e-postayı
              yok sayabilirsiniz.
            </p>
          </td>
        </tr>
        <tr>
          <td style="background:#f7f2ea;padding:16px 32px;color:#a89c8d;font-size:12px;">
            © KültürRota — Türkiye'nin kültürel mirası, pilot bölge: İzmir
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
"""


def _send(message: MIMEMultipart, to_email: str) -> None:
    host = settings.SMTP_HOST
    assert host is not None  # EMAIL_ENABLED kontrolü çağıran tarafta yapılır
    with smtplib.SMTP(host, settings.SMTP_PORT, timeout=20) as server:
        server.ehlo()
        if settings.SMTP_STARTTLS:
            server.starttls()
            server.ehlo()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.sendmail(settings.SMTP_FROM or settings.SMTP_USER, [to_email], message.as_string())


def send_verification_email(
    *,
    to_email: str,
    verification_url: str,
    username: str | None = None,
    expires_at: datetime | None = None,
) -> bool:
    """Doğrulama e-postasını gönderir; başarı durumunu döndürür.

    BackgroundTasks içinde çalıştığı için hata fırlatmak yerine loglar —
    e-posta gönderilemese bile kayıt işlemi geri alınmaz; kullanıcı
    "yeniden gönder" ucunu kullanabilir.
    """
    if not settings.EMAIL_ENABLED:
        logger.info(
            "SMTP yapılandırılmamış; doğrulama e-postası atlandı (to=%s).", to_email
        )
        return False

    expires_text = (
        expires_at.strftime("%d.%m.%Y %H:%M UTC") if expires_at else "24 saat sonrasına"
    )
    username_part = f" {username}" if username else ""

    html = _VERIFICATION_HTML.format(
        verification_url=verification_url,
        expires_text=expires_text,
        username_part=username_part,
    )
    text = (
        f"Merhaba{username_part},\n\n"
        "KültürRota hesabınızı aktif etmek için aşağıdaki bağlantıyı açın:\n\n"
        f"{verification_url}\n\n"
        f"Bağlantı {expires_text} tarihine kadar geçerlidir ve tek kullanımlıktır.\n"
        "Bu kaydı siz oluşturmadıysanız bu e-postayı yok sayabilirsiniz.\n"
    )

    message = MIMEMultipart("alternative")
    message["Subject"] = "KültürRota — E-posta adresinizi doğrulayın"
    message["From"] = formataddr(
        (settings.SMTP_FROM_NAME, settings.SMTP_FROM or settings.SMTP_USER or "")
    )
    message["To"] = to_email
    message.attach(MIMEText(text, "plain", "utf-8"))
    message.attach(MIMEText(html, "html", "utf-8"))

    try:
        _send(message, to_email)
        logger.info("Doğrulama e-postası gönderildi (to=%s).", to_email)
        return True
    except Exception:  # noqa: BLE001 — arka plan görevi, asla yukarı taşma
        logger.exception("Doğrulama e-postası gönderilemedi (to=%s).", to_email)
        return False
