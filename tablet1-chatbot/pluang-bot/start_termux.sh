#!/data/data/com.termux/files/usr/bin/bash
# =============================================================
# PYROFUEL BOT - TERMUX ANDROID LAUNCHER v5.0 (INSTITUTIONAL)
# =============================================================
# T0.8: Zero hardcoded/base64 secrets in repository scripts
# T9.1: Single-instance flock + termux-wake-lock + heartbeat watchdog
# =============================================================

set -e
BOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$BOT_DIR"

echo ""
echo "============================================================"
echo "  PYROFUEL BOT v5.0 - INSTITUTIONAL TERMUX LAUNCHER"
echo "============================================================"

if [ "$1" = "--selftest" ]; then
    echo "[*] Menjalankan self-test lingkungan..."
    python3 termux_selftest.py
    exit 0
fi

graceful_stop_pid() {
    local target_pid="$1"
    local proc_name="${2:-process}"
    local wait_limit="${3:-15}"
    if [ -z "$target_pid" ] || ! kill -0 "$target_pid" 2>/dev/null; then
        return 0
    fi
    echo "[WATCHDOG] Mengirim SIGTERM ke ${proc_name} (PID ${target_pid}), menunggu hingga ${wait_limit}s..." >> "$BOT_DIR/logs/bot.log"
    kill -TERM "$target_pid" 2>/dev/null || true
    local waited=0
    while [ "$waited" -lt "$wait_limit" ]; do
        if ! kill -0 "$target_pid" 2>/dev/null; then
            return 0
        fi
        sleep 1
        waited=$(( waited + 1 ))
    done
    if kill -0 "$target_pid" 2>/dev/null; then
        echo "[WATCHDOG] ${proc_name} (PID ${target_pid}) tidak berhenti setelah ${wait_limit}s — eskalasi SIGKILL (kill -9) khusus PID ${target_pid}." >> "$BOT_DIR/logs/bot.log"
        kill -9 "$target_pid" 2>/dev/null || true
    fi
}

