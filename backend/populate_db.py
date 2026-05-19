import os
import django

# Set up Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from users.models import CustomUser, EmployerProfile, SeekerProfile
from listings.models import JobListing, RoomListing

def populate():
    print("Clearing existing data...")
    RoomListing.objects.all().delete()
    JobListing.objects.all().delete()
    EmployerProfile.objects.all().delete()
    SeekerProfile.objects.all().delete()
    CustomUser.objects.filter(is_superuser=False).delete()

    print("Creating users...")
    user1 = CustomUser.objects.create_user(email="employer@example.com", password="password123")  # nosec B105
    user2 = CustomUser.objects.create_user(email="landlord@example.com", password="password123")  # nosec B105
    
    EmployerProfile.objects.create(user=user1, company_name="Tech Innovators Inc.", website="https://techinnovators.com")
    EmployerProfile.objects.create(user=user2, company_name="Global Real Estate Co.")

    print("Creating jobs...")
    JobListing.objects.create(
        owner=user1,
        title="Senior Frontend Developer",
        description="We are looking for an experienced React developer to lead our frontend team. Must have Next.js experience and a keen eye for design.",
        location="Sydney, NSW",
        salary_range="$120k - $150k",
        job_type="FT",
        requirements="5+ years React, Next.js, TailwindCSS"
    )
    JobListing.objects.create(
        owner=user1,
        title="UI/UX Designer",
        description="Join our creative team to design beautiful user interfaces. You will work closely with developers to implement responsive and modern web apps.",
        location="Melbourne, VIC",
        salary_range="£60k - £80k",
        job_type="FT",
        requirements="Figma, Adobe Creative Suite, Portfolio required"
    )
    JobListing.objects.create(
        owner=user1,
        title="Python Backend Engineer",
        description="Looking for a contractor to help scale our Django REST API to handle thousands of requests per second.",
        location="Brisbane, QLD",
        salary_range="$80/hr",
        job_type="CT",
        requirements="Django, DRF, PostgreSQL, Redis"
    )

    print("Creating rooms...")
    RoomListing.objects.create(
        owner=user2,
        title="Modern Studio in CBD",
        description="Beautiful, naturally lit studio apartment in the heart of the city. Close to all transit, restaurants, and parks.",
        location="Perth, WA",
        price_per_week=450.00,
        room_type="ST",
        amenities="WiFi, AC, Gym in building, Doorman"
    )
    RoomListing.objects.create(
        owner=user2,
        title="Cozy Shared Room in Surry Hills",
        description="Sharing a spacious flat with two other young professionals. Vibrant neighborhood with lots of cafes and nightlife.",
        location="Sydney, NSW",
        price_per_week=200.00,
        room_type="SH",
        amenities="WiFi, In-unit Washer/Dryer, Balcony"
    )
    RoomListing.objects.create(
        owner=user2,
        title="Private Room with En-Suite",
        description="Quiet private room available in a large countryside home. Perfect for remote workers looking for peace and quiet.",
        location="Adelaide, SA",
        price_per_week=150.00,
        room_type="PR",
        amenities="Fast WiFi, Free Parking, Large Garden"
    )

    print("Database populated successfully! You can now check the UI.")

if __name__ == '__main__':
    populate()
