"""
Strict Automated Ad Moderation, URL Anti-SSRF/Open-Redirect Guard, and Safe Image Upload Sanitizer
for KazePlay Self-Serve Advertising.
Protects KazePlay Telegram channels, Discord webhooks, social accounts, web banners, and payment
gateways from illegal gambling (judol/slot), phishing, scams, SSRF, XSS, and malicious uploads.
"""
from __future__ import annotations

import io
import ipaddress
import os
import re
import secrets
from typing import Any, Dict, List, Tuple
from urllib.parse import urlparse


BANNED_KEYWORDS: List[str] = [
    # Judol / Online gambling (strict Indonesian compliance)
    "slot gacor", "gacor", "maxwin", "zeus slot", "pragmatic", "scatter", "judol",
    "judi online", "togel", "toto gelap", "sbobet", "casino", "poker online",
    "deposit pulsa tanpa potongan", "rtp live", "depo 10k", "wd cepat", "bola parlay",
    "bandar togel", "situs slot", "jp paus", "bonanza", "mahjong ways", "olympus slot",
    # Financial scams / illegal lending / phishing
    "pinjol ilegal", "galbay", "jasa gestun ilegal", "uang gaib", "pesugihan",
    "investasi bodong", "profit pasti 100%", "jamin profit", "dobel saldo",
    "hack akun", "phishing", "carding", "jual data ktp", "jual rekening",
    # Adult / illegal content
    "bokep", "vcs", "open bo", "porno", "narkoba", "sabu", "ganja",
]

SUSPICIOUS_URL_PATTERNS = [
    r"(?:bit\.ly|tinyurl\.com|s\.id)/.*(?:slot|gacor|maxwin|togel|judi)",
    r"https?://[^/\s]*(?:slot|gacor|togel|maxwin|judi|bet88|777bet|casino|sbobet)[^/\s]*",
]

MAX_AD_IMAGE_BYTES = 2 * 1024 * 1024  # 2 MB hard cap


def validate_safe_public_url(url: str) -> Tuple[bool, str]:
    """
    Strictly validate a public HTTP(S) URL to prevent Open Redirects, SSRF, XSS (`javascript:`),
    CRLF header injection, credentialed URLs, and loopback/LAN IP targets.
    """
    raw = (url or "").strip()
    if not raw:
        return True, ""
    if len(raw) > 300 or any(c in raw for c in ("\r", "\n", "\t", " ")):
        return False, "URL tidak valid (mengandung karakter terlarang atau terlalu panjang)."
    parsed = urlparse(raw)
    if parsed.scheme not in ("http", "https"):
        return False, "Link tujuan wajib diawali https:// atau http://."
    if not parsed.netloc or parsed.username or parsed.password:
        return False, "Format domain URL tidak valid."
    host = (parsed.hostname or "").strip().lower()
    if not host or host in ("localhost", "localhost.localdomain") or host.endswith(".local") or host.endswith(".internal"):
        return False, "Domain internal/localhost tidak diizinkan."
    # Block direct IP addresses pointing to private, loopback, link-local, or reserved ranges
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            return False, "Alamat IP privat/lokal tidak diizinkan."
    except ValueError:
        if "." not in host:
            return False, "Domain tujuan harus domain publik yang valid (contoh: https://instagram.com/tokomu)."
    for pat in SUSPICIOUS_URL_PATTERNS:
        if re.search(pat, raw, flags=re.IGNORECASE):
            return False, "URL terindikasi domain terlarang (judol/scam)."
    return True, raw


def moderate_ad_submission(title: str, body: str, target_url: str = "") -> Dict[str, Any]:
    """
    Deterministic zero-latency compliance screen for Self-Serve Paid Promote ads.
    Returns `{"approved": bool, "reasons": [...], "sanitized_title": ..., "sanitized_body": ...}`.
    """
    t = re.sub(r"[\x00-\x1f\x7f]+", " ", (title or "")).strip()
    b = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]+", " ", (body or "")).strip()
    u = (target_url or "").strip()
    reasons: List[str] = []

    if len(t) < 4 or len(t) > 90:
        reasons.append("Judul iklan harus 4–90 karakter.")
    if len(b) < 15 or len(b) > 700:
        reasons.append("Isi iklan harus 15–700 karakter.")

    if u:
        ok_url, url_msg = validate_safe_public_url(u)
        if not ok_url:
            reasons.append(url_msg)

    blob = f"{t} {b} {u}".lower()
    normalized = re.sub(r"[\.\-_,\*]+", " ", blob)
    compact = re.sub(r"\s+", "", normalized)

    for kw in BANNED_KEYWORDS:
        kw_compact = kw.replace(" ", "")
        if kw in normalized or (len(kw_compact) >= 5 and kw_compact in compact):
            reasons.append(f"Konten dilarang terdeteksi ('{kw}') — KazePlay menolak judol/scam/ilegal.")
            break

    return {
        "approved": len(reasons) == 0,
        "reasons": reasons,
        "sanitized_title": t[:90],
        "sanitized_body": b[:700],
        "target_url": u[:300],
    }


def validate_and_sanitize_ad_image(raw_bytes: bytes, dest_dir: str) -> Dict[str, Any]:
    """
    Safely validate an uploaded advertiser banner image:
      - Enforces 2 MB hard size cap
      - Verifies genuine image signature via Pillow
      - Re-encodes to clean RGB JPEG/PNG (strips EXIF metadata & polyglot payloads!)
      - Resizes oversized images cleanly to max 1280px
    """
    if not raw_bytes:
        return {"ok": False, "error": "File gambar kosong."}
    if len(raw_bytes) > MAX_AD_IMAGE_BYTES:
        return {"ok": False, "error": "Ukuran gambar maksimal 2 MB."}
    try:
        from PIL import Image

        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(raw_bytes)) as img:
            fmt = (img.format or "").upper()
            if fmt not in ("PNG", "JPEG", "JPG", "WEBP"):
                return {"ok": False, "error": "Format gambar harus PNG, JPG, atau WEBP."}
            rgb = img.convert("RGB")
            rgb.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
            os.makedirs(dest_dir, exist_ok=True)
            fname = f"ad_banner_{secrets.token_hex(8)}.jpg"
            out_path = os.path.join(dest_dir, fname)
            # Re-saving strips all EXIF, comments, ICC exploits, and trailing polyglot bytes
            rgb.save(out_path, format="JPEG", quality=88, optimize=True)
            return {"ok": True, "filename": fname, "path": out_path, "width": rgb.width, "height": rgb.height}
    except Exception:
        return {"ok": False, "error": "File bukan gambar yang valid atau rusak."}
