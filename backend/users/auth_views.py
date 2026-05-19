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
