from django.contrib import admin
from django.contrib.contenttypes.admin import GenericTabularInline
from .models import JobListing, RoomListing, ListingImage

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
