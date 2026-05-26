from django.contrib import admin
from unfold.admin import ModelAdmin, TabularInline
from core.admin_site import admin_site
from .models import (
    CustomUser, UserRole, EmployerProfile, SeekerProfile, Message, 
    RoomMessage, Notification, FeedPost, FeedPostImage, FeedPostReport, 
    FeedLike, FeedComment
)

@admin.register(CustomUser, site=admin_site)
class CustomUserAdmin(ModelAdmin):
    list_display = ('email', 'display_name', 'is_staff', 'is_superuser', 'is_active', 'date_joined')
    search_fields = ('email', 'display_name', 'location')
    list_filter = ('is_staff', 'is_superuser', 'is_active', 'is_verified')
    readonly_fields = ('date_joined', 'last_login')

@admin.register(UserRole, site=admin_site)
class UserRoleAdmin(ModelAdmin):
    list_display = ('user', 'role', 'granted_at')
    list_filter = ('role', 'granted_at')
    search_fields = ('user__email', 'user__display_name')
    raw_id_fields = ('user',)

@admin.register(EmployerProfile, site=admin_site)
class EmployerProfileAdmin(ModelAdmin):
    list_display = ('user', 'company_name', 'website')
    search_fields = ('user__email', 'company_name', 'website')
    raw_id_fields = ('user',)

@admin.register(SeekerProfile, site=admin_site)
class SeekerProfileAdmin(ModelAdmin):
    list_display = ('user', 'bio_summary')
    search_fields = ('user__email', 'bio')
    raw_id_fields = ('user',)

    def bio_summary(self, obj):
        return obj.bio[:50] + "..." if obj.bio and len(obj.bio) > 50 else obj.bio
    bio_summary.short_description = 'Bio'

@admin.register(Message, site=admin_site)
class MessageAdmin(ModelAdmin):
    list_display = ('sender', 'receiver', 'content_summary', 'created_at')
    search_fields = ('sender__email', 'receiver__email', 'content')
    list_filter = ('created_at',)
    raw_id_fields = ('sender', 'receiver')

    def content_summary(self, obj):
        return obj.content[:50] + "..." if obj.content and len(obj.content) > 50 else obj.content
    content_summary.short_description = 'Content'

@admin.register(RoomMessage, site=admin_site)
class RoomMessageAdmin(ModelAdmin):
    list_display = ('room_name', 'sender_name', 'message_summary', 'timestamp')
    search_fields = ('room_name', 'message', 'sender_name', 'sender__email')
    list_filter = ('timestamp', 'is_edited', 'is_deleted')
    raw_id_fields = ('sender',)

    def message_summary(self, obj):
        return obj.message[:50] + "..." if obj.message and len(obj.message) > 50 else obj.message
    message_summary.short_description = 'Message'

@admin.register(Notification, site=admin_site)
class NotificationAdmin(ModelAdmin):
    list_display = ('user', 'message', 'is_read', 'created_at')
    list_filter = ('is_read', 'created_at')
    search_fields = ('user__email', 'message')
    raw_id_fields = ('user',)

class FeedPostImageInline(TabularInline):
    model = FeedPostImage
    extra = 1

@admin.register(FeedPost, site=admin_site)
class FeedPostAdmin(ModelAdmin):
    list_display = ('author', 'content_summary', 'is_anonymous', 'is_hidden', 'created_at')
    list_filter = ('is_anonymous', 'is_hidden', 'created_at')
    search_fields = ('author__email', 'content')
    raw_id_fields = ('author',)
    inlines = [FeedPostImageInline]

    def content_summary(self, obj):
        return obj.content[:50] + "..." if obj.content and len(obj.content) > 50 else obj.content
    content_summary.short_description = 'Content'

@admin.register(FeedPostImage, site=admin_site)
class FeedPostImageAdmin(ModelAdmin):
    list_display = ('post', 'image', 'created_at')
    raw_id_fields = ('post',)

@admin.register(FeedPostReport, site=admin_site)
class FeedPostReportAdmin(ModelAdmin):
    list_display = ('post', 'reporter', 'reason_summary', 'is_resolved', 'created_at')
    list_filter = ('is_resolved', 'created_at')
    search_fields = ('reporter__email', 'reason', 'post__content')
    raw_id_fields = ('post', 'reporter')

    def reason_summary(self, obj):
        return obj.reason[:50] + "..." if obj.reason and len(obj.reason) > 50 else obj.reason
    reason_summary.short_description = 'Reason'

@admin.register(FeedLike, site=admin_site)
class FeedLikeAdmin(ModelAdmin):
    list_display = ('user', 'post', 'created_at')
    raw_id_fields = ('user', 'post')

@admin.register(FeedComment, site=admin_site)
class FeedCommentAdmin(ModelAdmin):
    list_display = ('author', 'post', 'content_summary', 'created_at')
    list_filter = ('created_at',)
    search_fields = ('author__email', 'content', 'post__content')
    raw_id_fields = ('author', 'post')

    def content_summary(self, obj):
        return obj.content[:50] + "..." if obj.content and len(obj.content) > 50 else obj.content
    content_summary.short_description = 'Content'

