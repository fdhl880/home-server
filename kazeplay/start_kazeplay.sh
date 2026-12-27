#!/usr/bin/env bash
# KazePlay Termux / Linux Self-Healing Watchdog Launcher
# - Holds termux-wake-lock (if on Android Termux) so OS does not sleep the server
# - Prevents duplicate instances via PID lockfile
# - Auto-restarts on crash with capped backoff and rotates log files
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"
mkdir -p logs data

PID_FILE="$APP_DIR/kazeplay.pid"
LOG_FILE="$APP_DIR/logs/kazeplay.log"

if [ -f "$PID_FILE" ]; then
  OLD_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
    echo "[KazePlay] Already running (PID $OLD_PID). Stop it first before restarting."
    exit 0
  fi
fi

echo $$ > "$PID_FILE"
trap 'rm -f "$PID_FILE"; command -v termux-wake-unlock >/dev/null 2>&1 && termux-wake-unlock || true' EXIT

if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock || true
  echo "[KazePlay] Termux wake-lock acquired."
fi

# Anti-Freeze Low-RAM Guards for Android Termux (e.g. Samsung Galaxy J5 Pro 3GB RAM)
export MALLOC_ARENA_MAX=2
export OMP_NUM_THREADS=2
export OPENBLAS_NUM_THREADS=2
export PYTHONOPTIMIZE=1
if [ -n "${TERMUX_VERSION:-}" ] || [ -d "/data/data/com.termux" ]; then
  export LOW_RAM_MODE="${LOW_RAM_MODE:-1}"
fi

BACKOFF=3
while true; do
  if command -v termux-wake-lock >/dev/null 2>&1; then
    termux-wake-lock || true
  fi
  # Rotate log if > 5 MB
  if [ -f "$LOG_FILE" ] && [ "$(wc -c < "$LOG_FILE")" -gt 5242880 ]; then
    mv "$LOG_FILE" "${LOG_FILE}.prev"
  fi
  echo "[KazePlay] Starting server (LOW_RAM_MODE=${LOW_RAM_MODE:-0}, nice +10) at $(date -u '+%Y-%m-%d %H:%M:%S UTC')..." | tee -a "$LOG_FILE"
  set +e
  if command -v nice >/dev/null 2>&1; then
    nice -n 10 python3 app.py >> "$LOG_FILE" 2>&1
  else
    python3 app.py >> "$LOG_FILE" 2>&1
  fi
  EXIT_CODE=$?
  set -e
  echo "[KazePlay] Process exited with code $EXIT_CODE — restarting in ${BACKOFF}s..." | tee -a "$LOG_FILE"
  sleep "$BACKOFF"
  BACKOFF=$(( BACKOFF < 30 ? BACKOFF * 2 : 30 ))
done
