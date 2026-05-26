from django.contrib.auth import get_user_model
from django.contrib.contenttypes.models import ContentType
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient
from listings.models import JobListing, RoomListing, ListingImage
import json

User = get_user_model()

class ListingGalleryTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='test@example.com',
            password='testpassword123',  # nosec B106
            first_name='Test',
            last_name='User'
        )
        self.client.force_authenticate(user=self.user)
        
        # Helper small 1x1 GIF image bytes
        self.image_file_bytes = (
            b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff'
            b'\x00\x00\x00\x21\xf9\x04\x01\x00\x00\x00\x00\x2c\x00\x00\x00\x00'
            b'\x01\x00\x01\x00\x00\x02\x02\x4c\x01\x00\x3b'
        )

    def test_create_and_update_job_gallery(self):
        # 1. Create a Job Listing with 2 gallery images
        img1 = SimpleUploadedFile("image1.gif", self.image_file_bytes, content_type="image/gif")
        img2 = SimpleUploadedFile("image2.gif", self.image_file_bytes, content_type="image/gif")
        
        payload = {
            'title': 'Test Job',
            'location': 'Sydney NSW, Australia',
            'salary_range': '$60k - $80k',
            'job_type': 'FT',
            'requirements': 'Requirements info',
            'description': 'Description info',
            'images': [img1, img2]
        }
        
        response = self.client.post('/api/jobs/', payload, format='multipart')
        self.assertEqual(response.status_code, 201)
        
        job_id = response.data['id']
        job = JobListing.objects.get(id=job_id)
        
        # Verify images were created in DB
        ct = ContentType.objects.get_for_model(JobListing)
        db_images = ListingImage.objects.filter(content_type=ct, object_id=job.id)
        self.assertEqual(db_images.count(), 2)
        
        db_img1_name = db_images[0].image.name
        db_img2_name = db_images[1].image.name
        
        # Verify gallery URL serialization in response
        self.assertEqual(len(response.data['gallery']), 2)
        gallery_url1 = response.data['gallery'][0]
        gallery_url2 = response.data['gallery'][1]
        
        # 2. Update the Job Listing: Keep image1, delete image2, add image3
        img3 = SimpleUploadedFile("image3.gif", self.image_file_bytes, content_type="image/gif")
        
        # We tell the backend to keep only gallery_url1
        update_payload = {
            'title': 'Updated Test Job',
            'location': 'Sydney NSW, Australia',
            'salary_range': '$60k - $80k',
            'job_type': 'FT',
            'requirements': 'Requirements info',
            'description': 'Description info',
            'kept_gallery_images': json.dumps([gallery_url1]),
            'images': [img3]
        }
        
        # Perform patch request
        patch_response = self.client.patch(f'/api/jobs/{job.slug}/', update_payload, format='multipart')
        self.assertEqual(patch_response.status_code, 200)
        
        # Verify database state
        db_images_after = ListingImage.objects.filter(content_type=ct, object_id=job.id)
        # Should contain image1 (kept) and image3 (added), but NOT image2 (deleted)
        self.assertEqual(db_images_after.count(), 2)
        
        remaining_names = [img.image.name for img in db_images_after]
        self.assertIn(db_img1_name, remaining_names)
        self.assertNotIn(db_img2_name, remaining_names)

    def test_create_and_update_room_gallery(self):
        # 1. Create a Room Listing with 1 gallery image
        img1 = SimpleUploadedFile("room1.gif", self.image_file_bytes, content_type="image/gif")
        
        payload = {
            'title': 'Test Room',
            'location': 'Melbourne VIC, Australia',
            'price_per_week': '250.00',
            'room_type': 'PR',
            'amenities': 'WiFi, Parking',
            'description': 'Room description',
            'images': [img1]
        }
        
        response = self.client.post('/api/rooms/', payload, format='multipart')
        self.assertEqual(response.status_code, 201)
        
        room_id = response.data['id']
        room = RoomListing.objects.get(id=room_id)
        
        ct = ContentType.objects.get_for_model(RoomListing)
        db_images = ListingImage.objects.filter(content_type=ct, object_id=room.id)
        self.assertEqual(db_images.count(), 1)
        
        gallery_url1 = response.data['gallery'][0]
        
        # 2. Update Room Listing: Delete all existing images, add a new one
        img2 = SimpleUploadedFile("room2.gif", self.image_file_bytes, content_type="image/gif")
        
        update_payload = {
            'title': 'Updated Test Room',
            'location': 'Melbourne VIC, Australia',
            'price_per_week': '260.00',
            'room_type': 'PR',
            'amenities': 'WiFi, Parking',
            'description': 'Room description',
            'kept_gallery_images': json.dumps([]),  # Delete everything
            'images': [img2]  # Add room2
        }
        
        patch_response = self.client.patch(f'/api/rooms/{room.slug}/', update_payload, format='multipart')
        self.assertEqual(patch_response.status_code, 200)
        
        db_images_after = ListingImage.objects.filter(content_type=ct, object_id=room.id)
        self.assertEqual(db_images_after.count(), 1)
        filename = db_images_after[0].image.name.split('/')[-1]
        self.assertTrue(filename.startswith('room2'))
        self.assertTrue(filename.endswith('.gif'))
