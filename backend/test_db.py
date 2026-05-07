import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from listings.models import JobListing
import json

jobs = JobListing.objects.all().order_by('-id')[:5]
for j in jobs:
    print(f"ID: {j.id}, Title: {j.title}, Cover: {j.cover_image}")
