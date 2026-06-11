from django.contrib import admin, messages
from django.db.models import Count
from django.utils.html import format_html
from django.utils.safestring import mark_safe
from unfold.admin import ModelAdmin, TabularInline

from core.admin_site import admin_site
from core.admin_actions import CSVExportMixin
from .models import (
    CustomUser, UserRole, EmployerProfile, SeekerProfile, Message,
    RoomMessage, Notification, FeedPost, FeedPostImage, FeedPostReport,
    FeedLike, FeedComment,
)


# ──────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────
def _badge(text: str, variant: str = "neutral") -> str:
    """Render a status pill matching the .badge classes in settleau-admin.css."""
    return format_html(
        '<span class="badge b-{variant}">{text}</span>',
        variant=variant,
        text=text,
    )


def _avatar(user):
    """Render an initial-based avatar circle for the user list."""
    if not user:
        return ""
    url = None
    if getattr(user, "profile_picture", None):
        try:
            url = user.profile_picture.url
        except Exception:
            url = None  # storage backend failed — fall back to initial
    if url:
        return format_html('<span class="admin-avatar"><img src="{}" alt="" /></span>', url)
    initial = (user.display_name or user.email or "?").strip()[:1].upper() or "?"
    return format_html('<span class="admin-avatar">{}</span>', initial)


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


# ──────────────────────────────────────────────────────────────────────
# Users
# ──────────────────────────────────────────────────────────────────────
@admin.register(CustomUser, site=admin_site)
class CustomUserAdmin(CSVExportMixin, ModelAdmin):
    list_display = (
        "avatar_col",
        "identity_col",
        "permissions_col",
        "status_col",
        "joined_col",
    )
    list_display_links = ("identity_col",)
    list_filter = ("is_staff", "is_superuser", "is_active", "is_verified")
    search_fields = ("email", "display_name", "location", "company_name")
    readonly_fields = ("date_joined", "last_login")
    ordering = ("-date_joined",)
    list_per_page = 25
    date_hierarchy = "date_joined"
    show_full_result_count = False
    autocomplete_fields = ()  # email is the natural key — search works fine
    actions = ("activate_users", "deactivate_users", "mark_verified", "mark_unverified")
    csv_export_fields = (
        "id", "email", "display_name", "is_active", "is_staff", "is_superuser",
        "is_verified", "is_contact_email_verified", "location", "company_name",
        "phone_number", "contact_email", "date_joined", "last_login",
    )

    def get_readonly_fields(self, request, obj=None):
        ro = list(super().get_readonly_fields(request, obj))
        if obj is not None:
            # Lock down the natural key on existing users; never editable via admin.
            for name in ("email", "date_joined"):
                if name not in ro:
                    ro.append(name)
            # Non-superusers cannot escalate themselves or others to superuser.
            if not request.user.is_superuser:
                ro.extend(["is_superuser", "user_permissions", "groups"])
        return ro

    fieldsets = (
        ("Identity", {
            "fields": ("email", "display_name", "profile_picture", "bio", "location"),
        }),
        ("Contact", {
            "fields": ("phone_number", "contact_email", "company_name", "show_email", "show_phone"),
        }),
        ("Verification & Status", {
            "fields": ("is_verified", "is_contact_email_verified", "is_active"),
        }),
        ("Permissions", {
            "fields": ("is_staff", "is_superuser", "groups", "user_permissions"),
            "classes": ("collapse",),
        }),
        ("Timestamps", {
            "fields": ("date_joined", "last_login"),
        }),
    )

    # ── columns ─────────────────────────────────────────────────────
    @admin.display(description="")
    def avatar_col(self, obj):
        return _avatar(obj)

    @admin.display(description="User", ordering="email")
    def identity_col(self, obj):
        name = obj.display_name or obj.email.split("@")[0]
        return format_html(
            '<div style="line-height:1.25"><div style="font-weight:600">{}</div>'
            '<div style="font-size:12px;color:var(--color-base-500)">{}</div></div>',
            name, obj.email,
        )

    @admin.display(description="Role")
    def permissions_col(self, obj):
        if obj.is_superuser:
            return _badge("Superuser", "primary")
        if obj.is_staff:
            return _badge("Staff", "info")
        return _badge("Member", "neutral")

    @admin.display(description="Status")
    def status_col(self, obj):
        # _badge() returns SafeString; format_html passes those through unescaped,
        # so the composed result is safe without ever touching mark_safe directly.
        active = _badge("Active", "success") if obj.is_active else _badge("Disabled", "danger")
        if obj.is_verified:
            return format_html("{} {}", active, _badge("Verified", "info"))
        return active

    @admin.display(description="Joined", ordering="date_joined")
    def joined_col(self, obj):
        if not obj.date_joined:
            return "—"
        return format_html(
            '<span title="{}">{}</span>',
            obj.date_joined.isoformat(),
            obj.date_joined.strftime("%b %d, %Y"),
        )

    # ── bulk actions ────────────────────────────────────────────────
    @admin.action(description="Activate selected users")
    def activate_users(self, request, queryset):
        n = queryset.update(is_active=True)
        self.message_user(request, f"Activated {n} user(s).", level=messages.SUCCESS)

    @admin.action(description="Deactivate selected users")
    def deactivate_users(self, request, queryset):
        n = queryset.exclude(pk=request.user.pk).update(is_active=False)
        self.message_user(request, f"Deactivated {n} user(s) (your own account is preserved).", level=messages.WARNING)

    @admin.action(description="Mark selected users as verified")
    def mark_verified(self, request, queryset):
        n = queryset.update(is_verified=True)
        self.message_user(request, f"Marked {n} user(s) as verified.", level=messages.SUCCESS)

    @admin.action(description="Mark selected users as unverified")
    def mark_unverified(self, request, queryset):
        n = queryset.update(is_verified=False)
        self.message_user(request, f"Marked {n} user(s) as unverified.", level=messages.WARNING)


