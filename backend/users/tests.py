from django.test import TestCase, Client
from django.contrib.auth import get_user_model
from django.urls import reverse
from django_otp.plugins.otp_totp.models import TOTPDevice

User = get_user_model()

class TwoFactorAuthTests(TestCase):
    def setUp(self):
        self.username = "admin_test@settleau.com"
        self.password = "secure_password123"
        self.user = User.objects.create_superuser(
            email=self.username,
            password=self.password
        )
        self.client = Client()

    def test_login_without_device_can_access_admin(self):
        """
        Users without any registered 2FA devices should be able to access the admin site.
        """
        self.client.login(email=self.username, password=self.password)
        response = self.client.get(reverse('admin:index'))
        self.assertEqual(response.status_code, 200)
        self.assertIn('show_2fa_suggestion', response.context)
        self.assertTrue(response.context['show_2fa_suggestion'])

    def test_login_with_unconfirmed_device_can_access_admin(self):
        """
        Users with an unconfirmed 2FA device should be able to access the admin site.
        """
        TOTPDevice.objects.create(user=self.user, name="Default", confirmed=False)
        self.client.login(email=self.username, password=self.password)
        response = self.client.get(reverse('admin:index'))
        self.assertEqual(response.status_code, 200)
        self.assertIn('show_2fa_suggestion', response.context)
        self.assertTrue(response.context['show_2fa_suggestion'])

    def test_login_with_device_redirects_to_verify(self):
        """
        Users with a registered 2FA device must be redirected to verify token.
        """
        TOTPDevice.objects.create(user=self.user, name="default", confirmed=True)
        self.client.login(email=self.username, password=self.password)
        response = self.client.get(reverse('admin:index'))
        self.assertRedirects(response, reverse('admin:2fa_verify'), fetch_redirect_response=False)

    def test_setup_view_renders_form_and_qr(self):
        """
        The 2FA Setup View should render the token form and a QR code.
        """
        self.client.login(email=self.username, password=self.password)
        response = self.client.get(reverse('admin:2fa_setup'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "<svg") # QR code is SVG
        self.assertIn('form', response.context)

    def test_verify_view_renders_form(self):
        """
        The 2FA Verify View should render the token form.
        """
        TOTPDevice.objects.create(user=self.user, name="default", confirmed=True)
        self.client.login(email=self.username, password=self.password)
        response = self.client.get(reverse('admin:2fa_verify'))
        self.assertEqual(response.status_code, 200)
        self.assertIn('form', response.context)

    def test_verify_post_invalid_token_returns_error(self):
        """
        Submitting an invalid token should add an error to the form.
        """
        TOTPDevice.objects.create(user=self.user, name="default", confirmed=True)
        self.client.login(email=self.username, password=self.password)
        response = self.client.post(reverse('admin:2fa_verify'), {'token': '000000'})
        self.assertEqual(response.status_code, 200)
        form = response.context['form']
        self.assertFalse(form.is_valid())
        self.assertIn('token', form.errors)

    def test_verify_post_valid_static_token_logs_in(self):
        """
        Submitting a valid static backup token should successfully verify and authenticate the user.
        """
        from django_otp.plugins.otp_static.models import StaticDevice
        device = StaticDevice.objects.create(user=self.user, name="default", confirmed=True)
        device.token_set.create(token="999999")
        
        self.client.login(email=self.username, password=self.password)
        response = self.client.post(reverse('admin:2fa_verify'), {'token': '999999'})
        self.assertRedirects(response, '/admin/', fetch_redirect_response=False)


class API2FATests(TestCase):
    """Tests for the API-driven 2FA flow for normal users."""

    def setUp(self):
        self.email = "user@example.com"
        self.password = "SecurePass123!"
        self.user = User.objects.create_user(
            email=self.email,
            password=self.password,
        )
        self.client = Client()
        # Obtain a JWT access token for authenticated endpoints
        response = self.client.post(
            reverse('token_obtain_pair'),
            {'email': self.email, 'password': self.password},
            content_type='application/json',
        )
        self.access_token = response.json()['access']

    def auth_headers(self):
        """Return HTTP_AUTHORIZATION header for authenticated requests."""
        return {'HTTP_AUTHORIZATION': f'Bearer {self.access_token}'}

    # ── Login flow tests ──────────────────────────────────────────────

    def test_login_without_2fa_returns_jwt(self):
        """Users without 2FA should get JWT tokens directly."""
        response = self.client.post(
            reverse('token_obtain_pair'),
            {'email': self.email, 'password': self.password},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn('access', data)
        self.assertIn('refresh', data)
        self.assertNotIn('requires_2fa', data)

    def test_login_with_2fa_returns_pre_session_token(self):
        """Users with 2FA should get a pre_session_token instead of JWT."""
        TOTPDevice.objects.create(user=self.user, name="default", confirmed=True)
        response = self.client.post(
            reverse('token_obtain_pair'),
            {'email': self.email, 'password': self.password},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data.get('requires_2fa'))
        self.assertIn('pre_session_token', data)
        self.assertNotIn('access', data)

    def test_verify_2fa_missing_fields(self):
        """Verify endpoint should reject missing fields."""
        response = self.client.post(
            reverse('token_verify_2fa'),
            {'pre_session_token': 'abc'},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 400)

    def test_verify_2fa_invalid_pre_session_token(self):
        """Verify endpoint should reject invalid/tampered tokens."""
        response = self.client.post(
            reverse('token_verify_2fa'),
            {'pre_session_token': 'bad-token', 'otp_token': '123456'},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 401)

    def test_verify_2fa_wrong_otp(self):
        """Verify endpoint should reject wrong OTP codes."""
        from django.core import signing

        TOTPDevice.objects.create(user=self.user, name="default", confirmed=True)
        token = signing.dumps({'user_id': self.user.pk}, salt='2fa-pre-session')
        response = self.client.post(
            reverse('token_verify_2fa'),
            {'pre_session_token': token, 'otp_token': '000000'},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 401)

    def test_verify_2fa_with_valid_static_token(self):
        """Verify endpoint should accept valid static recovery codes."""
        from django.core import signing
        from django_otp.plugins.otp_static.models import StaticDevice

        TOTPDevice.objects.create(user=self.user, name="default", confirmed=True)
        static_dev = StaticDevice.objects.create(
            user=self.user, name="recovery-codes", confirmed=True
        )
        static_dev.token_set.create(token="abcd1234")

        token = signing.dumps({'user_id': self.user.pk}, salt='2fa-pre-session')
        response = self.client.post(
            reverse('token_verify_2fa'),
            {'pre_session_token': token, 'otp_token': 'abcd1234'},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn('access', data)
        self.assertIn('refresh', data)

    # ── Enable / Confirm / Disable flow tests ─────────────────────────

    def test_enable_2fa_requires_password(self):
        """Enable endpoint should require a valid password."""
        response = self.client.post(
            reverse('security_2fa_enable'),
            {'password': 'wrong'},
            content_type='application/json',
            **self.auth_headers(),
        )
        self.assertEqual(response.status_code, 400)

    def test_enable_2fa_success(self):
        """Enable endpoint should return provisioning URI and secret."""
        response = self.client.post(
            reverse('security_2fa_enable'),
            {'password': self.password},
            content_type='application/json',
            **self.auth_headers(),
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn('provisioning_uri', data)
        self.assertIn('secret', data)
        # Unconfirmed device should exist
        self.assertTrue(
            TOTPDevice.objects.filter(user=self.user, confirmed=False).exists()
        )

    def test_enable_2fa_already_enabled(self):
        """Enable endpoint should reject if 2FA is already enabled."""
        TOTPDevice.objects.create(user=self.user, name="default", confirmed=True)
        response = self.client.post(
            reverse('security_2fa_enable'),
            {'password': self.password},
            content_type='application/json',
            **self.auth_headers(),
        )
        self.assertEqual(response.status_code, 400)

    def test_confirm_2fa_no_pending_device(self):
        """Confirm endpoint should fail when no pending setup exists."""
        response = self.client.post(
            reverse('security_2fa_confirm'),
            {'otp_token': '123456'},
            content_type='application/json',
            **self.auth_headers(),
        )
        self.assertEqual(response.status_code, 400)

    def test_confirm_2fa_invalid_token(self):
        """Confirm endpoint should reject incorrect OTP."""
        TOTPDevice.objects.create(user=self.user, name="default", confirmed=False)
        response = self.client.post(
            reverse('security_2fa_confirm'),
            {'otp_token': '000000'},
            content_type='application/json',
            **self.auth_headers(),
        )
        self.assertEqual(response.status_code, 400)

    def test_disable_2fa_wrong_password(self):
        """Disable endpoint should reject wrong password."""
        TOTPDevice.objects.create(user=self.user, name="default", confirmed=True)
        response = self.client.post(
            reverse('security_2fa_disable'),
            {'password': 'wrong', 'otp_token': '123456'},
            content_type='application/json',
            **self.auth_headers(),
        )
        self.assertEqual(response.status_code, 400)

    # ── Status endpoint ───────────────────────────────────────────────

    def test_status_no_2fa(self):
        """Status endpoint should return is_enabled=False when no 2FA."""
        response = self.client.get(
            reverse('security_2fa_status'),
            **self.auth_headers(),
        )
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()['is_enabled'])

    def test_status_with_2fa(self):
        """Status endpoint should return is_enabled=True when 2FA is confirmed."""
        TOTPDevice.objects.create(user=self.user, name="default", confirmed=True)
        response = self.client.get(
            reverse('security_2fa_status'),
            **self.auth_headers(),
        )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['is_enabled'])


class ChatRoomPermissionTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(email="owner@example.com", password="password123")
        self.seeker = User.objects.create_user(email="seeker@example.com", password="password123")
        self.other_user = User.objects.create_user(email="other@example.com", password="password123")
        
        # Create a listing owned by the owner
        from listings.models import JobListing
        self.job = JobListing.objects.create(
            owner=self.owner,
            title="Software Engineer",
            location="Sydney",
            job_type="FT"
        )
        
        # Room name for seeker chatting about owner's job
        self.valid_room = f"job_{self.job.id}_user_{self.seeker.id}"
        self.invalid_room = "job_6"
        
        self.client = Client()

    def get_token(self, email, password):
        res = self.client.post(
            reverse('token_obtain_pair'),
            {'email': email, 'password': password},
            content_type='application/json'
        )
        return res.json()['access']

    def test_unauthorized_user_cannot_view_history(self):
        # Authenticate other_user
        token = self.get_token("other@example.com", "password123")
        headers = {'HTTP_AUTHORIZATION': f'Bearer {token}'}
        
        # Try to view history
        response = self.client.get(
            reverse('chat-history', kwargs={'room_name': self.valid_room}),
            **headers
        )
        self.assertEqual(response.status_code, 403)

    def test_authorized_seeker_can_view_history(self):
        token = self.get_token("seeker@example.com", "password123")
        headers = {'HTTP_AUTHORIZATION': f'Bearer {token}'}
        
        response = self.client.get(
            reverse('chat-history', kwargs={'room_name': self.valid_room}),
            **headers
        )
        self.assertEqual(response.status_code, 200)

    def test_owner_can_view_history(self):
        token = self.get_token("owner@example.com", "password123")
        headers = {'HTTP_AUTHORIZATION': f'Bearer {token}'}
        
        response = self.client.get(
            reverse('chat-history', kwargs={'room_name': self.valid_room}),
            **headers
        )
        self.assertEqual(response.status_code, 200)

    def test_invalid_room_format_returns_400(self):
        token = self.get_token("seeker@example.com", "password123")
        headers = {'HTTP_AUTHORIZATION': f'Bearer {token}'}
        
        response = self.client.get(
            reverse('chat-history', kwargs={'room_name': self.invalid_room}),
            **headers
        )
        self.assertEqual(response.status_code, 400)

    def test_unauthorized_user_cannot_upload(self):
        token = self.get_token("other@example.com", "password123")
        headers = {'HTTP_AUTHORIZATION': f'Bearer {token}'}
        
        response = self.client.post(
            reverse('chat-upload', kwargs={'room_name': self.valid_room}),
            {'message': 'hello'},
            **headers
        )
        self.assertEqual(response.status_code, 403)

    def test_authorized_seeker_can_upload(self):
        token = self.get_token("seeker@example.com", "password123")
        headers = {'HTTP_AUTHORIZATION': f'Bearer {token}'}
        
        response = self.client.post(
            reverse('chat-upload', kwargs={'room_name': self.valid_room}),
            {'message': 'hello'},
            **headers
        )
        self.assertEqual(response.status_code, 201)
