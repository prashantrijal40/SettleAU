#!/bin/bash

# SettleAU Local Launcher for macOS

echo "🚀 Starting SettleAU locally..."

# Get the absolute path of the project root
PROJECT_ROOT=$(pwd)

# Start Backend in a new Terminal window
osascript -e "tell application \"Terminal\" to do script \"cd '$PROJECT_ROOT/backend' && source venv/bin/activate && python manage.py runserver\""
echo "✅ Backend starting on http://localhost:8000"

# Start Frontend in a new Terminal window
osascript -e "tell application \"Terminal\" to do script \"cd '$PROJECT_ROOT/frontend' && npm run dev\""
echo "✅ Frontend starting on http://localhost:3000"

echo "✨ All systems go! Check the new terminal windows for logs."
echo "🔗 Website: http://localhost:3000"
