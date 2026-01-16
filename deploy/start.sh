#!/bin/sh
set -e

echo "Starting Quartz Control Center..."

# Start API server in background
echo "Starting API server on port ${API_PORT:-3001}..."
cd /app/api
node dist/index.js &
API_PID=$!

# Wait for API to be ready
sleep 2

# Start Web server
echo "Starting Web server on port ${WEB_PORT:-3000}..."
cd /app/web
node server.js &
WEB_PID=$!

echo "Quartz Control Center started successfully!"
echo "  API: http://localhost:${API_PORT:-3001}"
echo "  Web: http://localhost:${WEB_PORT:-3000}"

# Handle shutdown
cleanup() {
    echo "Shutting down..."
    kill $API_PID $WEB_PID 2>/dev/null
    exit 0
}

trap cleanup SIGTERM SIGINT

# Wait for either process to exit
wait