@admin.register(UserRole, site=admin_site)
class UserRoleAdmin(ModelAdmin):
    list_display = ("user_email", "role_badge", "granted_at")
    list_select_related = ("user",)
    list_filter = ("role", "granted_at")
    search_fields = ("user__email", "user__display_name")
    autocomplete_fields = ("user",)
    list_per_page = 50
    ordering = ("-granted_at",)
    date_hierarchy = "granted_at"
    readonly_fields = ("granted_at",)

    def get_readonly_fields(self, request, obj=None):
        ro = list(super().get_readonly_fields(request, obj))
        # Once a role is granted, the (user, role) tuple is the natural key.
        if obj is not None:
            for name in ("user", "role"):
                if name not in ro:
                    ro.append(name)
        return ro

    @admin.display(description="User", ordering="user__email")
    def user_email(self, obj):
        return obj.user.email

    @admin.display(description="Role", ordering="role")
    def role_badge(self, obj):
        variant = {
            "admin": "primary",
            "moderator": "info",
            "employer": "warning",
            "landlord": "warning",
            "seeker": "neutral",
        }.get(obj.role, "neutral")
        return _badge(obj.get_role_display(), variant)


@admin.register(EmployerProfile, site=admin_site)
class EmployerProfileAdmin(ModelAdmin):
    list_display = ("user_col", "company_name", "website_link")
    list_select_related = ("user",)
    search_fields = ("user__email", "company_name", "website")
    autocomplete_fields = ("user",)

    @admin.display(description="User", ordering="user__email")
    def user_col(self, obj):
        return obj.user.email

    @admin.display(description="Website")
    def website_link(self, obj):
        if not obj.website:
            return "—"
        return format_html('<a href="{0}" target="_blank" rel="noopener noreferrer">{0}</a>', obj.website)


@admin.register(SeekerProfile, site=admin_site)
class SeekerProfileAdmin(ModelAdmin):
    list_display = ("user_col", "bio_summary", "has_resume")
    list_select_related = ("user",)
    search_fields = ("user__email", "bio")
    autocomplete_fields = ("user",)

    @admin.display(description="User", ordering="user__email")
    def user_col(self, obj):
        return obj.user.email

    @admin.display(description="Bio")
    def bio_summary(self, obj):
        return _truncate(obj.bio, 60)

    @admin.display(description="Resume", boolean=True)
    def has_resume(self, obj):
        return bool(obj.resume)


