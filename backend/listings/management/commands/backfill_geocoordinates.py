import time
from django.core.management.base import BaseCommand
from listings.models import JobListing, RoomListing, geocode_location


class Command(BaseCommand):
    help = "Backfill latitude/longitude for listings that don't have coordinates yet."

    def add_arguments(self, parser):
        parser.add_argument('--force', action='store_true', help='Re-geocode even if coordinates already exist')
        parser.add_argument('--sleep', type=float, default=1.1, help='Seconds between Nominatim calls (default 1.1)')

    def handle(self, *args, **opts):
        force = opts['force']
        delay = opts['sleep']

        for Model, label in [(JobListing, 'job'), (RoomListing, 'room')]:
            qs = Model.objects.all()
            if not force:
                qs = qs.filter(latitude__isnull=True) | qs.filter(longitude__isnull=True)
            qs = qs.exclude(location='').exclude(location__isnull=True)
            total = qs.count()
            self.stdout.write(f"Processing {total} {label} listings...")

            done = 0
            for obj in qs.iterator():
                lat, lon = geocode_location(obj.location)
                if lat is not None and lon is not None:
                    Model.objects.filter(pk=obj.pk).update(latitude=lat, longitude=lon)
                    done += 1
                    self.stdout.write(f"  ok {label} #{obj.pk} -> {lat:.4f},{lon:.4f}")
                else:
                    self.stdout.write(f"  miss {label} #{obj.pk} ({obj.location!r})")
                time.sleep(delay)

            self.stdout.write(self.style.SUCCESS(f"Updated {done}/{total} {label} listings"))