run_supervisor_loop() {
    mkdir -p "$BOT_DIR/logs" "$BOT_DIR/results"
    LOCK_FILE="$BOT_DIR/results/pyrofuel.lock"
    if command -v flock &>/dev/null; then
        exec 9>"$LOCK_FILE"
        if ! flock -n 9; then
            echo "[ERROR] Instance lain sedang berjalan (flock terkunci)." >> "$BOT_DIR/logs/bot.log"
            exit 1
        fi
    fi

    STARTUP_GRACE_SEC=180
    HB_STALE_SEC=240
    MONITOR_STALE_SEC=240
    GRACEFUL_SHUTDOWN_SEC=15
    MAX_LOG_BYTES=20971520
    LAST_BACKUP_DAY=""
    SRV_PID=""
    TG_PID=""
    BOT_PID=""
    export EMBED_AUTO_TRADER=0

    cleanup_all_children() {
        graceful_stop_pid "$BOT_PID" "auto_trader.py" "$GRACEFUL_SHUTDOWN_SEC"
        graceful_stop_pid "$SRV_PID" "server.py" 10
        graceful_stop_pid "$TG_PID" "telegram_bot.py" 10
    }
    trap cleanup_all_children EXIT INT TERM

    while true; do
        rm -f "$BOT_DIR/results/heartbeat.json" "$BOT_DIR/results/heartbeat.json.tmp"* 2>/dev/null || true
        python3 -c "import journal; journal.backup_journal_and_rotate_logs()" 9>&- 2>/dev/null || true
        BOOT_EPOCH=$(date +%s)
        echo "[SUPERVISOR] Memulai Pyrofuel Bot Suite pada $(date)..." >> "$BOT_DIR/logs/bot.log"
        if [ -z "$SRV_PID" ] || ! kill -0 "$SRV_PID" 2>/dev/null; then
            python3 "$BOT_DIR/server.py" 9>&- >> "$BOT_DIR/logs/server.log" 2>&1 &
            SRV_PID=$!
        fi
        if [ -z "$TG_PID" ] || ! kill -0 "$TG_PID" 2>/dev/null; then
            python3 "$BOT_DIR/telegram_bot.py" 9>&- >> "$BOT_DIR/logs/telegram.log" 2>&1 &
            TG_PID=$!
        fi
        python3 "$BOT_DIR/auto_trader.py" 9>&- >> "$BOT_DIR/logs/bot.log" 2>&1 &
        BOT_PID=$!

        while kill -0 "$BOT_PID" 2>/dev/null; do
            sleep 30
            for lf in "$BOT_DIR"/logs/*.log; do
                [ -f "$lf" ] || continue
                LSIZE=$(stat -c %s "$lf" 2>/dev/null || wc -c < "$lf" 2>/dev/null || echo 0)
                if [ "$LSIZE" -ge "$MAX_LOG_BYTES" ]; then
                    python3 -c "import journal; journal.rotate_log_files(max_bytes=20*1024*1024, keep=3)" 9>&- 2>/dev/null || true
                    break
                fi
            done
            CUR_DAY=$(date -u +%Y%m%d)
            if [ "$CUR_DAY" != "$LAST_BACKUP_DAY" ]; then
                python3 -c "import journal; journal.backup_state_and_journal(keep_days=7)" 9>&- 2>/dev/null || true
                LAST_BACKUP_DAY="$CUR_DAY"
            fi
            if [ -z "$SRV_PID" ] || ! kill -0 "$SRV_PID" 2>/dev/null; then
                echo "[SUPERVISOR] server.py berhenti — merestart..." >> "$BOT_DIR/logs/bot.log"
                python3 "$BOT_DIR/server.py" 9>&- >> "$BOT_DIR/logs/server.log" 2>&1 &
                SRV_PID=$!
            fi
            if [ -z "$TG_PID" ] || ! kill -0 "$TG_PID" 2>/dev/null; then
                echo "[SUPERVISOR] telegram_bot.py berhenti — merestart..." >> "$BOT_DIR/logs/bot.log"
                python3 "$BOT_DIR/telegram_bot.py" 9>&- >> "$BOT_DIR/logs/telegram.log" 2>&1 &
                TG_PID=$!
            fi
            NOW_EPOCH=$(date +%s)
            UPTIME=$(( NOW_EPOCH - BOOT_EPOCH ))
            if [ "$UPTIME" -ge "$STARTUP_GRACE_SEC" ]; then
                if [ ! -f "$BOT_DIR/results/heartbeat.json" ]; then
                    echo "[WATCHDOG] heartbeat.json hilang setelah ${UPTIME}s — merestart khusus auto_trader.py (PID ${BOT_PID})..." >> "$BOT_DIR/logs/bot.log"
                    graceful_stop_pid "$BOT_PID" "auto_trader.py" "$GRACEFUL_SHUTDOWN_SEC"
                    break
                fi
                HB_MTIME=$(stat -c %Y "$BOT_DIR/results/heartbeat.json" 2>/dev/null || date -r "$BOT_DIR/results/heartbeat.json" +%s 2>/dev/null || echo "$NOW_EPOCH")
                HB_AGE=$(( NOW_EPOCH - HB_MTIME ))
                HB_STALLED=$(python3 -c "import json,time; d=json.load(open('results/heartbeat.json')); st=str(d.get('status','')).upper(); lm=float(d.get('last_monitor_ts') or 0); age=(time.time()-lm) if lm>0 else 0; print('1' if (st=='MONITOR_STALLED' or age>${MONITOR_STALE_SEC}) else '0')" 9>&- 2>/dev/null || echo "0")
                if [ "$HB_AGE" -gt "$HB_STALE_SEC" ] || [ "$HB_STALLED" = "1" ]; then
                    echo "[WATCHDOG] Heartbeat stale/deadlock (hb_age=${HB_AGE}s > ${HB_STALE_SEC}s, stalled=${HB_STALLED}, uptime=${UPTIME}s). Merestart khusus auto_trader.py (PID ${BOT_PID})..." >> "$BOT_DIR/logs/bot.log"
                    graceful_stop_pid "$BOT_PID" "auto_trader.py" "$GRACEFUL_SHUTDOWN_SEC"
                    break
                fi
            fi
        done

        wait "$BOT_PID" 2>/dev/null || true
        echo "[SUPERVISOR] auto_trader.py berhenti (server.py & telegram_bot.py tetap aktif). Restart dalam 5 detik..." >> "$BOT_DIR/logs/bot.log"
        sleep 5
    done
}

if [ "$1" = "--supervisor" ]; then
    run_supervisor_loop
    exit 0
fi

# ─────────────────────────────────────────────────────────────
# STEP 1: Cek & Install Dependensi Sistem Termux
# ─────────────────────────────────────────────────────────────
echo ""
echo "[1/5] Mengecek paket sistem Termux..."

LAST_UPDATE_FILE="$HOME/.termux_last_update"
TODAY=$(date +%Y%m%d)
if [ ! -f "$LAST_UPDATE_FILE" ] || [ "$(cat "$LAST_UPDATE_FILE")" != "$TODAY" ]; then
    echo "     Memperbarui repositori Termux..."
    pkg update -y -q 2>/dev/null || true
    echo "$TODAY" > "$LAST_UPDATE_FILE"
fi

for pkg_name in python python-numpy openssl libffi tmux termux-api git util-linux; do
    if ! pkg list-installed 2>/dev/null | grep -q "^${pkg_name}"; then
        echo "     Installing $pkg_name..."
        pkg install -y "$pkg_name" || true
    fi
done

if ! python3 -c "import numpy" >/dev/null 2>&1; then
    echo "     [!] NumPy belum terbaca oleh python3 — auto-switch mirror Termux & install prebuilt python-numpy..."
    if [ -n "$PREFIX" ] && [ -d "$PREFIX/etc/apt" ] && command -v apt-get &> /dev/null; then
        for _mirror in "https://packages-cf.termux.dev/apt/termux-main" "https://grimler.se/termux/termux-main" "https://packages.termux.dev/apt/termux-main"; do
            printf "deb %s stable main\n" "$_mirror" > "$PREFIX/etc/apt/sources.list"
            rm -rf "$PREFIX/etc/termux/chosen_mirrors" 2>/dev/null || true
            if apt-get -o Acquire::ForceIPv4=true update -y; then
                DEBIAN_FRONTEND=noninteractive apt-get -o Acquire::ForceIPv4=true install -y \
                    -o Dpkg::Options::="--force-confdef" -o Dpkg::Options::="--force-confold" \
                    python libopenblas python-numpy && break || true
            fi
        done
    else
        python3 -m pip install --only-binary=:all: numpy --quiet || true
    fi
fi

python3 -m ensurepip --quiet 2>/dev/null || true
echo "     [OK] Python: $(python3 --version 2>&1) | NumPy: $(python3 -c 'import numpy; print(numpy.__version__)' 2>/dev/null || echo MISSING)"

# ─────────────────────────────────────────────────────────────
# STEP 2: Install Python Dependencies
# ─────────────────────────────────────────────────────────────
echo ""
echo "[2/5] Menginstall Python dependencies..."
pip install -q --upgrade pip 2>/dev/null || true
if [ -f "requirements-termux.txt" ]; then
    pip install -q -r requirements-termux.txt
else
    pip install -q flask flask-cors requests python-dotenv urllib3 websocket-client websockets
fi
echo "     [OK] Python libraries terinstall."

# ─────────────────────────────────────────────────────────────
# STEP 3: Konfigurasi .env (T0.8: Tanpa Hardcoded / Base64 Secret)
# ─────────────────────────────────────────────────────────────
echo ""
echo "[3/5] Mengecek konfigurasi .env..."
ENV_FILE="$BOT_DIR/.env"

if [ ! -f "$ENV_FILE" ]; then
    if [ -f "$BOT_DIR/.env.example" ]; then
        cp "$BOT_DIR/.env.example" "$ENV_FILE"
    else
        cat > "$ENV_FILE" << 'EOF'
AI_PROVIDER=groq
ALLOWED_TELEGRAM_CHAT_ID=
TELEGRAM_BOT_TOKEN=
BINANCE_API_KEY=
BINANCE_API_SECRET=
GROQ_API_KEY=
GEMINI_API_KEY=
OPENROUTER_API_KEY=
CEREBRAS_API_KEY=
EOF
    fi
    chmod 600 "$ENV_FILE" 2>/dev/null || true
    echo "     [!] File .env baru dibuat dari template. Silakan isi API keys Anda di $ENV_FILE."
else
    chmod 600 "$ENV_FILE" 2>/dev/null || true
    echo "     [OK] .env terverifikasi (permissions 600)."
fi

# ─────────────────────────────────────────────────────────────
# STEP 4: Wake-Lock & Anti-Sleep Android (T9.1)
# ─────────────────────────────────────────────────────────────
echo ""
echo "[4/5] Mengaktifkan Termux Wake-Lock..."
if command -v termux-wake-lock &>/dev/null; then
    termux-wake-lock
    echo "     [OK] CPU wake-lock aktif."
else
    echo "     [WARN] termux-wake-lock tidak tersedia."
fi

# ─────────────────────────────────────────────────────────────
# STEP 5: Single-Instance Lock + Heartbeat Watchdog Supervisor (T9.1)
# ─────────────────────────────────────────────────────────────
echo ""
echo "[5/5] Memulai supervisor bot dengan single-instance flock & heartbeat watchdog..."
mkdir -p "$BOT_DIR/logs" "$BOT_DIR/results"
LOCK_FILE="$BOT_DIR/results/pyrofuel.lock"

if command -v tmux &>/dev/null && [ -z "$TMUX" ]; then
    SESSION_NAME="pyrofuel"
    if tmux has-session -t "$SESSION_NAME" 2>/dev/null; then
        echo "     [!] Sesi tmux '$SESSION_NAME' sudah berjalan!"
        echo "     Gunakan: tmux attach -t $SESSION_NAME"
        exit 0
    fi

    echo "     [*] Membuka sesi tmux '$SESSION_NAME' di background..."
    tmux new-session -d -s "$SESSION_NAME" "bash \"$BOT_DIR/start_termux.sh\" --supervisor"
    echo "     [OK] Bot aktif di background dengan Heartbeat Watchdog!"
    echo "     - Lihat output scanner real-time: tail -f logs/bot.log"
    echo "     - Masuk ke dashboard terminal: tmux attach -t $SESSION_NAME"
else
    echo "     [*] Memulai supervisor dengan single-instance flock & Heartbeat Watchdog..."
    run_supervisor_loop
fi
