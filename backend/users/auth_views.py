import logging

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status
from rest_framework.throttling import ScopedRateThrottle
from django.conf import settings
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.utils.encoding import force_str, force_bytes
from django.contrib.auth.tokens import default_token_generator
from django.core import signing
from django_otp import match_token
from django_otp.plugins.otp_totp.models import TOTPDevice
from django_otp.plugins.otp_static.models import StaticDevice, StaticToken
from rest_framework_simplejwt.tokens import RefreshToken
import secrets

logger = logging.getLogger(__name__)
User = get_user_model()


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'password_reset'

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)

        # Always return the same message to prevent user enumeration
        ok_msg = {'message': 'If an account exists with this email, a password reset link has been sent.'}

        user = User.objects.filter(email=email, is_active=True).first()
        if not user:
            logger.info('Password reset requested for unknown email')
            return Response(ok_msg)

        try:
            from django.template.loader import render_to_string
            from django.utils.html import strip_tags
            from .tasks import send_email_task

            ctx = {
                'email': user.email,
                'domain': 'settleau.com',
                'site_name': 'SettleAU',
                'uid': urlsafe_base64_encode(force_bytes(user.pk)),
                'user': user,
                'token': default_token_generator.make_token(user),
                'protocol': 'https',
            }

            html_content = render_to_string('registration/password_reset_email.html', ctx)
            text_content = strip_tags(html_content)
            subject = render_to_string('registration/password_reset_subject.txt', ctx).strip()

            send_email_task.delay(
                subject=subject,
                message=text_content,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                html_message=html_content
            )
        except Exception as e:
            # Log the real error but never expose it to the client
            logger.error('Password reset email failed: %s', e)
            return Response(
                {'error': 'Unable to process your request. Please try again later.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(ok_msg)


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'password_reset'

    def post(self, request):
        uidb64 = request.data.get('uidb64')
        token = request.data.get('token')
        new_password = request.data.get('new_password')

        if not all([uidb64, token, new_password]):
            return Response({'error': 'All fields are required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None

        if user is not None and default_token_generator.check_token(user, token):
            # Validate password strength before saving
            try:
                validate_password(new_password, user=user)
            except DjangoValidationError as e:
                return Response({'error': e.messages}, status=status.HTTP_400_BAD_REQUEST)

            user.set_password(new_password)
            user.save()
            return Response({'message': 'Password has been reset successfully.'})
        else:
            return Response({'error': 'Invalid reset link or token.'}, status=status.HTTP_400_BAD_REQUEST)


class TwoFactorLoginVerifyView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    def post(self, request):
        pre_session_token = request.data.get('pre_session_token')
        otp_token = request.data.get('otp_token')

        if not pre_session_token or not otp_token:
            return Response(
                {'error': 'Both pre_session_token and otp_token are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            data = signing.loads(
                pre_session_token, salt='2fa-pre-session', max_age=300
            )
        except signing.SignatureExpired:
            return Response(
                {'error': 'Pre-session token has expired. Please log in again.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        except signing.BadSignature:
            return Response(
                {'error': 'Invalid pre-session token.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            user = User.objects.get(pk=data['user_id'])
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        device = match_token(user, otp_token)
        if device:
            refresh = RefreshToken.for_user(user)
            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
            })

        return Response(
            {'error': 'Invalid OTP token.'},
            status=status.HTTP_401_UNAUTHORIZED,
        )


class Enable2FAView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        password = request.data.get('password')
        if not password:
            return Response(
                {'error': 'Password is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.check_password(password):
            return Response(
                {'error': 'Incorrect password.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if TOTPDevice.objects.filter(user=request.user, confirmed=True).exists():
            return Response(
                {'error': '2FA is already enabled.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Clean up any previous unconfirmed devices
        TOTPDevice.objects.filter(user=request.user, confirmed=False).delete()

        device = TOTPDevice.objects.create(
            user=request.user, name='default', confirmed=False
        )

        return Response({
            'provisioning_uri': device.config_url,
            'secret': device.bin_key.hex(),
        })


class Confirm2FAView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        otp_token = request.data.get('otp_token')
        if not otp_token:
            return Response(
                {'error': 'OTP token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        device = TOTPDevice.objects.filter(
            user=request.user, confirmed=False
        ).first()
        if not device:
            return Response(
                {'error': 'No pending 2FA setup found. Please initiate setup first.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not device.verify_token(otp_token):
            return Response(
                {'error': 'Invalid OTP token. Please try again.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        device.confirmed = True
        device.save()

        # Generate recovery codes
        StaticDevice.objects.filter(user=request.user).delete()
        static_device = StaticDevice.objects.create(
            user=request.user, name='recovery-codes', confirmed=True
        )
        recovery_codes = []
        for _ in range(10):
            code = secrets.token_hex(4)
            StaticToken.objects.create(device=static_device, token=code)
            recovery_codes.append(code)

        return Response({
            'message': '2FA enabled successfully.',
            'recovery_codes': recovery_codes,
        })


class Disable2FAView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        password = request.data.get('password')
        otp_token = request.data.get('otp_token')

        if not password or not otp_token:
            return Response(
                {'error': 'Both password and otp_token are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.check_password(password):
            return Response(
                {'error': 'Incorrect password.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        device = match_token(request.user, otp_token)
        if not device:
            return Response(
                {'error': 'Invalid OTP token.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        TOTPDevice.objects.filter(user=request.user).delete()
        StaticDevice.objects.filter(user=request.user).delete()

        return Response({'message': '2FA has been disabled.'})


class TwoFAStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        is_enabled = TOTPDevice.objects.filter(
            user=request.user, confirmed=True
        ).exists()
        return Response({'is_enabled': is_enabled})
