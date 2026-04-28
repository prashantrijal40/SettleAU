import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from users.models import CustomUser

def create_admin():
    if not CustomUser.objects.filter(email='admin@marketplace.com').exists():
        CustomUser.objects.create_superuser(email='admin@marketplace.com', password='adminpassword123')
        print("Superuser created: admin@marketplace.com / adminpassword123")
    else:
        print("Superuser already exists.")

if __name__ == '__main__':
    create_admin()
