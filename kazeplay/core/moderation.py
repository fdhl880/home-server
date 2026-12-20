"""
Strict Automated Ad Moderation & Compliance Guard for KazePlay Self-Serve Advertising.
Protects KazePlay Telegram channels, Discord webhooks, social accounts, and QRIS
payment gateways from illegal gambling (judol/slot), phishing, scams, and adult spam.
"""
from __future__ import annotations

import re
from typing import Any, Dict, List


BANNED_KEYWORDS: List[str] = [
    # Judol / Online gambling (strict Indonesian compliance)
    "slot gacor", "gacor", "maxwin", "zeus slot", "pragmatic", "scatter", "judol",
    "judi online", "togel", "toto gelap", "sbobet", "casino", "poker online",
    "deposit pulsa tanpa potongan", "rtp live", "depo 10k", "wd cepat", "bola parlay",
    "bandar togel", "situs slot", "jp paus", "bonanza",
    # Financial scams / illegal lending / phishing
    "pinjol ilegal", "galbay", "jasa gestun ilegal", "uang gaib", "pesugihan",
    "investasi bodong", "profit pasti 100%", "jamin profit", "dobel saldo",
    "hack akun", "phishing", "carding", "jual data ktp", "jual rekening",
    # Adult / illegal content
    "bokep", "vcs", "open bo", "porno", "narkoba", "sabu", "ganja",
]

SUSPICIOUS_URL_PATTERNS = [
    r"(?:bit\.ly|tinyurl\.com|s\.id)/.*(?:slot|gacor|maxwin|togel)",
    r"https?://[^/\s]*(?:slot|gacor|togel|maxwin|judi|bet88|777bet)[^/\s]*",
]


def moderate_ad_submission(title: str, body: str, target_url: str = "") -> Dict[str, Any]:
    """
    Deterministic zero-latency compliance screen for Self-Serve Paid Promote ads.
    Returns `{"approved": bool, "reasons": [...], "sanitized_title": ..., "sanitized_body": ...}`.
    """
    t = (title or "").strip()
    b = (body or "").strip()
    u = (target_url or "").strip()
    reasons: List[str] = []

    if len(t) < 4 or len(t) > 90:
        reasons.append("Judul iklan harus 4–90 karakter.")
    if len(b) < 15 or len(b) > 700:
        reasons.append("Isi iklan harus 15–700 karakter.")
    if u and not (u.startswith("https://") or u.startswith("http://")):
        reasons.append("Link tujuan harus diawali https:// atau http://.")

    blob = f"{t} {b} {u}".lower()
    # Normalize spaced-out evasion attempts like "s l o t" or "g.a.c.o.r"
    normalized = re.sub(r"[\.\-_,\*]+", " ", blob)
    compact = re.sub(r"\s+", "", normalized)

    for kw in BANNED_KEYWORDS:
        kw_compact = kw.replace(" ", "")
        if kw in normalized or (len(kw_compact) >= 5 and kw_compact in compact):
            reasons.append(f"Konten dilarang terdeteksi ('{kw}') — KazePlay menolak judol/scam/ilegal.")
            break

    for pat in SUSPICIOUS_URL_PATTERNS:
        if re.search(pat, blob, flags=re.IGNORECASE):
            reasons.append("URL terindikasi domain terlarang (judol/scam).")
            break

    return {
        "approved": len(reasons) == 0,
        "reasons": reasons,
        "sanitized_title": t[:90],
        "sanitized_body": b[:700],
        "target_url": u[:300],
    }
