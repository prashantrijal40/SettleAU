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
    db_url = os.environ.get('DATABASE_URL')
    if db_url:
        print("Checking connection via DATABASE_URL...")
        conn = psycopg2.connect(db_url, connect_timeout=5)
    else:
        host = os.environ.get('DB_HOST') or os.environ.get('RDS_HOSTNAME')
        name = os.environ.get('DB_NAME') or os.environ.get('RDS_DB_NAME')
        user = os.environ.get('DB_USER') or os.environ.get('RDS_USERNAME')
        pw = os.environ.get('DB_PASSWORD') or os.environ.get('RDS_PASSWORD')
        port = os.environ.get('DB_PORT') or os.environ.get('RDS_PORT', '5432')
        
        if not host:
            print("No database host configured (DB_HOST/RDS_HOSTNAME missing).")
            sys.exit(1)
            
        print(f"Checking connection to {host}:{port}...")
        conn = psycopg2.connect(
            dbname=name,
            user=user,
            password=pw,
            host=host,
            port=port,
            connect_timeout=5
        )
    conn.close()
    print("Database connection successful!")
    sys.exit(0)
except Exception as e:
    print(f"Database connection failed: {e}")
    sys.exit(1)
END
}

echo "Waiting for database to be ready..."
MAX_RETRIES=10
COUNT=0
while ! check_db; do
    COUNT=$((COUNT+1))
    if [ $COUNT -ge $MAX_RETRIES ]; then
        echo "CRITICAL: Database still not reachable after $MAX_RETRIES attempts."
        if [ "$DEBUG" = "False" ]; then
            echo "CRITICAL: In production mode, failing startup to prevent data loss via SQLite fallback."
            exit 1
        else
            echo "Proceeding with fallback for development/local mode..."
            break
        fi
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
