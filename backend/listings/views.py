from django.http import HttpResponse
import csv
from rest_framework import viewsets, permissions
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.decorators import action
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError as DRFValidationError
from itertools import chain
from django.db import models
from django.db.models import Value, CharField, Prefetch, Q, F
from django.contrib.contenttypes.models import ContentType
from django.core.cache import cache
from .models import JobListing, RoomListing, ListingImage, JobApplication, RoomApplication, SavedListing
from .serializers import JobSerializer, RoomSerializer, JobApplicationSerializer, RoomApplicationSerializer, SavedListingSerializer
from users.models import SeekerProfile, Notification, CustomUser, RoomMessage
from core.validators import validate_image_file, MAX_GALLERY_IMAGES

def notify_users_in_location(listing, type_str):
    if listing.location:
        users = CustomUser.objects.filter(location__icontains=listing.location).exclude(id=listing.owner.id)
        notifications = [
            Notification(user=u, message=f"New {type_str} posted near you: {listing.title}", target_url=f"/listing/{type_str.lower()}/{listing.slug or listing.id}")
            for u in users
        ]
        Notification.objects.bulk_create(notifications)

class UnifiedListingView(APIView):
    permission_classes = [permissions.AllowAny]
    
    def get(self, request):
        # 1. Parse filtering params
        listing_type = request.query_params.get('type')
        job_type = request.query_params.get('job_type')
        room_type = request.query_params.get('room_type')
        location = request.query_params.get('location')
        price_max = request.query_params.get('price_max')
        
        # Geolocation params
        lat_param = request.query_params.get('lat')
        lon_param = request.query_params.get('lon') or request.query_params.get('lng')
        radius_param = request.query_params.get('radius')
        
        lat = None
        lon = None
        radius = 50.0
        
        if lat_param and lon_param:
            try:
                lat = float(lat_param)
                lon = float(lon_param)
            except ValueError:
                pass
                
        if radius_param:
            try:
                radius = float(radius_param)
            except ValueError:
                pass

        # Fallback backend geocoding if location string is provided but no coordinates
        if lat is None and location:
            cache_key_geo = f"geocode_{location.lower().strip()}"
            coords = cache.get(cache_key_geo)
            if coords:
                lat, lon = coords
            else:
                # Local geocoding import to avoid circular dependencies
                from .models import geocode_location
                lat, lon = geocode_location(location)
                if lat is not None and lon is not None:
                    cache.set(cache_key_geo, (lat, lon), 60 * 60 * 24) # 24 hrs cache
        
        # 2. Pagination params
        try:
            limit = max(1, min(int(request.query_params.get('limit', 50)), 100))
        except ValueError:
            limit = 50
        try:
            offset = max(0, int(request.query_params.get('offset', 0)))
        except ValueError:
            offset = 0

        # 3. Check Redis Cache for public serialized data
        # Round coordinates to 2 decimal places (~1.1km) to make the cache effective
        lat_cache_str = f"{lat:.2f}" if lat is not None else ""
        lon_cache_str = f"{lon:.2f}" if lon is not None else ""
        cache_key = f"listings_unified_{listing_type}_{job_type}_{room_type}_{location}_{price_max}_{lat_cache_str}_{lon_cache_str}_{radius}"
        cached_public_listings = cache.get(cache_key)

        if cached_public_listings is None:
            jobs = JobListing.objects.filter(is_active=True).annotate(type=Value('job', output_field=CharField()))
            rooms = RoomListing.objects.filter(is_active=True).annotate(type=Value('room', output_field=CharField()))

            if listing_type == 'job':
                rooms = RoomListing.objects.none()
            elif listing_type == 'room':
                jobs = JobListing.objects.none()

            if job_type: jobs = jobs.filter(job_type=job_type)
            if room_type: rooms = rooms.filter(room_type=room_type)
            
            # If coordinates are present, calculate distance and filter by radius.
            # Otherwise, use text-based location search.
            if lat is not None and lon is not None:
                from django.db.models.functions import ACos, Cos, Radians, Sin, Greatest, Least
                import math
                
                rad_lat_search = math.radians(lat)
                rad_lon_search = math.radians(lon)
                
                distance_expr = 6371.0 * ACos(
                    Least(
                        Greatest(
                            Cos(Radians(F('latitude'))) * math.cos(rad_lat_search) *
                            Cos(Radians(F('longitude')) - rad_lon_search) +
                            Sin(Radians(F('latitude'))) * math.sin(rad_lat_search),
                            -1.0
                        ),
                        1.0
                    )
                )
                
                # Filter out null coordinates before calculations
                jobs = jobs.filter(latitude__isnull=False, longitude__isnull=False).annotate(distance=distance_expr).filter(distance__lte=radius)
                rooms = rooms.filter(latitude__isnull=False, longitude__isnull=False).annotate(distance=distance_expr).filter(distance__lte=radius)
            elif location:
                jobs = jobs.filter(location__icontains=location)
                rooms = rooms.filter(location__icontains=location)

            if price_max:
                rooms = rooms.filter(price_per_week__lte=price_max)

            # Important: Slice queries FIRST before serializing
            fetch_limit = offset + limit
            
            image_prefetch = Prefetch(
                'images', 
                queryset=ListingImage.objects.all(), 
                to_attr='prefetched_images'
            )
            
            if lat is not None and lon is not None:
                jobs = jobs.select_related('owner').prefetch_related(image_prefetch).order_by('distance')[:fetch_limit]
                rooms = rooms.select_related('owner').prefetch_related(image_prefetch).order_by('distance')[:fetch_limit]
            else:
                jobs = jobs.select_related('owner').prefetch_related(image_prefetch).order_by('-created_at')[:fetch_limit]
                rooms = rooms.select_related('owner').prefetch_related(image_prefetch).order_by('-created_at')[:fetch_limit]

            # We use an empty saved_ids set here so the cached version always has `is_saved: False`
            serializer_context = {'request': request, 'saved_ids': set()}
            
            job_data = JobSerializer(jobs, many=True, context=serializer_context).data
            for j in job_data: j['type'] = 'job'
                
            room_data = RoomSerializer(rooms, many=True, context=serializer_context).data
            for r in room_data: r['type'] = 'room'
                
            all_listings = list(chain(job_data, room_data))
            if lat is not None and lon is not None:
                all_listings.sort(key=lambda x: (x.get('distance') or 0.0, x.get('created_at', '')))
            else:
                all_listings.sort(key=lambda x: x['created_at'], reverse=True)
            
            cached_public_listings = all_listings
            cache.set(cache_key, cached_public_listings, 60 * 5) # Cache for 5 mins

        # 4. Slice to the requested page (offset / limit)
        page_listings = cached_public_listings[offset:offset + limit]

        # 5. Inject user-specific `is_saved` boolean quickly without N+1
        if request.user.is_authenticated and page_listings:
            saved_ids = set(SavedListing.objects.filter(user=request.user).values_list('object_id', flat=True))
            if saved_ids:
                for listing in page_listings:
                    listing['is_saved'] = listing['id'] in saved_ids

        return Response(page_listings)

