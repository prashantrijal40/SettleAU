# Use an official Python runtime as a parent image
FROM python:3.11-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Set work directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    libpq-dev \
    --no-install-recommends && \
    rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt /app/
RUN pip install --upgrade pip setuptools wheel && \
    pip install -r requirements.txt && \
    pip install gunicorn

# Copy project
COPY . /app/

# Collect static files at build time (requires dummy vars to pass settings checks)
RUN SECRET_KEY="build-time-secret-key-not-for-production" DEBUG="True" python manage.py collectstatic --noinput

# Make start script executable
RUN chmod +x /app/start.sh

# Expose the port the app runs on
EXPOSE 8000

# Use start.sh which runs migrations then starts the server
CMD ["/app/start.sh"]
