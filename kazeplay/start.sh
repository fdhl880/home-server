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

# 1. Pastikan .env ada (tidak pernah menimpa .env milik user!)
if [ ! -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/.env.example" "$APP_DIR/.env"
  echo "[!] File .env baru dibuat dari .env.example — isi TELEGRAM_BOT_TOKEN & BNI di .env lalu jalankan ulang bash start.sh!"
fi

# 2. Pastikan dependensi ringan (flask, requests, pillow, qrcode) terpasang
if ! python3 -c "import flask, requests, PIL" >/dev/null 2>&1; then
  echo "[*] Memasang paket Python KazePlay (flask, requests, pillow, qrcode)..."
  pip install --quiet -r requirements.txt || pip install --quiet flask requests pillow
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
pkill -f "kazeplay/app.py" 2>/dev/null || true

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
