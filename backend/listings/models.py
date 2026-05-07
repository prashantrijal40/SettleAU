from django.db import models
from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey, GenericRelation
from django.contrib.contenttypes.models import ContentType

from django.utils.text import slugify
import uuid

class BaseListing(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='%(class)ss')
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=300, unique=True, blank=True, null=True)
    description = models.TextField()
    location = models.CharField(max_length=255, db_index=True)
    cover_image = models.ImageField(upload_to='listing_images/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title)
            # Add a short unique suffix to avoid collisions
            self.slug = f"{base_slug}-{str(uuid.uuid4())[:8]}"
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title

class JobListing(BaseListing):
    EMPLOYMENT_TYPES = [
        ('FT', 'Full-time'),
        ('PT', 'Part-time'),
        ('CT', 'Contract'),
        ('CS', 'Casual'),
    ]
    salary_range = models.CharField(max_length=100)
    job_type = models.CharField(max_length=2, choices=EMPLOYMENT_TYPES, default='FT', db_index=True)
    requirements = models.TextField()
    images = GenericRelation('ListingImage', object_id_field='object_id', content_type_field='content_type')

class RoomListing(BaseListing):
    ROOM_TYPES = [
        ('ST', 'Studio'),
        ('SH', 'Shared'),
        ('PR', 'Private Room'),
    ]
    price_per_week = models.DecimalField(max_digits=8, decimal_places=2)
    room_type = models.CharField(max_length=2, choices=ROOM_TYPES, default='PR', db_index=True)
    amenities = models.TextField(help_text="Comma separated amenities like WiFi, Parking")
    images = GenericRelation('ListingImage', object_id_field='object_id', content_type_field='content_type')

class ListingImage(models.Model):
    image = models.ImageField(upload_to='listing_gallery/')
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveIntegerField()
    content_object = GenericForeignKey('content_type', 'object_id')
    created_at = models.DateTimeField(auto_now_add=True)

class JobApplication(models.Model):
    job = models.ForeignKey(JobListing, on_delete=models.CASCADE, related_name='applications')
    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='job_applications')
    applied_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20, default='Pending')

    class Meta:
        unique_together = ('job', 'applicant')

class RoomApplication(models.Model):
    room = models.ForeignKey(RoomListing, on_delete=models.CASCADE, related_name='applications')
    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='room_applications')
    applied_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20, default='Pending')

    class Meta:
        unique_together = ('room', 'applicant')

class SavedListing(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='saved_listings')
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveIntegerField()
    content_object = GenericForeignKey('content_type', 'object_id')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'content_type', 'object_id')


