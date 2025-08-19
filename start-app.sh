#!/bin/bash

echo "🚀 Starting E-commerce Application..."

# Start MongoDB if not running
if ! brew services list | grep -q "mongodb-community.*started"; then
    echo "📦 Starting MongoDB..."
    brew services start mongodb/brew/mongodb-community
    sleep 3
fi

# Start backend server
echo "🔧 Starting Backend Server..."
cd backend
node server.js &
BACKEND_PID=$!
cd ..

# Wait a moment for backend to start
sleep 3

# Start frontend server
echo "🎨 Starting Frontend Server..."
cd frontend
npm start &
FRONTEND_PID=$!
cd ..

echo "✅ Both servers are starting..."
echo "📱 Frontend: http://localhost:3000"
echo "🔌 Backend: http://localhost:5001"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for user to stop
wait
