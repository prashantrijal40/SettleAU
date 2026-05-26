from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from .models import CustomUser, EmployerProfile, SeekerProfile
from core.validators import validate_australian_phone, sanitize_html
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.core import signing
from django_otp.plugins.otp_totp.models import TOTPDevice


class EmployerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployerProfile
        fields = ['company_name', 'website']


class SeekerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = SeekerProfile
        fields = ['bio', 'resume']

    def validate_bio(self, value):
        if value and len(value) > 5000:
            raise serializers.ValidationError('Bio cannot exceed 5000 characters.')
        return sanitize_html(value) if value else value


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
            'is_contact_email_verified': {'read_only': True},
            'first_name': {'max_length': 150},
            'last_name': {'max_length': 150},
            'display_name': {'max_length': 150},
            'location': {'max_length': 255},
            'company_name': {'max_length': 255},
        }

    def validate_password(self, value):
        """Run Django's built-in password validators."""
        user = CustomUser(email=self.initial_data.get('email', ''))
        try:
            validate_password(value, user=user)
        except DjangoValidationError as e:
            raise serializers.ValidationError(e.messages)
        return value

    def validate_phone_number(self, value):
        if not value:
            return value
        try:
            validate_australian_phone(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(e.message)
        return value

    def validate_bio(self, value):
        if value and len(value) > 5000:
            raise serializers.ValidationError('Bio cannot exceed 5000 characters.')
        return sanitize_html(value) if value else value

    def validate_first_name(self, value):
        return sanitize_html(value.strip()) if value else value

    def validate_last_name(self, value):
        return sanitize_html(value.strip()) if value else value

    def validate_display_name(self, value):
        return sanitize_html(value.strip()) if value else value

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


class TwoFactorTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Custom JWT serializer that intercepts login when the user has 2FA enabled.

    If the user has a confirmed TOTP device, a short-lived pre-session token is
    returned instead of the JWT access/refresh pair so the frontend can prompt
    for the TOTP code before issuing real tokens.
    """

    def validate(self, attrs):
        # Run standard email + password authentication.
        data = super().validate(attrs)

        has_2fa = TOTPDevice.objects.filter(
            user=self.user,
            confirmed=True,
        ).exists()

        if has_2fa:
            pre_session_token = signing.dumps(
                {'user_id': self.user.pk},
                salt='2fa-pre-session',
            )
            return {
                'requires_2fa': True,
                'pre_session_token': pre_session_token,
            }

        return data
