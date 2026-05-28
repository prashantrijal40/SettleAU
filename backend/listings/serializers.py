from rest_framework import serializers
from django.contrib.contenttypes.models import ContentType
from .models import (
    JobListing, RoomListing, ListingImage, JobApplication, RoomApplication, SavedListing,
    ItemListing, VehicleListing, ServiceListing, EventListing, MarketplaceInquiry,
)
from users.models import EmployerProfile, SeekerProfile
from core.validators import validate_australian_phone, sanitize_html, sanitize_rich_html
from django.core.exceptions import ValidationError as DjangoValidationError


class ListingImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ListingImage
        fields = ['id', 'image']


class JobApplicationSerializer(serializers.ModelSerializer):
    job_title = serializers.ReadOnlyField(source='job.title')
    job_location = serializers.ReadOnlyField(source='job.location')
    job_salary = serializers.ReadOnlyField(source='job.salary_range')
    job_type = serializers.ReadOnlyField(source='job.job_type')
    job_slug = serializers.ReadOnlyField(source='job.slug')

    class Meta:
        model = JobApplication
        fields = ['id', 'job', 'job_slug', 'job_title', 'job_location', 'job_salary',
                  'job_type', 'applied_at', 'status', 'cover_letter', 'resume',
                  'phone', 'contact_email', 'years_experience', 'available_start']

    def validate_phone(self, value):
        if not value:
            return value
        try:
            validate_australian_phone(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(e.message)
        return value

    def validate_cover_letter(self, value):
        if value and len(value) > 3000:
            raise serializers.ValidationError('Cover letter cannot exceed 3000 characters.')
        return sanitize_html(value) if value else value

    def validate_available_start(self, value):
        if value:
            from django.utils import timezone
            if value < timezone.now().date():
                raise serializers.ValidationError('Available start date cannot be in the past.')
        return value


class RoomApplicationSerializer(serializers.ModelSerializer):
    room_title = serializers.ReadOnlyField(source='room.title')
    room_location = serializers.ReadOnlyField(source='room.location')
    room_price = serializers.ReadOnlyField(source='room.price_per_week')
    room_type = serializers.ReadOnlyField(source='room.room_type')
    room_slug = serializers.ReadOnlyField(source='room.slug')

    class Meta:
        model = RoomApplication
        fields = ['id', 'room', 'room_slug', 'room_title', 'room_location', 'room_price',
                  'room_type', 'applied_at', 'status', 'message', 'phone',
                  'contact_email', 'occupation', 'monthly_income', 'move_in_date']

    def validate_phone(self, value):
        if not value:
            return value
        try:
            validate_australian_phone(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(e.message)
        return value

    def validate_message(self, value):
        if value and len(value) > 3000:
            raise serializers.ValidationError('Message cannot exceed 3000 characters.')
        return sanitize_html(value) if value else value

    def validate_move_in_date(self, value):
        if value:
            from django.utils import timezone
            if value < timezone.now().date():
                raise serializers.ValidationError('Move-in date cannot be in the past.')
        return value


class SavedListingSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedListing
        fields = '__all__'


from users.serializers import PublicUserSerializer


class JobSerializer(serializers.ModelSerializer):
    owner_details = PublicUserSerializer(source='owner', read_only=True)
    gallery = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    distance = serializers.FloatField(read_only=True, required=False, allow_null=True)

    def to_internal_value(self, data):
        if 'cover_image' in data and data['cover_image'] in ['null', '', 'None']:
            if hasattr(data, 'copy'):
                data = data.copy()
            data['cover_image'] = None
        return super().to_internal_value(data)

    def get_is_saved(self, obj):
        saved_ids = self.context.get('saved_ids')
        if saved_ids is not None:
            return obj.id in saved_ids
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            ct = ContentType.objects.get_for_model(JobListing)
            return SavedListing.objects.filter(user=request.user, content_type=ct, object_id=obj.id).exists()
        return False

    def get_gallery(self, obj):
        if hasattr(obj, 'prefetched_images'):
            images = obj.prefetched_images
        else:
            ct = ContentType.objects.get_for_model(JobListing)
            images = ListingImage.objects.filter(content_type=ct, object_id=obj.id)
        request = self.context.get('request')
        return [request.build_absolute_uri(img.image.url) if request else img.image.url for img in images]

    def validate_description(self, value):
        return sanitize_rich_html(value) if value else value

    def validate_requirements(self, value):
        if value and len(value) > 5000:
            raise serializers.ValidationError('Requirements cannot exceed 5000 characters.')
        return sanitize_html(value) if value else value

    class Meta:
        model = JobListing
        fields = '__all__'
        read_only_fields = ['owner', 'latitude', 'longitude']

    def create(self, validated_data):
        user = self.context['request'].user
        EmployerProfile.objects.get_or_create(user=user)
        validated_data['owner'] = user
        return super().create(validated_data)


class RoomSerializer(serializers.ModelSerializer):
    owner_details = PublicUserSerializer(source='owner', read_only=True)
    gallery = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    distance = serializers.FloatField(read_only=True, required=False, allow_null=True)

    def to_internal_value(self, data):
        if 'cover_image' in data and data['cover_image'] in ['null', '', 'None']:
            if hasattr(data, 'copy'):
                data = data.copy()
            data['cover_image'] = None
        return super().to_internal_value(data)

    def get_is_saved(self, obj):
        saved_ids = self.context.get('saved_ids')
        if saved_ids is not None:
            return obj.id in saved_ids
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            ct = ContentType.objects.get_for_model(RoomListing)
            return SavedListing.objects.filter(user=request.user, content_type=ct, object_id=obj.id).exists()
        return False

    def get_gallery(self, obj):
        if hasattr(obj, 'prefetched_images'):
            images = obj.prefetched_images
        else:
            ct = ContentType.objects.get_for_model(RoomListing)
            images = ListingImage.objects.filter(content_type=ct, object_id=obj.id)
        request = self.context.get('request')
        return [request.build_absolute_uri(img.image.url) if request else img.image.url for img in images]

    def validate_description(self, value):
        return sanitize_rich_html(value) if value else value

    class Meta:
        model = RoomListing
        fields = '__all__'
        read_only_fields = ['owner', 'latitude', 'longitude']

    def create(self, validated_data):
        user = self.context['request'].user
        SeekerProfile.objects.get_or_create(user=user)
        validated_data['owner'] = user
        return super().create(validated_data)


# ────────────────────────────────────────────────────────────────────────
# Marketplace category serializers (items / vehicles / services / events)
# ────────────────────────────────────────────────────────────────────────


class _MarketplaceListingMixin:
    """Shared serializer logic for the new marketplace categories.

    Each subclass must set `Meta.model` and may inherit:
      - `gallery` (via ListingImage GenericForeignKey)
      - `is_saved` (via SavedListing GenericForeignKey)
      - cover_image '' / 'null' / 'None' coercion to None
      - description sanitization
    """

    def to_internal_value(self, data):
        if 'cover_image' in data and data['cover_image'] in ['null', '', 'None']:
            if hasattr(data, 'copy'):
                data = data.copy()
            data['cover_image'] = None
        return super().to_internal_value(data)

    def get_is_saved(self, obj):
        saved_ids = self.context.get('saved_ids')
        if saved_ids is not None:
            return obj.id in saved_ids
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            ct = ContentType.objects.get_for_model(obj.__class__)
            return SavedListing.objects.filter(user=request.user, content_type=ct, object_id=obj.id).exists()
        return False

    def get_gallery(self, obj):
        if hasattr(obj, 'prefetched_images'):
            images = obj.prefetched_images
        else:
            ct = ContentType.objects.get_for_model(obj.__class__)
            images = ListingImage.objects.filter(content_type=ct, object_id=obj.id)
        request = self.context.get('request')
        return [request.build_absolute_uri(img.image.url) if request else img.image.url for img in images]

    def validate_description(self, value):
        return sanitize_rich_html(value) if value else value


class ItemSerializer(_MarketplaceListingMixin, serializers.ModelSerializer):
    owner_details = PublicUserSerializer(source='owner', read_only=True)
    gallery = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    distance = serializers.FloatField(read_only=True, required=False, allow_null=True)
    subcategory_display = serializers.CharField(source='get_subcategory_display', read_only=True)
    condition_display = serializers.CharField(source='get_condition_display', read_only=True)

    class Meta:
        model = ItemListing
        fields = '__all__'
        read_only_fields = ['owner', 'latitude', 'longitude']

    def create(self, validated_data):
        validated_data['owner'] = self.context['request'].user
        return super().create(validated_data)


class VehicleSerializer(_MarketplaceListingMixin, serializers.ModelSerializer):
    owner_details = PublicUserSerializer(source='owner', read_only=True)
    gallery = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    distance = serializers.FloatField(read_only=True, required=False, allow_null=True)
    subcategory_display = serializers.CharField(source='get_subcategory_display', read_only=True)
    transmission_display = serializers.CharField(source='get_transmission_display', read_only=True)
    fuel_display = serializers.CharField(source='get_fuel_display', read_only=True)
    condition_display = serializers.CharField(source='get_condition_display', read_only=True)

    class Meta:
        model = VehicleListing
        fields = '__all__'
        read_only_fields = ['owner', 'latitude', 'longitude']

    def create(self, validated_data):
        validated_data['owner'] = self.context['request'].user
        return super().create(validated_data)


class ServiceSerializer(_MarketplaceListingMixin, serializers.ModelSerializer):
    owner_details = PublicUserSerializer(source='owner', read_only=True)
    gallery = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    distance = serializers.FloatField(read_only=True, required=False, allow_null=True)
    subcategory_display = serializers.CharField(source='get_subcategory_display', read_only=True)
    rate_type_display = serializers.CharField(source='get_rate_type_display', read_only=True)

    class Meta:
        model = ServiceListing
        fields = '__all__'
        read_only_fields = ['owner', 'latitude', 'longitude']

    def create(self, validated_data):
        validated_data['owner'] = self.context['request'].user
        return super().create(validated_data)


class EventSerializer(_MarketplaceListingMixin, serializers.ModelSerializer):
    owner_details = PublicUserSerializer(source='owner', read_only=True)
    gallery = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    distance = serializers.FloatField(read_only=True, required=False, allow_null=True)
    subcategory_display = serializers.CharField(source='get_subcategory_display', read_only=True)

    class Meta:
        model = EventListing
        fields = '__all__'
        read_only_fields = ['owner', 'latitude', 'longitude']

    def validate_starts_at(self, value):
        from django.utils import timezone
        from datetime import timedelta
        if value and value < timezone.now() - timedelta(hours=1):
            raise serializers.ValidationError('Event start time cannot be in the past.')
        return value

    def validate(self, attrs):
        starts = attrs.get('starts_at')
        ends = attrs.get('ends_at')
        if starts and ends and ends < starts:
            raise serializers.ValidationError({'ends_at': 'End time must be after start time.'})
        if not attrs.get('is_free') and attrs.get('price') in (None, ''):
            raise serializers.ValidationError({'price': 'Price is required when the event is not free.'})
        return super().validate(attrs)

    def create(self, validated_data):
        validated_data['owner'] = self.context['request'].user
        return super().create(validated_data)


class MarketplaceInquirySerializer(serializers.ModelSerializer):
    """One-shot inquiry sent to a listing owner."""
    sender_email = serializers.ReadOnlyField(source='sender.email')
    sender_display_name = serializers.ReadOnlyField(source='sender.display_name')
    listing_type = serializers.SerializerMethodField()
    listing_title = serializers.SerializerMethodField()

    class Meta:
        model = MarketplaceInquiry
        fields = [
            'id', 'content_type', 'object_id', 'sender', 'sender_email', 'sender_display_name',
            'sender_name', 'contact_email', 'contact_phone', 'message', 'is_read', 'created_at',
            'listing_type', 'listing_title',
        ]
        read_only_fields = ['id', 'sender', 'sender_email', 'sender_display_name', 'is_read', 'created_at']

    def get_listing_type(self, obj):
        ct = obj.content_type
        return ct.model if ct else None

    def get_listing_title(self, obj):
        target = obj.content_object
        return getattr(target, 'title', None)

    def validate_phone(self, value):
        if not value:
            return value
        try:
            validate_australian_phone(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(e.message)
        return value

    def validate_message(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError('Message is required.')
        if len(value) > 2000:
            raise serializers.ValidationError('Message cannot exceed 2000 characters.')
        return sanitize_html(value)