class MyListingsView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        user = request.user
        jobs = JobListing.objects.filter(owner=user).annotate(type=Value('job', output_field=CharField()))
        rooms = RoomListing.objects.filter(owner=user).annotate(type=Value('room', output_field=CharField()))
        
        # Prefetch images and owner
        image_prefetch = Prefetch(
            'images', 
            queryset=ListingImage.objects.all(), 
            to_attr='prefetched_images'
        )
        # 2. Pagination params
        try:
            limit = max(1, min(int(request.query_params.get('limit', 50)), 100))
        except ValueError:
            limit = 50
        try:
            offset = max(0, int(request.query_params.get('offset', 0)))
        except ValueError:
            offset = 0

        fetch_limit = offset + limit
        jobs = jobs.select_related('owner').prefetch_related(image_prefetch).order_by('-created_at')[:fetch_limit]
        rooms = rooms.select_related('owner').prefetch_related(image_prefetch).order_by('-created_at')[:fetch_limit]

        # Get saved listing IDs
        saved_ids = set(SavedListing.objects.filter(user=user).values_list('object_id', flat=True))
        serializer_context = {'request': request, 'saved_ids': saved_ids}
        
        job_data = JobSerializer(jobs, many=True, context=serializer_context).data
        for j in job_data: j['type'] = 'job'
            
        room_data = RoomSerializer(rooms, many=True, context=serializer_context).data
        for r in room_data: r['type'] = 'room'
            
        all_listings = list(chain(job_data, room_data))
        all_listings.sort(key=lambda x: x['created_at'], reverse=True)
        return Response(all_listings[offset:offset+limit])

