from rest_framework import generics, permissions
from .models import Message, SeekerProfile, CustomUser, RoomMessage
from .serializers import UserSerializer
from users.serializers_msg import MessageSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from listings.models import JobListing, RoomListing
from .models import Notification
from django.conf import settings
from django.db import models

class RegisterView(generics.CreateAPIView):
    queryset = CustomUser.objects.all()
    serializer_class = UserSerializer

class MessageCreateView(generics.CreateAPIView):
    queryset = Message.objects.all()
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        SeekerProfile.objects.get_or_create(user=self.request.user)
        serializer.save(sender=self.request.user)

class RoomHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, room_name):
        # 1. Staff bypass
        if request.user.is_staff:
            messages = RoomMessage.objects.filter(room_name__contains=room_name).order_by('timestamp')
            return Response([
                {
                    'sender': msg.sender_name,
                    'message': msg.message,
                    'timestamp': msg.timestamp.isoformat()
                } for msg in messages
            ])

        # 2. Parse room name (e.g., job_kitchen-58f16075_user_5 or title--job_kitchen-58f16075_user_5)
        technical_name = room_name.split('--')[-1]
        
        try:
            # Expected format: <type>_<id_or_slug>_user_<seeker_id>
            first_under = technical_name.find('_')
            last_user_under = technical_name.rfind('_user_')
            
            if first_under == -1 or last_user_under == -1:
                return Response({'error': 'Invalid room format'}, status=400)
                
            listing_type = technical_name[:first_under]
            listing_id = technical_name[first_under+1:last_user_under]
            seeker_id = technical_name[last_user_under+6:]
        except:
            return Response({'error': 'Invalid room format'}, status=400)

        # 3. Check permissions
        is_seeker = str(request.user.id) == str(seeker_id)
        is_owner = False
        try:
            if listing_type == 'job':
                if listing_id.isdigit():
                    is_owner = JobListing.objects.get(id=int(listing_id)).owner == request.user
                else:
                    is_owner = JobListing.objects.get(slug=listing_id).owner == request.user
            elif listing_type == 'room':
                if listing_id.isdigit():
                    is_owner = RoomListing.objects.get(id=int(listing_id)).owner == request.user
                else:
                    is_owner = RoomListing.objects.get(slug=listing_id).owner == request.user
        except:
            pass

        if not (is_seeker or is_owner):
            return Response({'error': 'You do not have permission to view this chat'}, status=403)

        # 4. Fetch messages (flexible match to catch both pretty and technical names)
        messages = RoomMessage.objects.filter(
            models.Q(room_name=room_name) | models.Q(room_name=technical_name)
        ).order_by('timestamp')
        
        return Response([
            {
                'sender': msg.sender_name,
                'message': msg.message,
                'timestamp': msg.timestamp.isoformat()
            } for msg in messages
        ])

class MyChatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        # 1. Rooms where I am the seeker (ends with _user_MYID)
        seeker_suffix = f"_user_{request.user.id}"
        seeker_rooms = RoomMessage.objects.filter(room_name__contains=seeker_suffix).values_list('room_name', flat=True).distinct()
        
        # 2. Rooms where I am the owner
        # We find rooms starting with job_X or room_X where I am the owner
        my_jobs = JobListing.objects.filter(owner=request.user)
        my_rooms = RoomListing.objects.filter(owner=request.user)
        
        owner_listing_prefixes = []
        for j in my_jobs:
            owner_listing_prefixes.append(f"job_{j.id}_")
            if j.slug:
                owner_listing_prefixes.append(f"job_{j.slug}_")
        for r in my_rooms:
            owner_listing_prefixes.append(f"room_{r.id}_")
            if r.slug:
                owner_listing_prefixes.append(f"room_{r.slug}_")
            
        # This is a bit heavy but efficient enough for now
        # Better: find all unique room names and filter them in Python or use __startswith in a Q object
        from django.db.models import Q
        query = Q()
        for p in owner_listing_prefixes:
            query |= Q(room_name__startswith=p)
            
        owner_rooms = []
        if owner_listing_prefixes:
            owner_rooms = RoomMessage.objects.filter(query).values_list('room_name', flat=True).distinct()
            
        all_room_names = set(list(seeker_rooms) + list(owner_rooms))
            
        chats_data = []
        for room_name in all_room_names:
            last_msg = RoomMessage.objects.filter(room_name=room_name).order_by('-timestamp').first()
            if not last_msg:
                continue
                
            title = room_name
            try:
                # expected: type_id_user_seekerid
                first_under = room_name.find('_')
                last_user_under = room_name.rfind('_user_')
                
                listing_type = room_name[:first_under]
                listing_id = room_name[first_under+1:last_user_under]
                
                if listing_type == 'job':
                    if listing_id.isdigit():
                        title = JobListing.objects.get(id=int(listing_id)).title
                    else:
                        title = JobListing.objects.get(slug=listing_id).title
                elif listing_type == 'room':
                    if listing_id.isdigit():
                        title = RoomListing.objects.get(id=int(listing_id)).title
                    else:
                        title = RoomListing.objects.get(slug=listing_id).title
            except:
                pass
            
            # If I am owner, show seeker's name in title? 
            # Or just keep listing title.
                    
            chats_data.append({
                'room_name': room_name,
                'title': title,
                'last_message': last_msg.message,
                'last_message_time': last_msg.timestamp.isoformat(),
                'sender': last_msg.sender_name
            })
            
        chats_data.sort(key=lambda x: x['last_message_time'], reverse=True)
        return Response(chats_data)