@admin.register(Message, site=admin_site)
class MessageAdmin(ModelAdmin):
    list_display = ("sender", "receiver", "content_summary", "created_at")
    list_select_related = ("sender", "receiver")
    search_fields = ("sender__email", "receiver__email", "content")
    list_filter = ("created_at",)
    autocomplete_fields = ("sender", "receiver")
    date_hierarchy = "created_at"
    ordering = ("-created_at",)

    @admin.display(description="Content")
    def content_summary(self, obj):
        return _truncate(obj.content, 60)


@admin.register(RoomMessage, site=admin_site)
class RoomMessageAdmin(ModelAdmin):
    list_display = ("room_name", "sender_name", "message_summary", "state_col", "timestamp")
    list_select_related = ("sender",)
    search_fields = ("room_name", "message", "sender_name", "sender__email")
    list_filter = ("timestamp", "is_edited", "is_deleted")
    autocomplete_fields = ("sender",)
    date_hierarchy = "timestamp"
    ordering = ("-timestamp",)

    @admin.display(description="Message")
    def message_summary(self, obj):
        return _truncate(obj.message, 60)

    @admin.display(description="State")
    def state_col(self, obj):
        if obj.is_deleted:
            return _badge("Deleted", "danger")
        if obj.is_edited:
            return _badge("Edited", "info")
        return _badge("Sent", "success")


@admin.register(Notification, site=admin_site)
class NotificationAdmin(ModelAdmin):
    list_display = ("user", "message_summary", "read_col", "created_at")
    list_select_related = ("user",)
    list_filter = ("is_read", "created_at")
    search_fields = ("user__email", "message")
    autocomplete_fields = ("user",)
    actions = ("mark_read", "mark_unread")
    date_hierarchy = "created_at"
    ordering = ("-created_at",)

    @admin.display(description="Message")
    def message_summary(self, obj):
        return _truncate(obj.message, 80)

    @admin.display(description="Read")
    def read_col(self, obj):
        return _badge("Read", "success") if obj.is_read else _badge("Unread", "warning")

    @admin.action(description="Mark selected as read")
    def mark_read(self, request, queryset):
        n = queryset.update(is_read=True)
        self.message_user(request, f"Marked {n} notification(s) as read.", level=messages.SUCCESS)

    @admin.action(description="Mark selected as unread")
    def mark_unread(self, request, queryset):
        n = queryset.update(is_read=False)
        self.message_user(request, f"Marked {n} notification(s) as unread.", level=messages.INFO)


class FeedPostImageInline(TabularInline):
    model = FeedPostImage
    extra = 0


@admin.register(FeedPost, site=admin_site)
class FeedPostAdmin(ModelAdmin):
    list_display = (
        "author_col",
        "content_summary",
        "visibility_col",
        "engagement_col",
        "created_at",
    )
    list_filter = ("is_anonymous", "is_hidden", "created_at")
    list_select_related = ("author",)
    show_full_result_count = False
    search_fields = ("author__email", "content")
    autocomplete_fields = ("author",)
    inlines = [FeedPostImageInline]
    actions = ("hide_posts", "unhide_posts")
    date_hierarchy = "created_at"
    ordering = ("-created_at",)
    readonly_fields = ("created_at", "updated_at")

    fieldsets = (
        ("Post", {"fields": ("author", "content", "is_anonymous")}),
        ("Moderation", {"fields": ("is_hidden",)}),
        ("Timestamps", {"fields": ("created_at", "updated_at")}),
    )

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .annotate(_likes=Count("likes", distinct=True), _comments=Count("comments", distinct=True))
        )

    @admin.display(description="Author", ordering="author__email")
    def author_col(self, obj):
        if obj.is_anonymous:
            return _badge("Anonymous", "neutral")
        return obj.author.email

    @admin.display(description="Content")
    def content_summary(self, obj):
        return _truncate(obj.content, 80)

    @admin.display(description="Visibility")
    def visibility_col(self, obj):
        return _badge("Hidden", "danger") if obj.is_hidden else _badge("Visible", "success")

    @admin.display(description="Engagement")
    def engagement_col(self, obj):
        likes = getattr(obj, "_likes", 0)
        comments = getattr(obj, "_comments", 0)
        return format_html(
            '<span style="font-variant-numeric:tabular-nums">'
            '<span title="likes">♥ {}</span> &nbsp;'
            '<span title="comments">💬 {}</span></span>',
            likes, comments,
        )

    @admin.action(description="Hide selected posts")
    def hide_posts(self, request, queryset):
        n = queryset.update(is_hidden=True)
        self.message_user(request, f"Hid {n} post(s) from the feed.", level=messages.WARNING)

    @admin.action(description="Restore (unhide) selected posts")
    def unhide_posts(self, request, queryset):
        n = queryset.update(is_hidden=False)
        self.message_user(request, f"Restored {n} post(s) to the feed.", level=messages.SUCCESS)


