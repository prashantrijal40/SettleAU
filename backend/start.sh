#!/bin/bash
set -e

echo "=== SettleAU Startup Sequence ==="

# Function to check database connection
check_db() {
    python << END
import sys
import psycopg2
import os
try:
    conn = psycopg2.connect(
        dbname=os.environ.get('DB_NAME'),
        user=os.environ.get('DB_USER'),
        password=os.environ.get('DB_PASSWORD'),
        host=os.environ.get('DB_HOST'),
        port=os.environ.get('DB_PORT', '5432'),
        connect_timeout=5
    )
    conn.close()
    sys.exit(0)
except Exception as e:
    print(f"Database connection failed: {e}")
    sys.exit(1)
END
}

echo "Waiting for database to be ready..."
MAX_RETRIES=5
COUNT=0
while ! check_db; do
    COUNT=$((COUNT+1))
    if [ $COUNT -ge $MAX_RETRIES ]; then
        echo "Database still not reachable after $MAX_RETRIES attempts. Proceeding anyway..."
        break
    fi
    echo "Retry $COUNT/$MAX_RETRIES..."
    sleep 5
done

echo "Running database migrations..."
python manage.py migrate --noinput

echo "Collecting static files..."
python manage.py collectstatic --noinput

echo "Starting Gunicorn on port 8080..."
exec gunicorn core.wsgi:application \
    --bind 0.0.0.0:8080 \
    --workers 3 \
    --timeout 120 \
    --access-logfile - \
    --error-logfile -
