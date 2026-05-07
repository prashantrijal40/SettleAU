from django.http import HttpResponse
import csv
from rest_framework import viewsets, permissions
from rest_framework.decorators import action
from rest_framework.views import APIView
from rest_framework.response import Response
from itertools import chain
from django.db.models import Value, CharField
from django.contrib.contenttypes.models import ContentType
from .models import JobListing, RoomListing, ListingImage, JobApplication, RoomApplication, SavedListing
from .serializers import JobSerializer, RoomSerializer, JobApplicationSerializer, RoomApplicationSerializer, SavedListingSerializer
from users.models import SeekerProfile, Notification, CustomUser

def notify_users_in_location(listing, type_str):
    if listing.location:
        users = CustomUser.objects.filter(location__icontains=listing.location).exclude(id=listing.owner.id)
        notifications = [
            Notification(user=u, message=f"New {type_str} posted near you: {listing.title}", target_url=f"/listing/{type_str.lower()}/{listing.slug or listing.id}")
            for u in users
        ]
        Notification.objects.bulk_create(notifications)

class UnifiedListingView(APIView):
    def get(self, request):
        jobs = JobListing.objects.filter(is_active=True).annotate(type=Value('job', output_field=CharField()))
        rooms = RoomListing.objects.filter(is_active=True).annotate(type=Value('room', output_field=CharField()))
        
        # Advanced filtering
        job_type = request.query_params.get('job_type')
        room_type = request.query_params.get('room_type')
        location = request.query_params.get('location')
        price_max = request.query_params.get('price_max')

        if job_type: jobs = jobs.filter(job_type=job_type)
        if room_type: rooms = rooms.filter(room_type=room_type)
        if location:
            jobs = jobs.filter(location__icontains=location)
            rooms = rooms.filter(location__icontains=location)
        if price_max:
            rooms = rooms.filter(price_per_week__lte=price_max)
            
        job_data = JobSerializer(jobs, many=True, context={'request': request}).data
        for j in job_data: j['type'] = 'job'
            
        room_data = RoomSerializer(rooms, many=True, context={'request': request}).data
        for r in room_data: r['type'] = 'room'
            
        all_listings = list(chain(job_data, room_data))
        all_listings.sort(key=lambda x: x['created_at'], reverse=True)
        return Response(all_listings)

class MyListingsView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        user = request.user
        jobs = JobListing.objects.filter(owner=user).annotate(type=Value('job', output_field=CharField()))
        rooms = RoomListing.objects.filter(owner=user).annotate(type=Value('room', output_field=CharField()))
        
        job_data = JobSerializer(jobs, many=True, context={'request': request}).data
        for j in job_data: j['type'] = 'job'
            
        room_data = RoomSerializer(rooms, many=True, context={'request': request}).data
        for r in room_data: r['type'] = 'room'
            
        all_listings = list(chain(job_data, room_data))
        all_listings.sort(key=lambda x: x['created_at'], reverse=True)
        return Response(all_listings)

from .permissions import IsOwnerOrReadOnly

class JobViewSet(viewsets.ModelViewSet):
    queryset = JobListing.objects.all()
    serializer_class = JobSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    def get_object(self):
        queryset = self.filter_queryset(self.get_queryset())
        lookup_url_kwarg = self.lookup_url_kwarg or self.lookup_field
        
        # Try finding by ID first, then by slug
        lookup_val = self.kwargs[lookup_url_kwarg]
        
        if lookup_val.isdigit():
            try:
                return queryset.get(pk=lookup_val)
            except:
                pass # Try slug if ID not found
        
        # Safe lookup for slug
        try:
            return queryset.get(slug=lookup_val)
        except:
            # Final fallback to ID just in case it's a non-digit ID (unlikely but safe)
            return queryset.get(pk=lookup_val)

    def perform_create(self, serializer):
        listing = serializer.save(owner=self.request.user, is_active=True)
        images = self.request.FILES.getlist('images')
        for image in images:
            ListingImage.objects.create(
                image=image,
                content_type=ContentType.objects.get_for_model(JobListing),
                object_id=listing.id
            )
        notify_users_in_location(listing, 'Job')

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def apply(self, request, pk=None):
        job = self.get_object()
        user = request.user
        if JobApplication.objects.filter(job=job, applicant=user).exists():
            return Response({'detail': 'You have already applied for this job.'}, status=400)
        
        JobApplication.objects.create(job=job, applicant=user)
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
        apps = JobApplication.objects.filter(applicant=request.user).order_by('-applied_at')
        return Response(JobApplicationSerializer(apps, many=True).data)

class MyRoomApplicationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request):
        apps = RoomApplication.objects.filter(applicant=request.user).order_by('-applied_at')
        return Response(RoomApplicationSerializer(apps, many=True).data)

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
        
        job_data = JobSerializer(jobs, many=True, context={'request': request}).data
        for j in job_data: j['type'] = 'job'
            
        room_data = RoomSerializer(rooms, many=True, context={'request': request}).data
        for r in room_data: r['type'] = 'room'
            
        all_listings = list(chain(job_data, room_data))
        return Response(all_listings)

class ListingApplicationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request, pk):
        try:
            # pk could be id (int) or slug (str)
            if isinstance(pk, int) or (isinstance(pk, str) and pk.isdigit()):
                job = JobListing.objects.get(id=pk, owner=request.user)
            else:
                job = JobListing.objects.get(slug=pk, owner=request.user)
                
            apps = JobApplication.objects.filter(job=job).order_by('-applied_at')
            data = []
            for app in apps:
                data.append({
                    'id': app.id,
                    'applicant_id': app.applicant.id,
                    'applicant_name': app.applicant.display_name,
                    'applicant_email': app.applicant.email,
                    'applied_at': app.applied_at.isoformat(),
                    'status': app.status,
                    'listing_title': job.title
                })
            return Response(data)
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
                
            apps = RoomApplication.objects.filter(room=room).order_by('-applied_at')
            data = []
            for app in apps:
                data.append({
                    'id': app.id,
                    'applicant_id': app.applicant.id,
                    'applicant_name': app.applicant.display_name,
                    'applicant_email': app.applicant.email,
                    'applied_at': app.applied_at.isoformat(),
                    'status': app.status,
                    'listing_title': room.title
                })
            return Response(data)
        except RoomListing.DoesNotExist:
            from django.http import Http404
            raise Http404("Room listing not found or you are not the owner")

class UpdateApplicationStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):
        try:
            app = JobApplication.objects.get(id=pk, job__owner=request.user)
            app.status = request.data.get('status')
            app.save()
            return Response({'status': 'updated'})
        except JobApplication.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)

class UpdateRoomApplicationStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):
        try:
            app = RoomApplication.objects.get(id=pk, room__owner=request.user)
            app.status = request.data.get('status')
            app.save()
            return Response({'status': 'updated'})
        except RoomApplication.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)

class RoomViewSet(viewsets.ModelViewSet):
    queryset = RoomListing.objects.all()
    serializer_class = RoomSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    def get_object(self):
        queryset = self.filter_queryset(self.get_queryset())
        lookup_url_kwarg = self.lookup_url_kwarg or self.lookup_field
        
        # Try finding by ID first, then by slug
        lookup_val = self.kwargs[lookup_url_kwarg]
        
        if lookup_val.isdigit():
            try:
                return queryset.get(pk=lookup_val)
            except:
                pass # Try slug if ID not found
        
        # Safe lookup for slug
        try:
            return queryset.get(slug=lookup_val)
        except:
            # Final fallback to ID just in case it's a non-digit ID (unlikely but safe)
            return queryset.get(pk=lookup_val)

    def perform_create(self, serializer):
        listing = serializer.save(owner=self.request.user, is_active=True)
        images = self.request.FILES.getlist('images')
        for image in images:
            ListingImage.objects.create(
                image=image,
                content_type=ContentType.objects.get_for_model(RoomListing),
                object_id=listing.id
            )
        notify_users_in_location(listing, 'Room')

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def apply(self, request, pk=None):
        room = self.get_object()
        user = request.user
        if RoomApplication.objects.filter(room=room, applicant=user).exists():
            return Response({'detail': 'You have already applied for this room.'}, status=400)
        
        RoomApplication.objects.create(room=room, applicant=user)
        SeekerProfile.objects.get_or_create(user=user)
        
        from users.models import Notification
        Notification.objects.create(
            user=room.owner,
            message=f"New application received for your room: {room.title}!",
            target_url=f"/listing/room/{room.slug or room.id}/applications"
        )
        
        return Response({'detail': 'Successfully applied!'}, status=201)

class ExportListingsView(APIView):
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
