#!/bin/bash
# Start backend on port 3001 (localhost)
cd /home/runner/workspace/invoiceflow-kenya/backend
node src/server.js &
BACKEND_PID=$!

# Start frontend on port 5000 (0.0.0.0)
cd /home/runner/workspace/invoiceflow-kenya/frontend

if [ "$NODE_ENV" = "production" ]; then
  npm run build && PORT=5000 HOST=0.0.0.0 npm run start -- -p 5000 -H 0.0.0.0 &
else
  PORT=5000 HOST=0.0.0.0 npm run dev -- -p 5000 -H 0.0.0.0 &
fi

FRONTEND_PID=$!

# Wait for either process to exit
wait -n $BACKEND_PID $FRONTEND_PID
