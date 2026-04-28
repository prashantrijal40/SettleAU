from rest_framework import serializers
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
        fields = ['id', 'email', 'password', 'employer_profile', 'seeker_profile']
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        employer_data = validated_data.pop('employer_profile', None)
        seeker_data = validated_data.pop('seeker_profile', None)
        
        user = CustomUser.objects.create_user(**validated_data)
        
        if employer_data:
            EmployerProfile.objects.create(user=user, **employer_data)
        if seeker_data:
            SeekerProfile.objects.create(user=user, **seeker_data)
            
        return user
