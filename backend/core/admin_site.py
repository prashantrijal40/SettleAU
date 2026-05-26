from django import forms
from django_otp import user_has_device
from django_otp.plugins.otp_totp.models import TOTPDevice
from django_otp.plugins.otp_totp.admin import TOTPDeviceAdmin
from django_otp.plugins.otp_static.models import StaticDevice
from django_otp.plugins.otp_static.admin import StaticDeviceAdmin
from unfold.admin import ModelAdmin
from unfold.sites import UnfoldAdminSite

from django.urls import path

class UnfoldAdminSiteExtended(UnfoldAdminSite):
    def get_urls(self):
        urls = super().get_urls()
        from users.admin_views import Admin2FASetupView, Admin2FAVerifyView
        custom_urls = [
            path('2fa-setup/', self.admin_view(Admin2FASetupView.as_view()), name='2fa_setup'),
            path('2fa-verify/', self.admin_view(Admin2FAVerifyView.as_view()), name='2fa_verify'),
        ]
        return custom_urls + urls

admin_site = UnfoldAdminSiteExtended(name='otp_unfold_admin')

# Register OTP models with Unfold-themed admin classes
class UnfoldTOTPDeviceAdmin(ModelAdmin, TOTPDeviceAdmin):
    pass

class UnfoldStaticDeviceAdmin(ModelAdmin, StaticDeviceAdmin):
    pass

admin_site.register(TOTPDevice, UnfoldTOTPDeviceAdmin)
admin_site.register(StaticDevice, UnfoldStaticDeviceAdmin)
