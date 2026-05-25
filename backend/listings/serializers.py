from rest_framework import serializers
from django.contrib.contenttypes.models import ContentType
from .models import JobListing, RoomListing, ListingImage, JobApplication, RoomApplication, SavedListing
from users.models import EmployerProfile, SeekerProfile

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
        fields = ['id', 'job', 'job_slug', 'job_title', 'job_location', 'job_salary', 'job_type', 'applied_at', 'status',
                  'cover_letter', 'resume', 'phone', 'contact_email', 'years_experience', 'available_start']

class RoomApplicationSerializer(serializers.ModelSerializer):
    room_title = serializers.ReadOnlyField(source='room.title')
    room_location = serializers.ReadOnlyField(source='room.location')
    room_price = serializers.ReadOnlyField(source='room.price_per_week')
    room_type = serializers.ReadOnlyField(source='room.room_type')
    
    room_slug = serializers.ReadOnlyField(source='room.slug')
    
    class Meta:
        model = RoomApplication
        fields = ['id', 'room', 'room_slug', 'room_title', 'room_location', 'room_price', 'room_type', 'applied_at', 'status',
                  'message', 'phone', 'contact_email', 'occupation', 'monthly_income', 'move_in_date']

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
        # Convert "null" string or empty string to None to clear the image
        if 'cover_image' in data and data['cover_image'] in ['null', '', 'None']:
            # Create a mutable copy of the data if it's a QueryDict (standard for form-data)
            if hasattr(data, 'copy'):
                data = data.copy()
            data['cover_image'] = None
        return super().to_internal_value(data)


    def get_is_saved(self, obj):
        # Use cached saved_ids if provided in context to avoid N+1 queries
        saved_ids = self.context.get('saved_ids')
        if saved_ids is not None:
            return obj.id in saved_ids
            
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            ct = ContentType.objects.get_for_model(JobListing)
            return SavedListing.objects.filter(user=request.user, content_type=ct, object_id=obj.id).exists()
        return False

    def get_gallery(self, obj):
        # Use prefetched images if available to avoid N+1 queries
        if hasattr(obj, 'prefetched_images'):
            images = obj.prefetched_images
        else:
            ct = ContentType.objects.get_for_model(JobListing)
            images = ListingImage.objects.filter(content_type=ct, object_id=obj.id)
            
        request = self.context.get('request')
        return [request.build_absolute_uri(img.image.url) if request else img.image.url for img in images]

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
        # Convert "null" string or empty string to None to clear the image
        if 'cover_image' in data and data['cover_image'] in ['null', '', 'None']:
            if hasattr(data, 'copy'):
                data = data.copy()
            data['cover_image'] = None
        return super().to_internal_value(data)

    def get_is_saved(self, obj):
        # Use cached saved_ids if provided in context
        saved_ids = self.context.get('saved_ids')
        if saved_ids is not None:
            return obj.id in saved_ids
            
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            ct = ContentType.objects.get_for_model(RoomListing)
            return SavedListing.objects.filter(user=request.user, content_type=ct, object_id=obj.id).exists()
        return False

    def get_gallery(self, obj):
        # Use prefetched images if available
        if hasattr(obj, 'prefetched_images'):
            images = obj.prefetched_images
        else:
            ct = ContentType.objects.get_for_model(RoomListing)
            images = ListingImage.objects.filter(content_type=ct, object_id=obj.id)
            
        request = self.context.get('request')
        return [request.build_absolute_uri(img.image.url) if request else img.image.url for img in images]

    class Meta:
        model = RoomListing
        fields = '__all__'
        read_only_fields = ['owner', 'latitude', 'longitude']

    def create(self, validated_data):
        user = self.context['request'].user
        SeekerProfile.objects.get_or_create(user=user)
        validated_data['owner'] = user
        return super().create(validated_data)
