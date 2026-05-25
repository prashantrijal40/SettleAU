from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from .models import CustomUser, EmployerProfile, SeekerProfile

class EmployerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployerProfile
        fields = ['company_name', 'website']

class SeekerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = SeekerProfile
        fields = ['bio', 'resume']

class UserSerializer(serializers.ModelSerializer):
    employer_profile = EmployerProfileSerializer(required=False)
    seeker_profile = SeekerProfileSerializer(required=False)

    class Meta:
        model = CustomUser
        fields = [
            'id', 'email', 'first_name', 'last_name', 'display_name', 'location', 
            'phone_number', 'contact_email', 'company_name', 'bio',
            'show_email', 'show_phone', 'is_verified', 'is_contact_email_verified',
            'employer_profile', 'seeker_profile', 'password', 'is_staff'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'is_staff': {'read_only': True},
            'is_verified': {'read_only': True},
            'is_contact_email_verified': {'read_only': True}
        }

    def validate_password(self, value):
        """Run Django's password validators (min length, common, numeric, similarity)."""
        user = CustomUser(email=self.initial_data.get('email', ''))
        try:
            validate_password(value, user=user)
        except DjangoValidationError as e:
            raise serializers.ValidationError(e.messages)
        return value

    def create(self, validated_data):
        employer_data = validated_data.pop('employer_profile', None)
        seeker_data = validated_data.pop('seeker_profile', None)
        
        user = CustomUser.objects.create_user(**validated_data)
        
        if employer_data:
            EmployerProfile.objects.create(user=user, **employer_data)
        if seeker_data:
            SeekerProfile.objects.create(user=user, **seeker_data)
            
        return user

class PublicUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ['id', 'display_name', 'first_name', 'last_name', 'company_name', 'is_verified']

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.show_email and instance.is_contact_email_verified:
            data['contact_email'] = instance.contact_email
        if instance.show_phone:
            data['phone_number'] = instance.phone_number
        return data