from .permissions import IsOwnerOrReadOnly

class JobViewSet(viewsets.ModelViewSet):
    serializer_class = JobSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    def get_throttles(self):
        if self.action == 'create':
            self.throttle_scope = 'listing_create'
            return [ScopedRateThrottle()]
        if self.action == 'apply':
            self.throttle_scope = 'application'
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def get_queryset(self):
        image_prefetch = Prefetch('images', queryset=ListingImage.objects.all(), to_attr='prefetched_images')
        return JobListing.objects.select_related('owner').prefetch_related(image_prefetch).all()

    def get_object(self):
        queryset = self.filter_queryset(self.get_queryset())
        lookup_url_kwarg = self.lookup_url_kwarg or self.lookup_field
        
        # Try finding by ID first, then by slug
        lookup_val = self.kwargs[lookup_url_kwarg]
        
        if lookup_val.isdigit():
            try:
                return queryset.get(pk=lookup_val)
            except (ValueError, JobListing.DoesNotExist):
                pass # Try slug if ID not found
        
        # Safe lookup for slug
        try:
            return queryset.get(slug=lookup_val)
        except (ValueError, JobListing.DoesNotExist):
            # Final fallback to ID just in case it's a non-digit ID (unlikely but safe)
            return queryset.get(pk=lookup_val)

    def perform_create(self, serializer):
        listing = serializer.save(owner=self.request.user, is_active=True)
        images = self.request.FILES.getlist('images')
        if len(images) > MAX_GALLERY_IMAGES:
            raise DRFValidationError({'images': f'Maximum {MAX_GALLERY_IMAGES} images allowed.'})
        for image in images:
            try:
                validate_image_file(image)
            except Exception as e:
                raise DRFValidationError({'images': str(e)})
            ListingImage.objects.create(
                image=image,
                content_type=ContentType.objects.get_for_model(JobListing),
                object_id=listing.id
            )
        notify_users_in_location(listing, 'Job')

    def perform_update(self, serializer):
        listing = serializer.save()
        
        # 1. Handle deletion of removed images
        kept_raw = self.request.data.get('kept_gallery_images')
        if kept_raw is not None:
            import json
            try:
                kept_urls = json.loads(kept_raw)
                cleaned_kept = [url.split('?')[0] for url in kept_urls]
                
                ct = ContentType.objects.get_for_model(JobListing)
                db_images = ListingImage.objects.filter(content_type=ct, object_id=listing.id)
                for db_img in db_images:
                    is_kept = False
                    for url in cleaned_kept:
                        if db_img.image.name in url:
                            is_kept = True
                            break
                    if not is_kept:
                        db_img.delete()
            except Exception as e:
                logger.warning("Error updating job gallery images: %s", e)
                
        # 2. Handle addition of new images
        images = self.request.FILES.getlist('images')
        ct = ContentType.objects.get_for_model(JobListing)
        current_count = ListingImage.objects.filter(content_type=ct, object_id=listing.id).count()
        if current_count + len(images) > MAX_GALLERY_IMAGES:
            raise DRFValidationError({'images': f'Maximum {MAX_GALLERY_IMAGES} images allowed in gallery.'})
            
        for image in images:
            try:
                validate_image_file(image)
            except Exception as e:
                raise DRFValidationError({'images': str(e)})
            ListingImage.objects.create(
                image=image,
                content_type=ct,
                object_id=listing.id
            )

    @action(detail=True, methods=['get', 'delete'], url_path='my-application', permission_classes=[permissions.IsAuthenticated])
    def my_application(self, request, pk=None):
        job = self.get_object()
        try:
            app = JobApplication.objects.get(job=job, applicant=request.user)
        except JobApplication.DoesNotExist:
            return Response({'detail': 'No application found.'}, status=404)
        if request.method == 'DELETE':
            app.delete()
            return Response({'detail': 'Application withdrawn.'}, status=200)
        return Response(_serialize_job_app(app, request, listing_title=job.title, listing_slug=job.slug, listing_id=job.id))

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def apply(self, request, pk=None):
        job = self.get_object()
        user = request.user
        if JobApplication.objects.filter(job=job, applicant=user).exists():
            return Response({'detail': 'You have already applied for this job.'}, status=400)

        application = JobApplication(
            job=job,
            applicant=user,
            cover_letter=request.data.get('cover_letter', '') or '',
            phone=request.data.get('phone', '') or '',
            contact_email=request.data.get('contact_email', '') or '',
            years_experience=request.data.get('years_experience', '') or '',
        )
        # Optional date
        avail = request.data.get('available_start') or None
        if avail:
            application.available_start = avail
        # Optional resume file
        resume = request.FILES.get('resume')
        if resume:
            application.resume = resume
        application.save()
        SeekerProfile.objects.get_or_create(user=user)

        from users.models import Notification
        Notification.objects.create(
            user=job.owner,
            message=f"New application received for {job.title}!",
            target_url=f"/listing/job/{job.slug or job.id}/applications"
        )

        return Response({'detail': 'Successfully applied!'}, status=201)

class MyApplicationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request):
        apps = JobApplication.objects.filter(applicant=request.user).select_related('job').order_by('-applied_at')
        return Response(JobApplicationSerializer(apps, many=True).data)

class MyRoomApplicationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request):
        apps = RoomApplication.objects.filter(applicant=request.user).select_related('room').order_by('-applied_at')
        return Response(RoomApplicationSerializer(apps, many=True).data)

class DashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        # This is a 'Super-Endpoint' to load everything in one network request
        user = request.user
        
        # 1. Profile
        profile_data = {
            'id': user.id,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'display_name': user.display_name,
            'location': user.location,
            'phone_number': user.phone_number,
            'contact_email': user.contact_email,
            'company_name': user.company_name,
            'show_email': user.show_email,
            'show_phone': user.show_phone,
            'is_contact_email_verified': user.is_contact_email_verified,
            'is_staff': user.is_staff
        }
        
        # 2. My Listings (Optimized with prefetching)
        image_prefetch = Prefetch('images', queryset=ListingImage.objects.all(), to_attr='prefetched_images')
        jobs = JobListing.objects.filter(owner=user).prefetch_related(image_prefetch, 'owner').annotate(type=Value('job', output_field=CharField()))
        rooms = RoomListing.objects.filter(owner=user).prefetch_related(image_prefetch, 'owner').annotate(type=Value('room', output_field=CharField()))
        
        saved_ids = set(SavedListing.objects.filter(user=user).values_list('object_id', flat=True))
        context = {'request': request, 'saved_ids': saved_ids}
        
        listings = JobSerializer(jobs, many=True, context=context).data
        for j in listings: j['type'] = 'job'
        room_data = RoomSerializer(rooms, many=True, context=context).data
        for r in room_data: r['type'] = 'room'
        listings.extend(room_data)
        listings.sort(key=lambda x: x['created_at'], reverse=True)
        
        # 3. Applications
        job_apps = JobApplication.objects.filter(applicant=user).select_related('job').order_by('-applied_at')
        room_apps = RoomApplication.objects.filter(applicant=user).select_related('room').order_by('-applied_at')
        
        # 4. Saved Listings
        saved_qs = SavedListing.objects.filter(user=user).order_by('-created_at')
        job_ct = ContentType.objects.get_for_model(JobListing)
        room_ct = ContentType.objects.get_for_model(RoomListing)
        job_ids = [s.object_id for s in saved_qs if s.content_type == job_ct]
        room_ids = [s.object_id for s in saved_qs if s.content_type == room_ct]
        
        saved_jobs = JobListing.objects.filter(id__in=job_ids).select_related('owner').prefetch_related(image_prefetch).annotate(type=Value('job', output_field=CharField()))
        saved_rooms = RoomListing.objects.filter(id__in=room_ids).select_related('owner').prefetch_related(image_prefetch).annotate(type=Value('room', output_field=CharField()))
        
        saved_listings = JobSerializer(saved_jobs, many=True, context=context).data
        for j in saved_listings: j['type'] = 'job'
        saved_room_data = RoomSerializer(saved_rooms, many=True, context=context).data
        for r in saved_room_data: r['type'] = 'room'
        saved_listings.extend(saved_room_data)

        # 5. Chats (Calling our optimized helper logic)
        seeker_suffix = f"_user_{user.id}"
        all_rooms = RoomMessage.objects.filter(
            Q(room_name__contains=seeker_suffix) | 
            Q(room_name__contains=f"_user_")
        ).values_list('room_name', flat=True).distinct()
        
        my_job_ids = list(JobListing.objects.filter(owner=user).values_list('id', flat=True))
        my_job_slugs = list(JobListing.objects.filter(owner=user).values_list('slug', flat=True))
        my_room_ids = list(RoomListing.objects.filter(owner=user).values_list('id', flat=True))
        my_room_slugs = list(RoomListing.objects.filter(owner=user).values_list('slug', flat=True))
        
        final_room_names = []
        listing_info = []
        for room_name in all_rooms:
            try:
                first_under = room_name.find('_')
                last_user_under = room_name.rfind('_user_')
                if first_under == -1 or last_user_under == -1: continue
                l_type = room_name[:first_under]
                l_id = room_name[first_under+1:last_user_under]
                s_id = room_name[last_user_under+6:]
                is_seeker = str(user.id) == str(s_id)
                is_owner = False
                if l_type == 'job':
                    is_owner = (l_id.isdigit() and int(l_id) in my_job_ids) or (l_id in my_job_slugs)
                elif l_type == 'room':
                    is_owner = (l_id.isdigit() and int(l_id) in my_room_ids) or (l_id in my_room_slugs)
                if is_seeker or is_owner:
                    final_room_names.append(room_name)
                    listing_info.append((l_type, l_id))
            except (ValueError, TypeError): continue

        titles_map = {}
        if listing_info:
            j_ids = [info[1] for info in listing_info if info[0] == 'job' and info[1].isdigit()]
            j_slugs = [info[1] for info in listing_info if info[0] == 'job' and not info[1].isdigit()]
            r_ids = [info[1] for info in listing_info if info[0] == 'room' and info[1].isdigit()]
            r_slugs = [info[1] for info in listing_info if info[0] == 'room' and not info[1].isdigit()]
            for j in JobListing.objects.filter(Q(id__in=j_ids) | Q(slug__in=j_slugs)):
                titles_map[f"job_{j.id}"] = j.title
                if j.slug: titles_map[f"job_{j.slug}"] = j.title
            for r in RoomListing.objects.filter(Q(id__in=r_ids) | Q(slug__in=r_slugs)):
                titles_map[f"room_{r.id}"] = r.title
                if r.slug: titles_map[f"room_{r.slug}"] = r.title

        # Optimized bulk fetch for last messages
        last_msg_sq = RoomMessage.objects.filter(
            room_name=models.OuterRef('room_name')
        ).order_by('-timestamp')

        latest_msgs = RoomMessage.objects.filter(room_name__in=final_room_names) \
            .values('room_name') \
            .annotate(
                last_message=models.Subquery(last_msg_sq.values('message')[:1]),
                last_message_time=models.Subquery(last_msg_sq.values('timestamp')[:1]),
                sender=models.Subquery(last_msg_sq.values('sender_name')[:1])
            )

        chats_data = []
        for msg_data in latest_msgs:
            try:
                room_name = msg_data['room_name']
                if msg_data['last_message_time'] is None:
                    continue

                first_under = room_name.find('_')
                last_user_under = room_name.rfind('_user_')
                l_type = room_name[:first_under]
                l_id = room_name[first_under+1:last_user_under]
                title = titles_map.get(f"{l_type}_{l_id}", room_name)

                # Safety check for timestamp
                ts = msg_data['last_message_time']
                if hasattr(ts, 'isoformat'):
                    ts_str = ts.isoformat()
                elif ts:
                    ts_str = str(ts)
                else:
                    ts_str = ""

                chats_data.append({
                    'room_name': room_name,
                    'title': title,
                    'last_message': msg_data['last_message'],
                    'last_message_time': ts_str,
                    'sender': msg_data['sender']
                })
            except Exception as e:
                print(f"Error processing chat room data: {e}")
                continue
                
        if chats_data:
            chats_data.sort(key=lambda x: x.get('last_message_time', ""), reverse=True)
        
        return Response({
            'profile': profile_data,
            'listings': listings,
            'applications': JobApplicationSerializer(job_apps, many=True).data,
            'room_applications': RoomApplicationSerializer(room_apps, many=True).data,
            'saved_listings': saved_listings,
            'chats': chats_data
        })

