#!/usr/bin/env bash
# =====================================================================
# KAZEPLAY AUTO-HUB — 1-COMMAND TERMUX / LINUX LAUNCHER (ANTI-CRASH)
# Cara jalankan di Termux (sama persis gaya bot trading!):
#   cd ~/home-server && git fetch origin && git reset --hard origin/main && cd kazeplay && bash start.sh
# =====================================================================
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"
mkdir -p logs data

echo "============================================================"
echo "  KAZEPLAY AUTO-HUB 24/7 — TERMUX / LINUX LAUNCHER"
echo "============================================================"

# 0. Otomatis aktifkan termux-wake-lock tanpa perlu ketik manual lagi!
if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock || true
  echo "[*] termux-wake-lock OTOMATIS AKTIF (layar mati tetap jalan 24/7)."
fi

# 1. Pastikan dependensi terpasang (di Termux pakai prebuilt `pkg install python-pillow` biar 0 compile!)
if ! python3 -c "import PIL" >/dev/null 2>&1; then
  if command -v pkg >/dev/null 2>&1; then
    echo "[*] Memasang python-pillow prebuilt Termux..."
    pkg install -y python-pillow || true
  else
    pip install --quiet pillow || true
  fi
fi
if ! python3 -c "import flask, requests, qrcode" >/dev/null 2>&1; then
  echo "[*] Memasang paket Python murni (flask, requests, qrcode)..."
  pip install --quiet flask requests qrcode || pip install --quiet flask requests
fi
if ! command -v ffmpeg >/dev/null 2>&1 && command -v pkg >/dev/null 2>&1; then
  echo "[*] Memasang ffmpeg untuk generator video promo 9:16 TikTok/Reels..."
  pkg install -y ffmpeg || true
fi

# 2. Auto-isi .env dari Vercel Encrypted Vault (ZERO hardcoded PIN di Git!)
# Simpan PIN pribadi di ~/.kazeplay_sync_pin atau jalankan: SYNC_PIN=<PIN> bash start.sh
if [ -z "${SYNC_PIN:-}" ] && [ -f "$HOME/.kazeplay_sync_pin" ]; then
  SYNC_PIN="$(tr -d ' \r\n' < "$HOME/.kazeplay_sync_pin")"
fi
if ! grep -qE "^QIOSPAY_API_KEY=" "$APP_DIR/.env" 2>/dev/null \
   || ! grep -qE "^MAKE_SOCIAL_WEBHOOK_URL=" "$APP_DIR/.env" 2>/dev/null \
   || ! grep -qE "^BUFFER_API_KEY=" "$APP_DIR/.env" 2>/dev/null \
   || ! grep -qE "^BUFFER_X_CHANNEL_ID=" "$APP_DIR/.env" 2>/dev/null \
   || ! grep -qE "^BUFFER_INSTAGRAM_CHANNEL_ID=" "$APP_DIR/.env" 2>/dev/null \
   || ! grep -qE "^ZERNIO_API_KEY=" "$APP_DIR/.env" 2>/dev/null \
   || [ "${FORCE_SYNC:-0}" = "1" ]; then
  if [ -n "${SYNC_PIN:-}" ]; then
    SYNC_PIN="$SYNC_PIN" python3 "$APP_DIR/auto_env.py" --force || true
  else
    echo "[!] .env belum sinkron & SYNC_PIN tidak ditemukan. Simpan PIN di ~/.kazeplay_sync_pin atau jalankan SYNC_PIN=... bash start.sh"
  fi
fi

# 3. Hentikan instance KazePlay lama (jika sedang jalan) supaya tidak bentrok port 8090
PID_FILE="$APP_DIR/kazeplay.pid"
if [ -f "$PID_FILE" ]; then
  OLD_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
    echo "[*] Menghentikan KazePlay lama (PID $OLD_PID)..."
    kill -TERM "$OLD_PID" 2>/dev/null || true
    sleep 2
    kill -9 "$OLD_PID" 2>/dev/null || true
  fi
  rm -f "$PID_FILE"
fi
pkill -f "run_forever" 2>/dev/null || true
pkill -f "start_kazeplay" 2>/dev/null || true
pkill -f "python.*app\.py" 2>/dev/null || true
sleep 1

# 4. Jalankan supervisor watchdog di background (tahan crash & wake-lock Android)
chmod +x "$APP_DIR/start_kazeplay.sh" 2>/dev/null || true
nohup bash "$APP_DIR/start_kazeplay.sh" > "$APP_DIR/logs/supervisor.log" 2>&1 &
SUP_PID=$!

# 5. Opsional Auto-Mutation Listener (Termux:API -> 0% fee auto-lunas DANA/GoPay/BNI!)
pkill -f "termux_notif_listener.py" 2>/dev/null || true
if grep -qiE "^ENABLE_NOTIF_LISTENER=(true|1|yes)" "$APP_DIR/.env" 2>/dev/null; then
  nohup python3 "$APP_DIR/termux_notif_listener.py" > "$APP_DIR/logs/mutation_listener.log" 2>&1 &
  echo "🔔 Auto-Mutation Listener AKTIF (membaca notif DANA/GoPay/BNI tiap 3 detik)!"
fi
sleep 2

echo "✅ KazePlay Auto-Hub berjalan di background (Supervisor PID: $SUP_PID)!"
echo "🌐 Web Storefront & SEO Tools : http://localhost:8090"
echo "💓 Health Check (UptimeRobot) : http://localhost:8090/health"
echo "📜 Lihat log live             : tail -f $APP_DIR/logs/kazeplay.log"
echo "🛑 Hentikan KazePlay          : kill \$(cat $APP_DIR/kazeplay.pid) 2>/dev/null; pkill -f 'kazeplay/app.py'"
