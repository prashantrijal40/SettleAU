from django.contrib import admin
from unfold.admin import ModelAdmin, GenericTabularInline
from core.admin_site import admin_site
from .models import JobListing, RoomListing, ListingImage, JobApplication, RoomApplication, SavedListing

class ListingImageInline(GenericTabularInline):
    model = ListingImage
    extra = 1

@admin.register(JobListing, site=admin_site)
class JobListingAdmin(ModelAdmin):
    list_display = ('title', 'owner', 'location', 'salary_range', 'job_type', 'is_active', 'created_at')
    list_filter = ('is_active', 'job_type', 'location')
    search_fields = ('title', 'description', 'location', 'owner__email')
    raw_id_fields = ('owner',)
    inlines = [ListingImageInline]

@admin.register(RoomListing, site=admin_site)
class RoomListingAdmin(ModelAdmin):
    list_display = ('title', 'owner', 'location', 'price_per_week', 'room_type', 'is_active', 'created_at')
    list_filter = ('is_active', 'room_type', 'location')
    search_fields = ('title', 'description', 'location', 'owner__email')
    raw_id_fields = ('owner',)
    inlines = [ListingImageInline]

@admin.register(JobApplication, site=admin_site)
class JobApplicationAdmin(ModelAdmin):
    list_display = ('applicant', 'job', 'status', 'applied_at')
    list_filter = ('status', 'applied_at')
    search_fields = ('applicant__email', 'job__title')
    raw_id_fields = ('applicant', 'job')

@admin.register(RoomApplication, site=admin_site)
class RoomApplicationAdmin(ModelAdmin):
    list_display = ('applicant', 'room', 'status', 'applied_at')
    list_filter = ('status', 'applied_at')
    search_fields = ('applicant__email', 'room__title')
    raw_id_fields = ('applicant', 'room')

@admin.register(SavedListing, site=admin_site)
class SavedListingAdmin(ModelAdmin):
    list_display = ('user', 'content_type', 'object_id', 'created_at')
    list_filter = ('content_type', 'created_at')
    search_fields = ('user__email',)
    raw_id_fields = ('user',)

