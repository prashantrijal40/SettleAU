from django.test import TestCase, Client
from django.urls import reverse
from unittest.mock import patch
from django.db.utils import OperationalError

class HealthCheckTests(TestCase):
    def setUp(self):
        self.client = Client()

    def test_liveness(self):
        """Test the lightweight liveness check."""
        response = self.client.get(reverse('liveness'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content.decode(), "OK")

    def test_health_check_success(self):
        """Test the deep health check when DB is up."""
        response = self.client.get(reverse('health-check'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content.decode(), "OK")

    @patch('core.urls.connections')
    def test_health_check_db_failure(self, mock_connections):
        """Test the deep health check when DB is down."""
        # Mocking the cursor call to raise OperationalError
        mock_connections.__getitem__.return_value.cursor.side_effect = OperationalError("Database unreachable")

        response = self.client.get(reverse('health-check'))
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.content.decode(), "Database unreachable")