class ToggleSavedListingView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, type_str, pk):
        try:
            if type_str == 'job':
                if pk.isdigit():
                    listing = JobListing.objects.get(pk=pk)
                else:
                    listing = JobListing.objects.get(slug=pk)
                ct = ContentType.objects.get_for_model(JobListing)
            else:
                if pk.isdigit():
                    listing = RoomListing.objects.get(pk=pk)
                else:
                    listing = RoomListing.objects.get(slug=pk)
                ct = ContentType.objects.get_for_model(RoomListing)
                
            saved, created = SavedListing.objects.get_or_create(
                user=request.user,
                content_type=ct,
                object_id=listing.id
            )
            
            if not created:
                saved.delete()
                return Response({'detail': 'Removed from watchlists'}, status=200)
            return Response({'detail': 'Added to watchlists'}, status=201)
        except (JobListing.DoesNotExist, RoomListing.DoesNotExist):
            return Response({'detail': 'Not found'}, status=404)

class MySavedListingsView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        saved = SavedListing.objects.filter(user=request.user).order_by('-created_at')
        job_ct = ContentType.objects.get_for_model(JobListing)
        room_ct = ContentType.objects.get_for_model(RoomListing)
        
        job_ids = [s.object_id for s in saved if s.content_type == job_ct]
        room_ids = [s.object_id for s in saved if s.content_type == room_ct]
        
        jobs = JobListing.objects.filter(id__in=job_ids).annotate(type=Value('job', output_field=CharField()))
        rooms = RoomListing.objects.filter(id__in=room_ids).annotate(type=Value('room', output_field=CharField()))
        
        # Prefetch images and owner
        image_prefetch = Prefetch(
            'images', 
            queryset=ListingImage.objects.all(), 
            to_attr='prefetched_images'
        )
        jobs = jobs.prefetch_related(image_prefetch, 'owner')
        rooms = rooms.prefetch_related(image_prefetch, 'owner')

        # Since these are already "saved" listings, we know is_saved=True for all
        serializer_context = {'request': request, 'saved_ids': set(job_ids + room_ids)}
        
        job_data = JobSerializer(jobs, many=True, context=serializer_context).data
        for j in job_data: j['type'] = 'job'
            
        room_data = RoomSerializer(rooms, many=True, context=serializer_context).data
        for r in room_data: r['type'] = 'room'
            
        all_listings = list(chain(job_data, room_data))
        return Response(all_listings)

