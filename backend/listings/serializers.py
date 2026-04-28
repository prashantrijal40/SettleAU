from rest_framework import serializers
from django.contrib.contenttypes.models import ContentType
from .models import JobListing, RoomListing, ListingImage, JobApplication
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
    
    class Meta:
        model = JobApplication
        fields = ['id', 'job', 'job_title', 'job_location', 'job_salary', 'job_type', 'applied_at', 'status']

class JobSerializer(serializers.ModelSerializer):
    owner_email = serializers.ReadOnlyField(source='owner.email')
    gallery = serializers.SerializerMethodField()

    def get_gallery(self, obj):
        ct = ContentType.objects.get_for_model(JobListing)
        images = ListingImage.objects.filter(content_type=ct, object_id=obj.id)
        request = self.context.get('request')
        return [request.build_absolute_uri(img.image.url) if request else img.image.url for img in images]

    class Meta:
        model = JobListing
        fields = '__all__'
        read_only_fields = ['owner']

    def create(self, validated_data):
        user = self.context['request'].user
        EmployerProfile.objects.get_or_create(user=user)
        validated_data['owner'] = user
        return super().create(validated_data)

class RoomSerializer(serializers.ModelSerializer):
    owner_email = serializers.ReadOnlyField(source='owner.email')
    gallery = serializers.SerializerMethodField()

    def get_gallery(self, obj):
        ct = ContentType.objects.get_for_model(RoomListing)
        images = ListingImage.objects.filter(content_type=ct, object_id=obj.id)
        request = self.context.get('request')
        return [request.build_absolute_uri(img.image.url) if request else img.image.url for img in images]

    class Meta:
        model = RoomListing
        fields = '__all__'
        read_only_fields = ['owner']

    def create(self, validated_data):
        user = self.context['request'].user
        # Assuming anyone can post a room, maybe ensure a profile exists if desired
        SeekerProfile.objects.get_or_create(user=user) # Optional, or just pass
        validated_data['owner'] = user
        return super().create(validated_data)
