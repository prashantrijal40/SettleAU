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


# ────────────────────────────────────────────────────────────────────────
# Marketplace expansion: Items / Vehicles / Services / Events
# All inherit BaseListing → reuse slug, geocode, owner, cover_image, location.
# Images via GenericRelation('ListingImage') so the existing gallery model works.
# Saving via SavedListing GenericForeignKey works out-of-the-box.
# ────────────────────────────────────────────────────────────────────────

class ItemListing(BaseListing):
    """Goods for sale — furniture, electronics, household items, books, etc."""
    CONDITION_CHOICES = [
        ('NW', 'New'),
        ('LN', 'Like new'),
        ('US', 'Used — good'),
        ('FR', 'For repair / parts'),
    ]
    SUBCATEGORY_CHOICES = [
        ('FN', 'Furniture'),
        ('EL', 'Electronics'),
        ('KT', 'Kitchen & appliances'),
        ('CL', 'Clothing'),
        ('BK', 'Books & media'),
        ('SP', 'Sports & outdoors'),
        ('BB', 'Baby & kids'),
        ('GD', 'Garden & DIY'),
        ('OT', 'Other'),
    ]
    price = models.DecimalField(max_digits=10, decimal_places=2)
    condition = models.CharField(max_length=2, choices=CONDITION_CHOICES, default='US', db_index=True)
    subcategory = models.CharField(max_length=2, choices=SUBCATEGORY_CHOICES, default='OT', db_index=True)
    is_negotiable = models.BooleanField(default=False)
    is_free = models.BooleanField(default=False, db_index=True)
    images = GenericRelation('ListingImage', object_id_field='object_id', content_type_field='content_type')

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['subcategory', '-created_at']),
            models.Index(fields=['is_active', '-created_at']),
        ]


class VehicleListing(BaseListing):
    """Cars, motorcycles, scooters, bicycles for sale."""
    SUBCATEGORY_CHOICES = [
        ('CR', 'Car'),
        ('MC', 'Motorcycle'),
        ('SC', 'Scooter'),
        ('BC', 'Bicycle'),
        ('OT', 'Other'),
    ]
    TRANSMISSION_CHOICES = [
        ('MN', 'Manual'),
        ('AT', 'Automatic'),
        ('NA', 'N/A'),
    ]
    FUEL_CHOICES = [
        ('PT', 'Petrol'),
        ('DS', 'Diesel'),
        ('EV', 'Electric'),
        ('HB', 'Hybrid'),
        ('NA', 'N/A'),
    ]
    CONDITION_CHOICES = [
        ('NW', 'New'),
        ('UE', 'Used — excellent'),
        ('UG', 'Used — good'),
        ('UF', 'Used — fair'),
        ('FR', 'For repair / parts'),
    ]
    price = models.DecimalField(max_digits=12, decimal_places=2)
    subcategory = models.CharField(max_length=2, choices=SUBCATEGORY_CHOICES, default='CR', db_index=True)
    make = models.CharField(max_length=64, blank=True, default='')
    model = models.CharField(max_length=64, blank=True, default='')
    year = models.PositiveIntegerField(blank=True, null=True)
    kms = models.PositiveIntegerField(blank=True, null=True, help_text='Odometer reading in km')
    transmission = models.CharField(max_length=2, choices=TRANSMISSION_CHOICES, default='NA')
    fuel = models.CharField(max_length=2, choices=FUEL_CHOICES, default='NA')
    rego_expiry = models.DateField(blank=True, null=True)
    condition = models.CharField(max_length=2, choices=CONDITION_CHOICES, default='UG', db_index=True)
    is_negotiable = models.BooleanField(default=False)
    images = GenericRelation('ListingImage', object_id_field='object_id', content_type_field='content_type')

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['subcategory', '-created_at']),
            models.Index(fields=['is_active', '-created_at']),
        ]


class ServiceListing(BaseListing):
    """Services offered by community members — tutoring, photography, beauty, handyman, etc."""
    SUBCATEGORY_CHOICES = [
        ('TU', 'Tutoring & education'),
        ('PH', 'Photography & video'),
        ('BT', 'Beauty & wellness'),
        ('HM', 'Handyman & repairs'),
        ('CL', 'Cleaning'),
        ('MV', 'Moving & delivery'),
        ('LE', 'Legal & migration'),
        ('FN', 'Finance & accounting'),
        ('CC', 'Childcare & pets'),
        ('IT', 'IT & tech'),
        ('OT', 'Other'),
    ]
    RATE_TYPE_CHOICES = [
        ('HR', 'Per hour'),
        ('FX', 'Fixed price'),
        ('QT', 'Get a quote'),
    ]
    subcategory = models.CharField(max_length=2, choices=SUBCATEGORY_CHOICES, default='OT', db_index=True)
    rate_type = models.CharField(max_length=2, choices=RATE_TYPE_CHOICES, default='HR', db_index=True)
    price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True,
                                help_text='Leave blank for quote-based pricing')
    availability = models.CharField(max_length=255, blank=True, default='',
                                    help_text='e.g. "Weekday evenings", "Weekends only"')
    service_area = models.CharField(max_length=255, blank=True, default='',
                                    help_text='e.g. "Sydney CBD + 10km", "Online"')
    images = GenericRelation('ListingImage', object_id_field='object_id', content_type_field='content_type')

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['subcategory', '-created_at']),
            models.Index(fields=['is_active', '-created_at']),
        ]


class EventListing(BaseListing):
    """Community events — meetups, language exchange, cultural gatherings, etc."""
    SUBCATEGORY_CHOICES = [
        ('MU', 'Meetup'),
        ('LG', 'Language exchange'),
        ('SP', 'Sports & fitness'),
        ('CU', 'Cultural & arts'),
        ('PR', 'Professional & networking'),
        ('VL', 'Volunteer'),
        ('OT', 'Other'),
    ]
    subcategory = models.CharField(max_length=2, choices=SUBCATEGORY_CHOICES, default='MU', db_index=True)
    starts_at = models.DateTimeField(db_index=True)
    ends_at = models.DateTimeField(blank=True, null=True)
    capacity = models.PositiveIntegerField(blank=True, null=True,
                                            help_text='Leave blank for unlimited')
    is_free = models.BooleanField(default=True, db_index=True)
    price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True,
                                help_text='Required if not free')
    rsvp_url = models.URLField(blank=True, default='', help_text='Optional external RSVP / ticket link')
    images = GenericRelation('ListingImage', object_id_field='object_id', content_type_field='content_type')

    class Meta:
        ordering = ['starts_at']
        indexes = [
            models.Index(fields=['subcategory', 'starts_at']),
            models.Index(fields=['is_active', 'starts_at']),
        ]


class MarketplaceInquiry(models.Model):
    """One-shot inquiry message a buyer sends to a listing owner. Generic across all categories."""
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveIntegerField()
    content_object = GenericForeignKey('content_type', 'object_id')
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, blank=True, null=True,
                                related_name='marketplace_inquiries_sent')
    sender_name = models.CharField(max_length=120, blank=True, default='',
                                    help_text='Used when the sender is not authenticated')
    contact_email = models.EmailField()
    contact_phone = models.CharField(max_length=32, blank=True, default='')
    message = models.TextField(max_length=2000)
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['content_type', 'object_id', '-created_at']),
        ]

    def __str__(self):
        target = self.content_object
        return f"Inquiry from {self.contact_email} → {target}"
