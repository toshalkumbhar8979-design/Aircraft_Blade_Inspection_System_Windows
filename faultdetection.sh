#!/usr/bin/env bash

# Aircraft Turbine Blade Defect Detection System Launcher

# Find script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

echo "============================================================"
echo "  Starting Blade Defect Detection System"
echo "============================================================"

# Function to clean up background processes on exit
cleanup() {
    echo ""
    echo "Shutting down servers..."
    if [ -n "$BACKEND_PID" ]; then
        kill "$BACKEND_PID" 2>/dev/null
    fi
    if [ -n "$FRONTEND_PID" ]; then
        kill "$FRONTEND_PID" 2>/dev/null
    fi
    # Extra safety kill for ports
    lsof -ti:8001 | xargs kill -9 2>/dev/null
    lsof -ti:5173 | xargs kill -9 2>/dev/null
    echo "Stopped."
    exit 0
}

# Register signal traps
trap cleanup SIGINT SIGTERM EXIT

# Check python virtual environment
if [ ! -d "bfl_venv" ]; then
    echo "Error: Virtual environment 'bfl_venv' not found in $SCRIPT_DIR!"
    exit 1
fi

# Check frontend node_modules
if [ ! -d "frontend/node_modules" ]; then
    echo "Installing frontend dependencies..."
    (cd frontend && npm install)
fi

# Ensure port 8001 is free
lsof -ti:8001 | xargs kill -9 2>/dev/null

# Start Backend Server
echo "Starting Backend (FastAPI on Port 8001)..."
(
    source "$SCRIPT_DIR/bfl_venv/bin/activate"
    cd "$SCRIPT_DIR/backend"
    python main.py
) &
BACKEND_PID=$!

# Wait briefly for backend
sleep 2

# Start Frontend Server
echo "Starting Frontend (Vite on Port 5173 with Wi-Fi access)..."
(
    cd "$SCRIPT_DIR/frontend"
    npm run dev
) &
FRONTEND_PID=$!

# Wait for Vite to bind
sleep 2

# Get Local IP Address for iPad / Wi-Fi testing
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "127.0.0.1")

echo ""
echo "============================================================"
echo "  SYSTEM READY!"
echo "============================================================"
echo "  Local Access:   http://localhost:5173"
echo "  Wi-Fi Access:   http://${LOCAL_IP}:5173  (Use this URL on iPad!)"
echo "============================================================"
echo "  Press Ctrl+C to stop all servers."
echo "============================================================"

# Keep script running
wait $BACKEND_PID $FRONTEND_PID
