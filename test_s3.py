import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
os.environ['AWS_STORAGE_BUCKET_NAME'] = 'settleau-media-storage-production'
os.environ['AWS_ACCESS_KEY_ID'] = 'AKIAR52NK5GGDFJPWLH5'
os.environ['AWS_SECRET_ACCESS_KEY'] = 'E98PvcdJT+IN2oc+BLDDMdzRlEgGlDJP3UlmJT+3'
os.environ['DATABASE_URL'] = 'postgres://fake' # to force _use_s3 = True
django.setup()

from django.core.files.storage import default_storage
from django.core.files.base import ContentFile

try:
    path = default_storage.save('chat_attachments/test.txt', ContentFile(b'hello world'))
    print("Saved to:", path)
    print("URL:", default_storage.url(path))
except Exception as e:
    print("Error:", e)
