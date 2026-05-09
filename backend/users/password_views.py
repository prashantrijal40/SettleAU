"""Authenticated password change."""
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        current = (request.data.get('current_password') or '').strip()
        new_password = (request.data.get('new_password') or '').strip()
        confirm = (request.data.get('confirm_password') or '').strip()

        if not new_password or not confirm:
            return Response({'error': 'New password and confirmation are required.'}, status=400)
        if new_password != confirm:
            return Response({'error': 'New passwords do not match.'}, status=400)

        # Social-account users may not have a usable password yet — skip the
        # current-password check so they can set one for the first time.
        has_password = user.has_usable_password()
        if has_password:
            if not current:
                return Response({'error': 'Current password is required.'}, status=400)
            if not user.check_password(current):
                return Response({'error': 'Current password is incorrect.'}, status=400)

        try:
            validate_password(new_password, user=user)
        except ValidationError as e:
            return Response({'error': ' '.join(e.messages)}, status=400)

        user.set_password(new_password)
        user.save()
        return Response({'status': 'Password updated successfully.'})