from django.core.mail import send_mail
from django.utils.http import urlsafe_base64_encode
from django.utils.encoding import force_bytes
from django.contrib.auth.tokens import default_token_generator
from django.template.loader import render_to_string

class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        return Response({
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
        })

    def put(self, request):
        user = request.user
        old_contact_email = user.contact_email
        
        user.first_name = request.data.get('first_name', user.first_name)
        user.last_name = request.data.get('last_name', user.last_name)
        user.display_name = request.data.get('display_name', user.display_name)
        user.location = request.data.get('location', user.location)
        user.phone_number = request.data.get('phone_number', user.phone_number)
        user.contact_email = request.data.get('contact_email', user.contact_email)
        user.company_name = request.data.get('company_name', user.company_name)
        user.show_email = request.data.get('show_email', user.show_email)
        user.show_phone = request.data.get('show_phone', user.show_phone)
        
        print(f"Profile update request for {user.email}: {request.data}")
        
        # If contact email changed or is unverified, send/resend email
        if user.contact_email and (user.contact_email != old_contact_email or not user.is_contact_email_verified):
            if user.contact_email != old_contact_email:
                user.is_contact_email_verified = False
            self.send_verification_email(user)
            
        user.save()
        return Response({'status': 'Profile updated', 'is_contact_email_verified': user.is_contact_email_verified})

    def send_verification_email(self, user):
        token = default_token_generator.make_token(user)
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        
        # We'll use a specific verification link
        verify_url = f"https://settleau.com/verify-email?uidb64={uid}&token={token}"
        
        subject = "Verify your contact email - SettleAU"
        
        ctx = {'verify_url': verify_url}
        html_content = render_to_string('registration/verify_email.html', ctx)
        text_content = f"Please click the link below to verify your contact email:\n\n{verify_url}"
        
        try:
            from_email = settings.DEFAULT_FROM_EMAIL
            print(f"Attempting to send verification email to: {user.contact_email} from {from_email}")
            sent = send_mail(
                subject, 
                text_content, 
                from_email, 
                [user.contact_email],
                html_message=html_content,
                fail_silently=False
            )
            print(f"Email send status: {'Success' if sent else 'Failed (0 emails sent)'}")
        except Exception as e:
            print(f"CRITICAL: Failed to send verification email: {e}")
            import traceback
            traceback.print_exc()

class VerifyContactEmailView(APIView):
    def get(self, request):
        uidb64 = request.query_params.get('uidb64')
        token = request.query_params.get('token')
        
        try:
            from django.utils.http import urlsafe_base64_decode
            from django.utils.encoding import force_str
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = CustomUser.objects.get(pk=uid)
            
            if default_token_generator.check_token(user, token):
                user.is_contact_email_verified = True
                user.save()
                return Response({'status': 'Email verified successfully'})
            else:
                return Response({'error': 'Invalid or expired token'}, status=400)
        except Exception as e:
            return Response({'error': str(e)}, status=400)

class NotificationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        notifications = Notification.objects.filter(user=request.user, is_read=False)
        return Response([
            {
                'id': n.id,
                'message': n.message,
                'target_url': n.target_url,
                'created_at': n.created_at.isoformat()
            } for n in notifications
        ])

    def post(self, request, pk=None):
        if pk is None:
            return Response({'error': 'ID is required'}, status=400)
        try:
            n = Notification.objects.get(id=pk, user=request.user)
            n.is_read = True
            n.save()
            return Response({'status': 'Marked as read'})
        except:
            return Response({'error': 'Not found'}, status=404)
class ContactView(APIView):
    def post(self, request):
        name = request.data.get('name')
        email = request.data.get('email')
        subject = request.data.get('subject')
        message = request.data.get('message')
        
        if not all([name, email, subject, message]):
            return Response({'error': 'All fields are required'}, status=400)
            
        full_message = f"New Contact Form Submission from SettleAU\n\nName: {name}\nEmail: {email}\nSubject: {subject}\n\nMessage:\n{message}"
        
        try:
            send_mail(
                f"SettleAU Contact: {subject}",
                full_message,
                settings.DEFAULT_FROM_EMAIL,
                [settings.DEFAULT_FROM_EMAIL], # Send to admin
                fail_silently=False,
            )
            return Response({'status': 'Message sent successfully'})
        except Exception as e:
            print(f"Error sending contact email: {e}")
            return Response({'error': 'Failed to send message'}, status=500)

