#!/usr/bin/env bash
# ==============================================================================
# TABLET1-CHATBOT: UNIFIED BLOOMBERG TERMINAL & PYROFUEL 28-PILLAR ENGINE
# ==============================================================================
set -e
export PYTHONUNBUFFERED=1

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

echo "=================================================================="
echo "🏛️ STARTING TABLET1-CHATBOT (BLOOMBERG TERMINAL & 28-PILLAR AI BOT)"
echo "📂 Location: $DIR"
echo "=================================================================="

# 0. Zero-Config Environment & Credential Bootstrap (No manual .env typing needed!)
if [ -f "bootstrap_credentials.py" ]; then
    python3 bootstrap_credentials.py 2>/dev/null || python bootstrap_credentials.py 2>/dev/null || true
elif [ -f "bootstrap_credentials.js" ]; then
    node bootstrap_credentials.js 2>/dev/null || true
fi

# 0b. Termux libicu / Node.js self-heal check (fixes: libicui18n.so.79 not found)
if ! node --version >/dev/null 2>&1; then
    echo "[!] Node.js library mismatch detected (e.g. libicui18n.so not found). Auto-syncing libicu + nodejs..."
    if command -v pkg &> /dev/null; then
        pkg update -y && pkg upgrade -y && pkg install -y libicu nodejs || pkg install -y libicu nodejs-lts || true
    fi
fi

# 1. Install Node.js dependencies if node_modules, ws, or web-push missing
if [ ! -d "node_modules" ] || [ ! -d "node_modules/ws" ]; then
    echo "[*] Installing Node.js dependencies..."
    npm install --no-audit --no-fund --silent || echo "[!] npm install skipped or minimal"
fi
if [ ! -d "node_modules/web-push" ]; then
    npm install web-push --no-audit --no-fund --silent >/dev/null 2>&1 || true
fi

# 2. Check Python, auto-fix broken Termux mirror (e.g. librehat 404 on 32-bit arm), & install prebuilt python-numpy
PY_BIN="python3"
if ! command -v python3 &> /dev/null; then
    PY_BIN="python"
fi

if ! $PY_BIN -c "import numpy" >/dev/null 2>&1; then
    echo "[*] NumPy belum terinstall di $PY_BIN — menginstall otomatis..."
    if [ -n "$PREFIX" ] && [ -d "$PREFIX/etc/apt" ] && command -v apt-get &> /dev/null; then
        # Switch broken/404 mirror (like termux.librehat.com on binary-arm) directly to official Cloudflare Termux CDN
        for _mirror in "https://packages-cf.termux.dev/apt/termux-main" "https://grimler.se/termux/termux-main" "https://packages.termux.dev/apt/termux-main"; do
            echo "[*] Menyetel mirror Termux stabil: $_mirror"
            printf "deb %s stable main\n" "$_mirror" > "$PREFIX/etc/apt/sources.list"
            rm -rf "$PREFIX/etc/termux/chosen_mirrors" 2>/dev/null || true
            if apt-get -o Acquire::ForceIPv4=true update -y; then
                DEBIAN_FRONTEND=noninteractive apt-get -o Acquire::ForceIPv4=true install -y \
                    -o Dpkg::Options::="--force-confdef" -o Dpkg::Options::="--force-confold" \
                    python libopenblas python-numpy && break || true
            fi
        done
    else
        $PY_BIN -m pip install --only-binary=:all: numpy --quiet || $PY_BIN -m pip install --prefer-binary numpy --quiet || true
    fi
fi
if $PY_BIN -c "import numpy" >/dev/null 2>&1; then
    echo "[OK] NumPy $($PY_BIN -c 'import numpy; print(numpy.__version__)' 2>/dev/null) siap."
else
    echo "[!] Peringatan: NumPy belum terdeteksi — cek koneksi internet lalu jalankan ulang bash start.sh."
fi

# Install pure-Python packages separately (never invoke pip on numpy on Termux ARM!)
$PY_BIN -m pip install flask flask-cors requests python-dotenv urllib3 websocket-client websockets --quiet || true

# 3. Initialize results directory and active positions if missing
mkdir -p pluang-bot/results
if [ ! -f "pluang-bot/results/active_positions.json" ]; then
    echo "[]" > pluang-bot/results/active_positions.json
fi

# 4. Clean up any zombie process holding port 4000
echo "[*] Ensuring Port 4000 & previous bot processes are clean..."
if command -v fuser &> /dev/null; then
    fuser -k 4000/tcp 2>/dev/null || true
fi
pkill -9 -f "node server.js" 2>/dev/null || true
pkill -9 -f "telegram_bot.py" 2>/dev/null || true
pkill -9 -f "auto_trader.py" 2>/dev/null || true
sleep 1

# 5. Launch Telegram Bot in background (Single Instance)
if [ -f "pluang-bot/telegram_bot.py" ]; then
    echo "[*] Launching Pyrofuel Telegram Bot (@idrisginting_bot) in background..."
    $PY_BIN pluang-bot/telegram_bot.py > telegram_bot.log 2>&1 &
fi

# 6. Start Unified Bloomberg & Crypto Futures Engine on Port 4000
# Note: server.js automatically spawns & supervises the single auto_trader.py instance (C4 Single-Instance Guard)
echo "[*] Launching Unified Bloomberg Terminal & 28-Pillar Crypto Engine on Port 4000..."
exec node server.js
