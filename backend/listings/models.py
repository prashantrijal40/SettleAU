from django.db import models
from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey, GenericRelation
from django.contrib.contenttypes.models import ContentType
from core.storages import PrivateMediaStorage

from django.utils.text import slugify
import logging
import uuid

logger = logging.getLogger(__name__)


def geocode_location(location: str):
    """Best-effort Australia geocode via Nominatim. Returns (lat, lon) or (None, None)."""
    if not location:
        return None, None
    try:
        import requests
        q = location if 'australia' in location.lower() else f"{location}, Australia"
        res = requests.get(
            'https://nominatim.openstreetmap.org/search',
            params={'format': 'json', 'q': q, 'limit': 1, 'countrycodes': 'au', 'email': 'info@settleau.com'},
            headers={'User-Agent': 'SettleAU/1.0 (info@settleau.com)'},
            timeout=4,
        )
        if res.ok:
            data = res.json()
            if data:
                return float(data[0]['lat']), float(data[0]['lon'])
    except Exception as e:
        logger.warning("geocode_location failed for %r: %s", location, e)
    return None, None


class BaseListing(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='%(class)ss')
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=300, unique=True, blank=True, null=True)
    description = models.TextField(max_length=10000)
    location = models.CharField(max_length=255, db_index=True)
    latitude = models.FloatField(blank=True, null=True)
    longitude = models.FloatField(blank=True, null=True)
    cover_image = models.ImageField(upload_to='listing_images/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        abstract = True

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._initial_location = self.location

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title)
            self.slug = f"{base_slug}-{str(uuid.uuid4())[:8]}"

        location_changed = self.location != getattr(self, '_initial_location', None)
        needs_geocode = self.location and (self.latitude is None or self.longitude is None or location_changed)
        if needs_geocode:
            lat, lon = geocode_location(self.location)
            if lat is not None and lon is not None:
                self.latitude = lat
                self.longitude = lon

        super().save(*args, **kwargs)
        self._initial_location = self.location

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
    requirements = models.TextField(max_length=5000)
    images = GenericRelation('ListingImage', object_id_field='object_id', content_type_field='content_type')

class RoomListing(BaseListing):
    ROOM_TYPES = [
        ('ST', 'Studio'),
        ('SH', 'Shared'),
        ('PR', 'Private Room'),
        ('UN', 'Unit'),
        ('AP', 'Apartment'),
        ('HO', 'House'),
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
    # Application details
    cover_letter = models.TextField(blank=True, default='', max_length=3000)
    resume = models.FileField(
        storage=PrivateMediaStorage(),
        upload_to='resumes/',
        blank=True,
        null=True,
    )
    phone = models.CharField(max_length=32, blank=True, default='')
    contact_email = models.EmailField(blank=True, default='')
    years_experience = models.CharField(max_length=32, blank=True, default='')
    available_start = models.DateField(blank=True, null=True)

    class Meta:
        unique_together = ('job', 'applicant')

class RoomApplication(models.Model):
    room = models.ForeignKey(RoomListing, on_delete=models.CASCADE, related_name='applications')
    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='room_applications')
    applied_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20, default='Pending')
    # Application details
    message = models.TextField(blank=True, default='', max_length=3000, help_text='Why the applicant is a good fit')
    phone = models.CharField(max_length=32, blank=True, default='')
    contact_email = models.EmailField(blank=True, default='')
    occupation = models.CharField(max_length=120, blank=True, default='')
    monthly_income = models.CharField(max_length=64, blank=True, default='')
    move_in_date = models.DateField(blank=True, null=True)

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