def _resume_url(request, app):
    if not app.resume:
        return None
    try:
        url = app.resume.url
    except (ValueError, AttributeError):
        return None
    if request and url and not url.startswith('http'):
        return request.build_absolute_uri(url)
    return url


def _serialize_job_app(app, request, listing_title=None, listing_slug=None, listing_id=None):
    return {
        'id': app.id,
        'applicant_id': app.applicant.id,
        'applicant_name': app.applicant.display_name,
        'applicant_email': app.applicant.email,
        'applicant_is_verified': getattr(app.applicant, 'is_verified', False),
        'applied_at': app.applied_at.isoformat(),
        'status': app.status,
        'listing_type': 'job',
        'listing_id': listing_id if listing_id is not None else app.job_id,
        'listing_slug': listing_slug if listing_slug is not None else app.job.slug,
        'listing_title': listing_title if listing_title is not None else app.job.title,
        # Application detail fields
        'cover_letter': app.cover_letter or '',
        'resume_url': _resume_url(request, app),
        'phone': app.phone or '',
        'contact_email': app.contact_email or '',
        'years_experience': app.years_experience or '',
        'available_start': app.available_start.isoformat() if app.available_start else None,
    }


def _serialize_room_app(app, request, listing_title=None, listing_slug=None, listing_id=None):
    return {
        'id': app.id,
        'applicant_id': app.applicant.id,
        'applicant_name': app.applicant.display_name,
        'applicant_email': app.applicant.email,
        'applicant_is_verified': getattr(app.applicant, 'is_verified', False),
        'applied_at': app.applied_at.isoformat(),
        'status': app.status,
        'listing_type': 'room',
        'listing_id': listing_id if listing_id is not None else app.room_id,
        'listing_slug': listing_slug if listing_slug is not None else app.room.slug,
        'listing_title': listing_title if listing_title is not None else app.room.title,
        # Application detail fields
        'message': app.message or '',
        'phone': app.phone or '',
        'contact_email': app.contact_email or '',
        'occupation': app.occupation or '',
        'monthly_income': app.monthly_income or '',
        'move_in_date': app.move_in_date.isoformat() if app.move_in_date else None,
    }


class ListingApplicationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            if isinstance(pk, int) or (isinstance(pk, str) and pk.isdigit()):
                job = JobListing.objects.get(id=pk, owner=request.user)
            else:
                job = JobListing.objects.get(slug=pk, owner=request.user)

            apps = JobApplication.objects.filter(job=job).select_related('applicant').order_by('-applied_at')
            return Response([_serialize_job_app(app, request, listing_title=job.title, listing_slug=job.slug, listing_id=job.id) for app in apps])
        except JobListing.DoesNotExist:
            from django.http import Http404
            raise Http404("Job listing not found or you are not the owner")


class RoomApplicationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            if isinstance(pk, int) or (isinstance(pk, str) and pk.isdigit()):
                room = RoomListing.objects.get(id=pk, owner=request.user)
            else:
                room = RoomListing.objects.get(slug=pk, owner=request.user)

            apps = RoomApplication.objects.filter(room=room).select_related('applicant').order_by('-applied_at')
            return Response([_serialize_room_app(app, request, listing_title=room.title, listing_slug=room.slug, listing_id=room.id) for app in apps])
        except RoomListing.DoesNotExist:
            from django.http import Http404
            raise Http404("Room listing not found or you are not the owner")


class ReceivedApplicationsView(APIView):
    """All applications received across every listing the requesting user owns."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        job_apps = (JobApplication.objects
                    .filter(job__owner=user)
                    .select_related('applicant', 'job')
                    .order_by('-applied_at'))
        room_apps = (RoomApplication.objects
                     .filter(room__owner=user)
                     .select_related('applicant', 'room')
                     .order_by('-applied_at'))

        data = [_serialize_job_app(a, request) for a in job_apps]
        data.extend(_serialize_room_app(a, request) for a in room_apps)
        # Sort combined list by applied_at desc
        data.sort(key=lambda x: x.get('applied_at') or '', reverse=True)
        return Response(data)

class UpdateApplicationStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):
        VALID_STATUSES = {'Pending', 'Reviewed', 'Accepted', 'Rejected', 'Withdrawn'}
        new_status = request.data.get('status')
        if new_status not in VALID_STATUSES:
            return Response(
                {'error': f'Invalid status. Must be one of: {", ".join(sorted(VALID_STATUSES))}'},
                status=400,
            )
        try:
            app = JobApplication.objects.get(id=pk, job__owner=request.user)
            app.status = new_status
            app.save()
            return Response({'status': 'updated'})
        except JobApplication.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)

class UpdateRoomApplicationStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):
        VALID_STATUSES = {'Pending', 'Reviewed', 'Accepted', 'Rejected', 'Withdrawn'}
        new_status = request.data.get('status')
        if new_status not in VALID_STATUSES:
            return Response(
                {'error': f'Invalid status. Must be one of: {", ".join(sorted(VALID_STATUSES))}'},
                status=400,
            )
        try:
            app = RoomApplication.objects.get(id=pk, room__owner=request.user)
            app.status = new_status
            app.save()
            return Response({'status': 'updated'})
        except RoomApplication.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)

class RoomViewSet(viewsets.ModelViewSet):
    serializer_class = RoomSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    def get_throttles(self):
        if self.action == 'create':
            self.throttle_scope = 'listing_create'
            return [ScopedRateThrottle()]
        if self.action == 'apply':
            self.throttle_scope = 'application'
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def get_queryset(self):
        image_prefetch = Prefetch('images', queryset=ListingImage.objects.all(), to_attr='prefetched_images')
        return RoomListing.objects.select_related('owner').prefetch_related(image_prefetch).all()

    def get_object(self):
        queryset = self.filter_queryset(self.get_queryset())
        lookup_url_kwarg = self.lookup_url_kwarg or self.lookup_field
        
        # Try finding by ID first, then by slug
        lookup_val = self.kwargs[lookup_url_kwarg]
        
        if lookup_val.isdigit():
            try:
                return queryset.get(pk=lookup_val)
            except (ValueError, RoomListing.DoesNotExist):
                pass # Try slug if ID not found
        
        # Safe lookup for slug
        try:
            return queryset.get(slug=lookup_val)
        except (ValueError, RoomListing.DoesNotExist):
            # Final fallback to ID just in case it's a non-digit ID (unlikely but safe)
            return queryset.get(pk=lookup_val)

    def perform_create(self, serializer):
        listing = serializer.save(owner=self.request.user, is_active=True)
        images = self.request.FILES.getlist('images')
        if len(images) > MAX_GALLERY_IMAGES:
            raise DRFValidationError({'images': f'Maximum {MAX_GALLERY_IMAGES} images allowed.'})
        for image in images:
            try:
                validate_image_file(image)
            except Exception as e:
                raise DRFValidationError({'images': str(e)})
            ListingImage.objects.create(
                image=image,
                content_type=ContentType.objects.get_for_model(RoomListing),
                object_id=listing.id
            )
        notify_users_in_location(listing, 'Room')

    def perform_update(self, serializer):
        listing = serializer.save()
        
        # 1. Handle deletion of removed images
        kept_raw = self.request.data.get('kept_gallery_images')
        if kept_raw is not None:
            import json
            try:
                kept_urls = json.loads(kept_raw)
                cleaned_kept = [url.split('?')[0] for url in kept_urls]
                
                ct = ContentType.objects.get_for_model(RoomListing)
                db_images = ListingImage.objects.filter(content_type=ct, object_id=listing.id)
                for db_img in db_images:
                    is_kept = False
                    for url in cleaned_kept:
                        if db_img.image.name in url:
                            is_kept = True
                            break
                    if not is_kept:
                        db_img.delete()
            except Exception as e:
                logger.warning("Error updating room gallery images: %s", e)
                
        # 2. Handle addition of new images
        images = self.request.FILES.getlist('images')
        ct = ContentType.objects.get_for_model(RoomListing)
        current_count = ListingImage.objects.filter(content_type=ct, object_id=listing.id).count()
        if current_count + len(images) > MAX_GALLERY_IMAGES:
            raise DRFValidationError({'images': f'Maximum {MAX_GALLERY_IMAGES} images allowed in gallery.'})
            
        for image in images:
            try:
                validate_image_file(image)
            except Exception as e:
                raise DRFValidationError({'images': str(e)})
            ListingImage.objects.create(
                image=image,
                content_type=ct,
                object_id=listing.id
            )

    @action(detail=True, methods=['get', 'delete'], url_path='my-application', permission_classes=[permissions.IsAuthenticated])
    def my_application(self, request, pk=None):
        room = self.get_object()
        try:
            app = RoomApplication.objects.get(room=room, applicant=request.user)
        except RoomApplication.DoesNotExist:
            return Response({'detail': 'No application found.'}, status=404)
        if request.method == 'DELETE':
            app.delete()
            return Response({'detail': 'Application withdrawn.'}, status=200)
        return Response(_serialize_room_app(app, request, listing_title=room.title, listing_slug=room.slug, listing_id=room.id))

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def apply(self, request, pk=None):
        room = self.get_object()
        user = request.user
        if RoomApplication.objects.filter(room=room, applicant=user).exists():
            return Response({'detail': 'You have already applied for this room.'}, status=400)

        application = RoomApplication(
            room=room,
            applicant=user,
            message=request.data.get('message', '') or '',
            phone=request.data.get('phone', '') or '',
            contact_email=request.data.get('contact_email', '') or '',
            occupation=request.data.get('occupation', '') or '',
            monthly_income=request.data.get('monthly_income', '') or '',
        )
        move_in = request.data.get('move_in_date') or None
        if move_in:
            application.move_in_date = move_in
        application.save()
        SeekerProfile.objects.get_or_create(user=user)

        from users.models import Notification
        Notification.objects.create(
            user=room.owner,
            message=f"New application received for your room: {room.title}!",
            target_url=f"/listing/room/{room.slug or room.id}/applications"
        )

        return Response({'detail': 'Successfully applied!'}, status=201)

class ExportListingsView(APIView):
    # Restricted to staff — bulk listing export is a data-exfiltration risk if public.
    # Removed from the public UI; kept available for admin reporting via Django admin / curl with staff token.
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="listings_export.csv"'
        
        writer = csv.writer(response)
        writer.writerow(['Type', 'Title', 'Location', 'Created At'])
        
        jobs = JobListing.objects.filter(is_active=True)
        for job in jobs:
            writer.writerow(['Job', job.title, job.location, job.created_at.strftime("%Y-%m-%d")])
            
        rooms = RoomListing.objects.filter(is_active=True)
        for room in rooms:
            writer.writerow(['Room', room.title, room.location, room.created_at.strftime("%Y-%m-%d")])
            
        return response
