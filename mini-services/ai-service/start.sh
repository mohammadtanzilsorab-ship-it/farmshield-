#!/usr/bin/env bash
# Start the FarmShield AI inference microservice (FastAPI + PyTorch).
# Designed to be invoked by the dev.sh mini-service launcher via
# `bun run dev` from this directory's package.json.

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# Use the venv that already has torch + torchvision + fastapi installed
PYTHON="${PYTHON:-python3}"

# Ensure required packages are present (no-op if already installed)
$PYTHON -c "import fastapi, uvicorn, torch, torchvision, PIL, numpy" 2>/dev/null || {
  echo "[ai-service] Installing requirements..."
  pip install -q -r requirements.txt
}

export PYTHONPATH="$SCRIPT_DIR"
export AI_SERVICE_PORT="${AI_SERVICE_PORT:-8001}"

echo "[ai-service] Starting FarmShield AI inference service on port $AI_SERVICE_PORT"
exec $PYTHON -m uvicorn app.main:app --host 0.0.0.0 --port "$AI_SERVICE_PORT"
