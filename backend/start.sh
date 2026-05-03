#!/bin/bash
set -e

# Print database connection info for debugging
echo "=== Database Connection Check ==="
echo "DB_HOST is set: $([ -n \"$DB_HOST\" ] && echo 'YES' || echo 'NO')"
echo "DB_NAME is set: $([ -n \"$DB_NAME\" ] && echo 'YES' || echo 'NO')"
echo "DATABASE_URL is set: $([ -n \"$DATABASE_URL\" ] && echo 'YES' || echo 'NO')"
echo "================================="

# Run migrations
echo "Running migrations..."
python manage.py migrate --noinput

# Collect static files
echo "Collecting static files..."
python manage.py collectstatic --noinput

# Start Gunicorn
echo "Starting server on port 8080..."
gunicorn core.wsgi:application --bind 0.0.0.0:8080 --workers 3 --timeout 120
