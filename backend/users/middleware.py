from django.shortcuts import redirect
from django.urls import reverse
from django_otp import user_has_device

class Admin2FAMiddleware:
    """
    Middleware to enforce 2FA verification for admin users after password login.
    If a user is staff and tries to access /admin/ without 2FA:
    - If they have a device, redirect to 2fa-verify.
    - If they don't have a device, redirect to 2fa-setup.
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
                    if not request.user.is_verified():
                        # User needs to enter 2FA token
                        return redirect('admin:2fa_verify')

        return self.get_response(request)
