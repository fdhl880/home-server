#!/usr/bin/env bash
# ==============================================================================
# KAZEPLAY 24/7 ANTI-DIE WATCHDOG FOR TERMUX (ANDROID) & LINUX
# - Mengunci CPU Android dengan `termux-wake-lock` supaya tidak tidur/mati
# - Auto-restart `app.py` setiap kali crash/error (delay 3 detik)
# - Auto-sync `.env` otomatis bila belum ada
# - Cocok dijalankan di dalam `tmux new -s kazeplay`
#
# Cara update super simpel di Termux (dari folder repo):
#   git fetch origin main
#   git reset --hard origin/main
# Lalu jalankan:
#   bash kazeplay/run_forever.sh
# ==============================================================================
set -u

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"
mkdir -p logs data

PID_FILE="$APP_DIR/kazeplay_forever.pid"
LOG_FILE="$APP_DIR/logs/kazeplay.log"

# 1. Cegah 2 proses berjalan bersamaan (hentikan proses lama dengan rapi)
if [ -f "$PID_FILE" ]; then
  OLD_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
    echo "[KazePlay] Menghentikan watchdog lama (PID $OLD_PID)..."
    kill -TERM "$OLD_PID" 2>/dev/null || true
    sleep 2
  fi
fi
pkill -f "start_kazeplay" 2>/dev/null || true
pkill -f "python.*app\.py" 2>/dev/null || true
sleep 1
echo $$ > "$PID_FILE"

cleanup() {
  rm -f "$PID_FILE"
  if command -v termux-wake-unlock >/dev/null 2>&1; then
    termux-wake-unlock || true
  fi
}
trap cleanup EXIT INT TERM

# 2. Kunci Wake-Lock Android agar Termux TIDAK dimatikan saat layar mati
if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock || true
  echo "[KazePlay] termux-wake-lock AKTIF (CPU tidak tidur saat layar mati)."
fi

# 3. Pastikan paket dasar & ffmpeg terpasang (zero-compile di Termux!)
if ! python3 -c "import PIL" >/dev/null 2>&1; then
  if command -v pkg >/dev/null 2>&1; then
    pkg install -y python-pillow || true
  else
    pip install --quiet pillow || true
  fi
fi
if ! python3 -c "import flask, requests" >/dev/null 2>&1; then
  pip install --quiet flask requests qrcode || pip install --quiet flask requests || true
fi
if ! command -v ffmpeg >/dev/null 2>&1 && command -v pkg >/dev/null 2>&1; then
  pkg install -y ffmpeg || true
fi

# 4. Auto-sync .env jika belum ada (ZERO hardcoded PIN di Git!)
if [ -z "${SYNC_PIN:-}" ] && [ -f "$HOME/.kazeplay_sync_pin" ]; then
  SYNC_PIN="$(tr -d ' \r\n' < "$HOME/.kazeplay_sync_pin")"
fi
if [ ! -f "$APP_DIR/.env" ]; then
  if [ -n "${SYNC_PIN:-}" ]; then
    SYNC_PIN="$SYNC_PIN" python3 "$APP_DIR/auto_env.py" --force || true
  else
    echo "[KazePlay] .env belum ada — isi ~/.kazeplay_sync_pin atau jalankan SYNC_PIN=... bash run_forever.sh"
  fi
fi

echo "============================================================"
echo "  KAZEPLAY 24/7 WATCHDOG AKTIF (PRIME MOTION: 09, 13, 19 WIB)"
echo "  Log: $LOG_FILE"
echo "  Tekan Ctrl+B lalu D jika memakai tmux agar tetap jalan!"
echo "============================================================"

# Anti-Freeze Low-RAM Guards for Android Termux (e.g. Samsung Galaxy J5 Pro 3GB RAM)
export MALLOC_ARENA_MAX=2
export OMP_NUM_THREADS=2
export OPENBLAS_NUM_THREADS=2
export PYTHONOPTIMIZE=1
if [ -n "${TERMUX_VERSION:-}" ] || [ -d "/data/data/com.termux" ]; then
  export LOW_RAM_MODE="${LOW_RAM_MODE:-1}"
fi

# 5. Loop Watchdog Abadi — crash apa pun otomatis nyala lagi dalam 3 detik!
while true; do
  if command -v termux-wake-lock >/dev/null 2>&1; then
    termux-wake-lock || true
  fi
  if [ -f "$LOG_FILE" ] && [ "$(wc -c < "$LOG_FILE" 2>/dev/null || echo 0)" -gt 5242880 ]; then
    mv "$LOG_FILE" "${LOG_FILE}.prev" 2>/dev/null || true
  fi
  echo "[KazePlay] Menjalankan app.py (LOW_RAM_MODE=${LOW_RAM_MODE:-0}, nice +10) pada $(date '+%Y-%m-%d %H:%M:%S')..." | tee -a "$LOG_FILE"
  if command -v nice >/dev/null 2>&1; then
    nice -n 10 python3 "$APP_DIR/app.py" 2>&1 | tee -a "$LOG_FILE"
  else
    python3 "$APP_DIR/app.py" 2>&1 | tee -a "$LOG_FILE"
  fi
  CODE=${PIPESTATUS[0]}
  echo "[KazePlay] app.py berhenti (exit=$CODE) -> auto-restart dalam 3 detik..." | tee -a "$LOG_FILE"
  sleep 3
done
