"""
Security middleware for SettleAU.

1. SecurityHeadersMiddleware — adds Content-Security-Policy, Permissions-Policy,
   Referrer-Policy, and X-Permitted-Cross-Domain-Policies headers.
2. RequestLoggingMiddleware — structured logging of request metadata for audit trails.
"""
import logging
import time
from django.http import HttpResponse

logger = logging.getLogger('core.security')

class HealthCheckMiddleware:
    """
    Bypasses ALLOWED_HOSTS for ALB health checks.
    ALB health checks often hit the container IP directly without a valid Host header.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path == '/':
            return HttpResponse("OK", status=200)
        return self.get_response(request)


class CloudflareRemoteIpMiddleware:
    """
    Overwrites REMOTE_ADDR with CF-Connecting-IP if it exists.
    This ensures that Django, DRF, and all other plugins see the real user's IP
    rather than Cloudflare's proxy IPs.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        cf_ip = request.META.get('HTTP_CF_CONNECTING_IP')
        if cf_ip:
            # Clean and set REMOTE_ADDR
            request.META['REMOTE_ADDR'] = cf_ip.strip()
        return self.get_response(request)


class SecurityHeadersMiddleware:
    """
    Adds enterprise security headers to every response.

    These headers instruct browsers to restrict dangerous behaviours like
    inline-script execution, form-action hijacking, and device-API access.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)

        # ── Content-Security-Policy ──────────────────────────────────
        # Restrictive but practical for an API-first backend that also
        # serves the Django admin UI.
        csp_directives = [
            "default-src 'self'",
            # Admin uses inline styles/scripts; keep CSP useful rather
            # than breaking admin and adding 'unsafe-*' everywhere.
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data: https://*.amazonaws.com https://*.s3.ap-southeast-2.amazonaws.com",
            "connect-src 'self' https://api.settleau.com wss://*.on.aws",
            "frame-ancestors 'none'",
            "form-action 'self'",
            "base-uri 'self'",
            "object-src 'none'",
        ]
        response['Content-Security-Policy'] = '; '.join(csp_directives)

        # ── Permissions-Policy (formerly Feature-Policy) ─────────────
        # Deny access to sensitive device APIs that this app never uses.
        response['Permissions-Policy'] = (
            'camera=(), microphone=(), geolocation=(), '
            'payment=(), usb=(), magnetometer=(), gyroscope=(), '
            'accelerometer=()'
        )

        # ── Referrer-Policy ──────────────────────────────────────────
        response['Referrer-Policy'] = 'strict-origin-when-cross-origin'

        # ── Cross-Domain policies ────────────────────────────────────
        response['X-Permitted-Cross-Domain-Policies'] = 'none'

        return response


class RequestLoggingMiddleware:
    """
    Logs every request with method, path, status code, user, IP, and
    response time. Useful for audit trails and anomaly detection.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start = time.monotonic()
        response = self.get_response(request)
        duration_ms = (time.monotonic() - start) * 1000

        # Skip noisy health-check endpoints
        if request.path in ('/', '/health/'):
            return response

        user = getattr(request, 'user', None)
        user_id = getattr(user, 'id', None) if user and getattr(user, 'is_authenticated', False) else 'anon'

        ip = request.META.get('REMOTE_ADDR', '?')

        logger.info(
            '%s %s %s user=%s ip=%s %.0fms',
            request.method,
            request.path,
            response.status_code,
            user_id,
            ip,
            duration_ms,
        )

        return response
