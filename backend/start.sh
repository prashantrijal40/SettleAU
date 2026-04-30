#!/bin/bash

# Wait for database if needed
# (App Runner handles this mostly, but good for stability)

# Run migrations
echo "Running migrations..."
python manage.py migrate --noinput

# Collect static files
echo "Collecting static files..."
python manage.py collectstatic --noinput

# Start Gunicorn (or Daphne if using WebSockets)
echo "Starting server..."
# Using daphne to support both HTTP and WebSockets
daphne -b 0.0.0.0 -p 8080 core.asgi:application
