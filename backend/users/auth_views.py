from django.contrib.auth.forms import PasswordResetForm
from django.contrib.auth import get_user_model
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.conf import settings
from django.utils.http import urlsafe_base64_decode
from django.utils.encoding import force_str
from django.contrib.auth.tokens import default_token_generator

User = get_user_model()

class PasswordResetRequestView(APIView):
    permission_classes = []

    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if user exists
        if not User.objects.filter(email=email).exists():
            print(f"Password reset requested for non-existent email: {email}")
            # For security reasons, don't reveal if user exists or not
            return Response({'message': 'If an account exists with this email, a password reset link has been sent.'})

        form = PasswordResetForm({'email': email})
        if form.is_valid():
            try:
                form.save(
                    request=request,
                    use_https=True,
                    from_email=getattr(settings, 'DEFAULT_FROM_EMAIL'),
                    email_template_name='registration/password_reset_email.html',
                    subject_template_name='registration/password_reset_subject.txt',
                )
                return Response({'message': 'If an account exists with this email, a password reset link has been sent.'})
            except Exception as e:
                print(f"Email sending failed: {str(e)}")
                # For development/debugging, return the error. In production, you might want to log it and return a generic message.
                return Response({'error': f'Failed to send email: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        return Response({'error': 'Invalid email'}, status=status.HTTP_400_BAD_REQUEST)

class PasswordResetConfirmView(APIView):
    permission_classes = []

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
            user.set_password(new_password)
            user.save()
            return Response({'message': 'Password has been reset successfully.'})
        else:
            return Response({'error': 'Invalid reset link or token.'}, status=status.HTTP_400_BAD_REQUEST)
