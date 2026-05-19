"""
Social Authentication API views.
Receives an OAuth access_token from the frontend (obtained via Google/Facebook JS SDKs),
validates it against the provider, creates or retrieves the local user,
and returns JWT access + refresh tokens so the frontend auth flow stays consistent.
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.tokens import RefreshToken
from allauth.socialaccount.providers.google.views import GoogleOAuth2Adapter
from allauth.socialaccount.providers.facebook.views import FacebookOAuth2Adapter
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from .models import CustomUser
import requests


class SocialLoginView(APIView):
    """
    POST /api/social-login/
    Body: { "provider": "google" | "facebook", "access_token": "<token>" }
    
    Validates the access_token with the provider,
    retrieves user info (email), and returns JWT tokens.
    """
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    def post(self, request):
        provider = request.data.get('provider')
        access_token = request.data.get('access_token')

        if not provider or not access_token:
            return Response(
                {'error': 'Both provider and access_token are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            if provider == 'google':
                user_info = self._validate_google(access_token)
            elif provider == 'facebook':
                user_info = self._validate_facebook(access_token)
            else:
                return Response(
                    {'error': f'Unsupported provider: {provider}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        except Exception as e:
            return Response(
                {'error': f'Token validation failed: {str(e)}'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        email = user_info.get('email')
        if not email:
            return Response(
                {'error': 'Could not retrieve email from provider.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get or create user
        user, created = CustomUser.objects.get_or_create(
            email=email,
            defaults={
                'display_name': user_info.get('name', ''),
                'is_verified': True,  # Social login users are auto-verified
            }
        )

        if created:
            user.set_unusable_password()
            user.save()

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'email': user.email,
            'display_name': user.display_name,
            'is_new_user': created,
        }, status=status.HTTP_200_OK)

    def _validate_google(self, access_token):
        """Validate Google access_token and return user info."""
        resp = requests.get(
            'https://www.googleapis.com/oauth2/v3/userinfo',
            headers={'Authorization': f'Bearer {access_token}'},
            timeout=10
        )
        if resp.status_code != 200:
            raise Exception('Invalid Google token')
        data = resp.json()
        return {
            'email': data.get('email'),
            'name': data.get('name', ''),
        }

    def _validate_facebook(self, access_token):
        """Validate Facebook access_token and return user info."""
        resp = requests.get(
            'https://graph.facebook.com/me',
            params={'fields': 'id,name,email', 'access_token': access_token},
            timeout=10
        )
        if resp.status_code != 200:
            raise Exception('Invalid Facebook token')
        data = resp.json()
        return {
            'email': data.get('email'),
            'name': data.get('name', ''),
        }
