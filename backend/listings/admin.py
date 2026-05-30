from django.contrib import admin, messages
from django.utils.html import format_html
from django.utils.safestring import mark_safe
from unfold.admin import ModelAdmin, GenericTabularInline

from core.admin_site import admin_site
from core.admin_actions import CSVExportMixin
from .models import (
    JobListing, RoomListing, ListingImage,
    JobApplication, RoomApplication, SavedListing,
)


# ──────────────────────────────────────────────────────────────────────
# Helpers (duplicated from users.admin to keep apps loosely coupled)
# ──────────────────────────────────────────────────────────────────────
def _badge(text: str, variant: str = "neutral") -> str:
    return format_html('<span class="badge b-{}">{}</span>', variant, text)


# Literal HTML constants — no user input, safe by construction.
_THUMB_PLACEHOLDER = mark_safe(  # nosec B308 - static literal markup
    '<span class="admin-thumb-placeholder"><span class="material-symbols-outlined">image</span></span>'
)
_THUMB_BROKEN = mark_safe(  # nosec B308 - static literal markup
    '<span class="admin-thumb-placeholder"><span class="material-symbols-outlined">broken_image</span></span>'
)


def _thumb(image_field):
    if not image_field:
        return _THUMB_PLACEHOLDER
    try:
        return format_html('<img class="admin-thumb" src="{}" alt="" loading="lazy" />', image_field.url)
    except Exception:
        return _THUMB_BROKEN


def _truncate(value, length=60):
    if not value:
        return ""
    value = value.replace("\n", " ").strip()
    return value if len(value) <= length else value[: length - 1] + "…"


APPLICATION_STATUS_VARIANTS = {
    "pending": "warning",
    "accepted": "success",
    "approved": "success",
    "rejected": "danger",
    "declined": "danger",
    "withdrawn": "neutral",
    "shortlisted": "info",
    "reviewing": "info",
}


def _status_badge(status: str):
    if not status:
        return _badge("Unknown", "neutral")
    return _badge(status.title(), APPLICATION_STATUS_VARIANTS.get(status.lower(), "neutral"))


class ListingImageInline(GenericTabularInline):
    model = ListingImage
    extra = 0


# ──────────────────────────────────────────────────────────────────────
# Listings (Job + Room)
# ──────────────────────────────────────────────────────────────────────
class _BaseListingAdmin(CSVExportMixin, ModelAdmin):
    list_display_links = ("title_col",)
    list_filter = ("is_active", "location")
    actions = ("activate_listings", "deactivate_listings")
    list_per_page = 25
    # JOIN the owner so owner_col doesn't issue a query per row (N+1).
    list_select_related = ("owner",)
    # Skip the extra unfiltered COUNT(*) the changelist runs for the "X results" hint.
    show_full_result_count = False
    autocomplete_fields = ("owner",)
    inlines = [ListingImageInline]
    date_hierarchy = "created_at"
    ordering = ("-created_at",)
    readonly_fields = ("slug", "latitude", "longitude", "created_at")
    csv_export_fields = (
        "id", "owner__email", "title", "location", "is_active", "created_at",
    )

    @admin.display(description="")
    def thumb_col(self, obj):
        return _thumb(obj.cover_image)

    @admin.display(description="Title", ordering="title")
    def title_col(self, obj):
        return format_html(
            '<div style="line-height:1.25"><div style="font-weight:600">{}</div>'
            '<div style="font-size:12px;color:var(--color-base-500)">{}</div></div>',
            _truncate(obj.title, 60), obj.location or "—",
        )

    @admin.display(description="Owner", ordering="owner__email")
    def owner_col(self, obj):
        return obj.owner.email if obj.owner_id else "—"

    @admin.display(description="Status")
    def active_col(self, obj):
        return _badge("Active", "success") if obj.is_active else _badge("Inactive", "neutral")

    @admin.display(description="Posted", ordering="created_at")
    def created_col(self, obj):
        return format_html(
            '<span title="{}">{}</span>',
            obj.created_at.isoformat(),
            obj.created_at.strftime("%b %d, %Y"),
        )

    @admin.action(description="Activate selected listings")
    def activate_listings(self, request, queryset):
        n = queryset.update(is_active=True)
        self.message_user(request, f"Activated {n} listing(s).", level=messages.SUCCESS)

    @admin.action(description="Deactivate selected listings")
    def deactivate_listings(self, request, queryset):
        n = queryset.update(is_active=False)
        self.message_user(request, f"Deactivated {n} listing(s).", level=messages.WARNING)


@admin.register(JobListing, site=admin_site)
class JobListingAdmin(_BaseListingAdmin):
    list_display = (
        "thumb_col",
        "title_col",
        "owner_col",
        "salary_col",
        "type_col",
        "active_col",
        "created_col",
    )
    list_filter = ("is_active", "job_type", "location")
    search_fields = ("title", "description", "location", "owner__email")
    fieldsets = (
        ("Listing", {"fields": ("owner", "title", "slug", "description", "cover_image", "is_active")}),
        ("Job Details", {"fields": ("job_type", "salary_range", "requirements")}),
        ("Location", {"fields": ("location", "latitude", "longitude")}),
        ("Timestamps", {"fields": ("created_at",)}),
    )

    @admin.display(description="Salary", ordering="salary_range")
    def salary_col(self, obj):
        return obj.salary_range or "—"

    @admin.display(description="Type", ordering="job_type")
    def type_col(self, obj):
        variant = {"FT": "primary", "PT": "info", "CT": "warning", "CS": "neutral"}.get(obj.job_type, "neutral")
        return _badge(obj.get_job_type_display(), variant)


