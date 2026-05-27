from django_otp.plugins.otp_totp.models import TOTPDevice
from django_otp.plugins.otp_totp.admin import TOTPDeviceAdmin
from django_otp.plugins.otp_static.models import StaticDevice
from django_otp.plugins.otp_static.admin import StaticDeviceAdmin
from unfold.admin import ModelAdmin
from unfold.sites import UnfoldAdminSite

from django.contrib import admin
from django.contrib.admin.models import LogEntry, ADDITION, CHANGE, DELETION
from django.urls import path
from django.utils.html import format_html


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


# ──────────────────────────────────────────────────────────────────────
# Audit log — read-only surface over django.contrib.admin.LogEntry
# ──────────────────────────────────────────────────────────────────────
_ACTION_BADGE = {
    ADDITION: ("Created", "success"),
    CHANGE:   ("Updated", "info"),
    DELETION: ("Deleted", "danger"),
}


class AuditLogAdmin(ModelAdmin):
    """Read-only admin for the built-in Django LogEntry table.

    Surfaces *who changed what* in the admin. Inserts/updates/deletes only —
    pure reads are not logged by Django's framework.
    """

    list_display = ("action_time_col", "user_col", "action_col", "target_col", "change_col")
    list_filter = ("action_flag", "content_type", "user")
    search_fields = ("object_repr", "change_message", "user__email", "user__display_name")
    date_hierarchy = "action_time"
    ordering = ("-action_time",)
    list_per_page = 50
    list_select_related = ("user", "content_type")

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        # Allow opening for read; saves are blocked because all fields are readonly.
        return request.user.is_active and request.user.is_staff

    def has_delete_permission(self, request, obj=None):
        return False

    def get_readonly_fields(self, request, obj=None):
        return [f.name for f in self.model._meta.fields]

    @admin.display(description="When", ordering="action_time")
    def action_time_col(self, obj):
        return format_html(
            '<span title="{}">{}</span>',
            obj.action_time.isoformat(),
            obj.action_time.strftime("%b %d, %Y · %H:%M"),
        )

    @admin.display(description="User", ordering="user__email")
    def user_col(self, obj):
        if not obj.user_id:
            return "—"
        name = getattr(obj.user, "display_name", None) or obj.user.email
        return format_html(
            '<div style="line-height:1.25"><div style="font-weight:600">{}</div>'
            '<div style="font-size:12px;color:var(--color-base-500)">{}</div></div>',
            name, obj.user.email,
        )

    @admin.display(description="Action", ordering="action_flag")
    def action_col(self, obj):
        label, variant = _ACTION_BADGE.get(obj.action_flag, ("Unknown", "neutral"))
        return format_html('<span class="badge b-{}">{}</span>', variant, label)

    @admin.display(description="Object")
    def target_col(self, obj):
        ct = obj.content_type.name if obj.content_type_id else "—"
        return format_html(
            '<div style="line-height:1.25"><div style="font-weight:600">{}</div>'
            '<div style="font-size:12px;color:var(--color-base-500)">{}</div></div>',
            obj.object_repr or "—", ct,
        )

    @admin.display(description="Change details")
    def change_col(self, obj):
        msg = obj.get_change_message() if obj.action_flag == CHANGE else ""
        if not msg and obj.action_flag == ADDITION:
            msg = "Created"
        if not msg and obj.action_flag == DELETION:
            msg = "Deleted"
        return msg or "—"


from django.contrib.admin.models import LogEntry as _LogEntryModel  # alias for clarity
admin_site.register(_LogEntryModel, AuditLogAdmin)
