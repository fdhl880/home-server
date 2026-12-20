#!/usr/bin/env python3
"""
KazePlay Zero-Nano .env Auto-Bootstrapper (`auto_env.py`).
Eliminates manual `nano .env` editing on Termux without ever storing secrets in Git!
Usage:
  SYNC_PIN=<pin> python3 auto_env.py   (or run interactively via `bash start.sh`)
Pulls the encrypted production config from https://kazeplay.vercel.app/api/env-sync
over HTTPS and writes `.env` with chmod 600 automatically.
"""
from __future__ import annotations

import os
import secrets
import sys
from pathlib import Path

import requests

APP_DIR = Path(__file__).resolve().parent
ENV_PATH = APP_DIR / ".env"
SYNC_URL = os.environ.get("KAZEPLAY_SYNC_URL", "https://kazeplay.vercel.app/api/env-sync").strip()


def _is_env_ready(path: Path) -> bool:
    if not path.exists():
        return False
    try:
        txt = path.read_text(encoding="utf-8")
    except Exception:
        return False
    has_tok = "TELEGRAM_BOT_TOKEN=" in txt and "YOUR_BOTFATHER_TOKEN" not in txt
    has_qris = "STATIC_QRIS_PAYLOAD=000201" in txt or "BANK_SETTLEMENT_ACCOUNT=" in txt
    return has_tok and has_qris


def sync_from_vault(pin: str) -> bool:
    pin = (pin or "").strip()
    if not pin:
        return False
    try:
        r = requests.post(
            SYNC_URL,
            headers={"X-Sync-Pin": pin, "Content-Type": "application/json"},
            json={"pin": pin},
            timeout=12,
        )
        if r.status_code != 200:
            print(f"[AUTO-ENV] Sync ditolak (HTTP {r.status_code}). Cek PIN Sync kamu.")
            return False
        data = r.json()
        env_text = data.get("env_text", "")
        if not env_text or "TELEGRAM_BOT_TOKEN=" not in env_text:
            print("[AUTO-ENV] Respons server kosong.")
            return False
        ENV_PATH.write_text(env_text, encoding="utf-8")
        try:
            os.chmod(ENV_PATH, 0o600)
        except Exception:
            pass
        print(f"[AUTO-ENV] ✅ .env otomatis terisi lengkap ({data.get('keys_synced', 0)} variabel dari Vercel Vault) — tanpa nano!")
        return True
    except Exception as exc:
        print(f"[AUTO-ENV] Gagal konek ke Vercel Vault: {exc}")
        return False


def main() -> int:
    force = "--force" in sys.argv
    if not force and _is_env_ready(ENV_PATH):
        print("[AUTO-ENV] .env sudah terisi & siap jalan.")
        return 0

    pin = os.environ.get("SYNC_PIN", "").strip()
    if not pin and sys.stdin.isatty():
        print("============================================================")
        print("  KAZEPLAY ZERO-NANO AUTO-SETUP (Ambil .env dari Vercel)")
        print("============================================================")
        pin = input("Masukkan SYNC_PIN KazePlay (cukup sekali saja): ").strip()

    if pin and sync_from_vault(pin):
        return 0

    if not ENV_PATH.exists():
        example = APP_DIR / ".env.example"
        txt = example.read_text(encoding="utf-8") if example.exists() else ""
        txt = txt.replace("change_me_to_random_secret", secrets.token_hex(16))
        txt = txt.replace("change_me_to_mutation_secret", secrets.token_hex(16))
        ENV_PATH.write_text(txt, encoding="utf-8")
        print("[AUTO-ENV] ⚠️ Dibuat .env default. Jalankan `SYNC_PIN=<PIN_KAMU> bash start.sh` agar terisi otomatis!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