@admin.register(RoomListing, site=admin_site)
class RoomListingAdmin(_BaseListingAdmin):
    list_display = (
        "thumb_col",
        "title_col",
        "owner_col",
        "price_col",
        "type_col",
        "active_col",
        "created_col",
    )
    list_filter = ("is_active", "room_type", "location")
    search_fields = ("title", "description", "location", "owner__email")
    fieldsets = (
        ("Listing", {"fields": ("owner", "title", "slug", "description", "cover_image", "is_active")}),
        ("Room Details", {"fields": ("room_type", "price_per_week", "amenities")}),
        ("Location", {"fields": ("location", "latitude", "longitude")}),
        ("Timestamps", {"fields": ("created_at",)}),
    )

    @admin.display(description="Price / wk", ordering="price_per_week")
    def price_col(self, obj):
        return f"${obj.price_per_week:,.0f}" if obj.price_per_week is not None else "—"

    @admin.display(description="Type", ordering="room_type")
    def type_col(self, obj):
        variant = {"ST": "primary", "SH": "info", "PR": "neutral"}.get(obj.room_type, "neutral")
        return _badge(obj.get_room_type_display(), variant)


# ──────────────────────────────────────────────────────────────────────
# Applications
# ──────────────────────────────────────────────────────────────────────
class _BaseApplicationAdmin(CSVExportMixin, ModelAdmin):
    list_filter = ("status", "applied_at")
    actions = ("accept_applications", "reject_applications", "mark_pending", "shortlist_applications")
    list_per_page = 25
    show_full_result_count = False
    date_hierarchy = "applied_at"
    ordering = ("-applied_at",)

    @admin.display(description="Status", ordering="status")
    def status_col(self, obj):
        return _status_badge(obj.status)

    @admin.display(description="Applied", ordering="applied_at")
    def applied_col(self, obj):
        return format_html(
            '<span title="{}">{}</span>',
            obj.applied_at.isoformat(),
            obj.applied_at.strftime("%b %d, %Y"),
        )

    @admin.action(description="Mark as Accepted")
    def accept_applications(self, request, queryset):
        n = queryset.update(status="Accepted")
        self.message_user(request, f"Accepted {n} application(s).", level=messages.SUCCESS)

    @admin.action(description="Mark as Rejected")
    def reject_applications(self, request, queryset):
        n = queryset.update(status="Rejected")
        self.message_user(request, f"Rejected {n} application(s).", level=messages.WARNING)

    @admin.action(description="Mark as Pending")
    def mark_pending(self, request, queryset):
        n = queryset.update(status="Pending")
        self.message_user(request, f"Reset {n} application(s) to Pending.", level=messages.INFO)

    @admin.action(description="Mark as Shortlisted")
    def shortlist_applications(self, request, queryset):
        n = queryset.update(status="Shortlisted")
        self.message_user(request, f"Shortlisted {n} application(s).", level=messages.INFO)


@admin.register(JobApplication, site=admin_site)
class JobApplicationAdmin(_BaseApplicationAdmin):
    list_display = ("applicant_col", "job_col", "status_col", "applied_col")
    list_select_related = ("applicant", "job")
    search_fields = ("applicant__email", "job__title", "contact_email", "phone")
    autocomplete_fields = ("applicant", "job")
    readonly_fields = ("applied_at",)
    csv_export_fields = (
        "id", "applicant__email", "job__title", "status",
        "contact_email", "phone", "years_experience", "available_start", "applied_at",
    )

    fieldsets = (
        ("Application", {"fields": ("job", "applicant", "status")}),
        ("Candidate Details", {"fields": ("cover_letter", "resume", "phone", "contact_email", "years_experience", "available_start")}),
        ("Timestamps", {"fields": ("applied_at",)}),
    )

    @admin.display(description="Applicant", ordering="applicant__email")
    def applicant_col(self, obj):
        return obj.applicant.email if obj.applicant_id else "—"

    @admin.display(description="Job", ordering="job__title")
    def job_col(self, obj):
        return _truncate(getattr(obj.job, "title", "—"), 50)


@admin.register(RoomApplication, site=admin_site)
class RoomApplicationAdmin(_BaseApplicationAdmin):
    list_display = ("applicant_col", "room_col", "status_col", "applied_col")
    list_select_related = ("applicant", "room")
    search_fields = ("applicant__email", "room__title", "contact_email", "phone")
    autocomplete_fields = ("applicant", "room")
    readonly_fields = ("applied_at",)
    csv_export_fields = (
        "id", "applicant__email", "room__title", "status",
        "contact_email", "phone", "occupation", "monthly_income", "move_in_date", "applied_at",
    )

    fieldsets = (
        ("Application", {"fields": ("room", "applicant", "status")}),
        ("Candidate Details", {"fields": ("message", "phone", "contact_email", "occupation", "monthly_income", "move_in_date")}),
        ("Timestamps", {"fields": ("applied_at",)}),
    )

    @admin.display(description="Applicant", ordering="applicant__email")
    def applicant_col(self, obj):
        return obj.applicant.email if obj.applicant_id else "—"

    @admin.display(description="Room", ordering="room__title")
    def room_col(self, obj):
        return _truncate(getattr(obj.room, "title", "—"), 50)


@admin.register(SavedListing, site=admin_site)
class SavedListingAdmin(ModelAdmin):
    list_display = ("user", "content_type", "object_id", "created_at")
    list_select_related = ("user", "content_type")
    list_filter = ("content_type", "created_at")
    search_fields = ("user__email",)
    autocomplete_fields = ("user",)
    date_hierarchy = "created_at"
    ordering = ("-created_at",)
