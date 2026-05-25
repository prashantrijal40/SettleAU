from rest_framework import serializers
from django.contrib.contenttypes.models import ContentType
from .models import JobListing, RoomListing, ListingImage, JobApplication, RoomApplication, SavedListing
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
