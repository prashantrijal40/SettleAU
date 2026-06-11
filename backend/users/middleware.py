from django.shortcuts import redirect
from django.urls import reverse
from django_otp import user_has_device

class Admin2FAMiddleware:
    """
    Middleware to enforce mandatory 2FA for all admin users.

    Security policy:
    - Staff users WITHOUT a confirmed TOTP device → redirect to 2fa-setup.
    - Staff users WITH a device but NOT yet verified this session → redirect to 2fa-verify.
    - All other requests pass through.

    This ensures no staff/superuser account can access the admin panel without
    having 2FA fully set up and verified.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path.startswith('/admin/'):
            # Allow access to login, logout, setup, verify, and static/jsi18n paths
            exempt_urls = [
                reverse('admin:login'),
                reverse('admin:logout'),
                reverse('admin:2fa_setup'),
                reverse('admin:2fa_verify'),
            ]
            if request.path in exempt_urls or request.path.startswith('/admin/jsi18n/'):
                return self.get_response(request)

            if request.user.is_authenticated and request.user.is_staff:
                if user_has_device(request.user, confirmed=True):
                    # Has a device but hasn't verified this session → verify
                    if not request.user.is_verified():
                        return redirect('admin:2fa_verify')
                else:
                    # No confirmed device at all → must set one up first
                    return redirect('admin:2fa_setup')

        return self.get_response(request)