@admin.register(FeedPostImage, site=admin_site)
class FeedPostImageAdmin(ModelAdmin):
    list_display = ("thumb_col", "post", "created_at")
    autocomplete_fields = ("post",)

    @admin.display(description="Image")
    def thumb_col(self, obj):
        return _thumb(obj.image)


@admin.register(FeedPostReport, site=admin_site)
class FeedPostReportAdmin(ModelAdmin):
    list_display = (
        "reporter_col",
        "post_excerpt",
        "reason_summary",
        "status_col",
        "created_at",
    )
    list_filter = ("is_resolved", "created_at")
    list_select_related = ("reporter", "post")
    search_fields = ("reporter__email", "reason", "post__content")
    autocomplete_fields = ("post", "reporter")
    actions = ("resolve_reports", "reopen_reports", "hide_reported_posts")
    date_hierarchy = "created_at"
    ordering = ("-created_at",)
    readonly_fields = ("created_at",)

    fieldsets = (
        ("Report", {"fields": ("post", "reporter", "reason")}),
        ("Resolution", {"fields": ("is_resolved",)}),
        ("Timestamps", {"fields": ("created_at",)}),
    )

    @admin.display(description="Reporter", ordering="reporter__email")
    def reporter_col(self, obj):
        return obj.reporter.email

    @admin.display(description="Post")
    def post_excerpt(self, obj):
        return _truncate(getattr(obj.post, "content", ""), 50)

    @admin.display(description="Reason")
    def reason_summary(self, obj):
        return _truncate(obj.reason, 60)

    @admin.display(description="Status")
    def status_col(self, obj):
        return _badge("Resolved", "success") if obj.is_resolved else _badge("Open", "warning")

    @admin.action(description="Mark reports as resolved")
    def resolve_reports(self, request, queryset):
        n = queryset.update(is_resolved=True)
        self.message_user(request, f"Resolved {n} report(s).", level=messages.SUCCESS)

    @admin.action(description="Reopen reports")
    def reopen_reports(self, request, queryset):
        n = queryset.update(is_resolved=False)
        self.message_user(request, f"Reopened {n} report(s).", level=messages.INFO)

    @admin.action(description="Hide the reported posts and resolve")
    def hide_reported_posts(self, request, queryset):
        post_ids = list(queryset.values_list("post_id", flat=True))
        FeedPost.objects.filter(pk__in=post_ids).update(is_hidden=True)
        n = queryset.update(is_resolved=True)
        self.message_user(
            request,
            f"Hid {len(set(post_ids))} post(s) and resolved {n} report(s).",
            level=messages.WARNING,
        )


@admin.register(FeedLike, site=admin_site)
class FeedLikeAdmin(ModelAdmin):
    list_display = ("user", "post", "reaction_type", "created_at")
    list_select_related = ("user", "post")
    list_filter = ("reaction_type", "created_at")
    autocomplete_fields = ("user", "post")
    ordering = ("-created_at",)


@admin.register(FeedComment, site=admin_site)
class FeedCommentAdmin(ModelAdmin):
    list_display = ("author", "post", "content_summary", "created_at")
    list_select_related = ("author", "post")
    list_filter = ("created_at",)
    search_fields = ("author__email", "content", "post__content")
    autocomplete_fields = ("author", "post")
    date_hierarchy = "created_at"
    ordering = ("-created_at",)

    @admin.display(description="Content")
    def content_summary(self, obj):
        return _truncate(obj.content, 80)
