from django.contrib import admin
from django.contrib.contenttypes.admin import GenericTabularInline
from .models import JobListing, RoomListing, ListingImage, JobApplication, RoomApplication, SavedListing

class ListingImageInline(GenericTabularInline):
    model = ListingImage
    extra = 1

@admin.register(JobListing)
class JobListingAdmin(admin.ModelAdmin):
    list_display = ('title', 'owner', 'location', 'salary_range', 'job_type', 'is_active', 'created_at')
    list_filter = ('is_active', 'job_type', 'location')
    search_fields = ('title', 'description', 'location')
    inlines = [ListingImageInline]

@admin.register(RoomListing)
class RoomListingAdmin(admin.ModelAdmin):
    list_display = ('title', 'owner', 'location', 'price_per_week', 'room_type', 'is_active', 'created_at')
    list_filter = ('is_active', 'room_type', 'location')
    search_fields = ('title', 'description', 'location')
    inlines = [ListingImageInline]

@admin.register(JobApplication)
class JobApplicationAdmin(admin.ModelAdmin):
    list_display = ('applicant', 'job', 'status', 'applied_at')
    list_filter = ('status', 'applied_at')
    search_fields = ('applicant__email', 'job__title')

@admin.register(RoomApplication)
class RoomApplicationAdmin(admin.ModelAdmin):
    list_display = ('applicant', 'room', 'status', 'applied_at')
    list_filter = ('status', 'applied_at')
    search_fields = ('applicant__email', 'room__title')

@admin.register(SavedListing)
class SavedListingAdmin(admin.ModelAdmin):
    list_display = ('user', 'content_type', 'object_id', 'created_at')
    list_filter = ('content_type', 'created_at')
    search_fields = ('user__email',)
