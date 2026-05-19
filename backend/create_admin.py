import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from users.models import CustomUser


def create_admin():
    email = os.environ.get('DJANGO_SUPERUSER_EMAIL')
    password = os.environ.get('DJANGO_SUPERUSER_PASSWORD')

    if not email or not password:
        print(
            "ERROR: Set DJANGO_SUPERUSER_EMAIL and DJANGO_SUPERUSER_PASSWORD "
            "environment variables before running this script."
        )
        return

    if CustomUser.objects.filter(email=email).exists():
        print(f"Superuser already exists: {email}")
    else:
        CustomUser.objects.create_superuser(email=email, password=password)
        print(f"Superuser created: {email}")


if __name__ == '__main__':
    create_admin()
