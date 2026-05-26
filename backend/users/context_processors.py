from django_otp import user_has_device

def admin_2fa_suggestion(request):
    if request.path.startswith('/admin/'):
        if request.user.is_authenticated and request.user.is_staff:
            # Show suggestion if they do NOT have a confirmed 2FA device
            if not user_has_device(request.user, confirmed=True):
                return {
                    'show_2fa_suggestion': True
                }
    return {
        'show_2fa_suggestion': False
    }
