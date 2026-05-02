from django.contrib.auth.forms import PasswordResetForm
from django.contrib.auth import get_user_model
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.conf import settings
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.utils.encoding import force_str, force_bytes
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

        user = User.objects.filter(email=email, is_active=True).first()
        if user:
            try:
                # We use Django's internal helper to send the email
                # but we bypass the form's "has_usable_password" check 
                # so social users can set a password for the first time.
                from django.contrib.auth.forms import PasswordResetForm
                form = PasswordResetForm()
                
                # These are the same parameters Django uses internally
                ctx = {
                    'email': user.email,
                    'domain': 'settleau.com',
                    'site_name': 'SettleAU',
                    'uid': urlsafe_base64_encode(force_bytes(user.pk)),
                    'user': user,
                    'token': default_token_generator.make_token(user),
                    'protocol': 'https',
                }
                
                from django.template.loader import render_to_string
                from django.utils.html import strip_tags
                html_content = render_to_string('registration/password_reset_email.html', ctx)
                text_content = strip_tags(html_content)
                subject = render_to_string('registration/password_reset_subject.txt', ctx).strip()
                
                from django.core.mail import send_mail
                send_mail(
                    subject,
                    text_content,
                    settings.DEFAULT_FROM_EMAIL,
                    [user.email],
                    html_message=html_content,
                    fail_silently=False,
                )
                
                return Response({'message': 'If an account exists with this email, a password reset link has been sent.'})
            except Exception as e:
                print(f"Email sending failed: {str(e)}")
                return Response({'error': f'Failed to send email: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        print(f"Password reset requested for non-existent email: {email}")
        return Response({'message': 'If an account exists with this email, a password reset link has been sent.'})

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
