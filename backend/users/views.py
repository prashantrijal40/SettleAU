from rest_framework import generics, permissions
from rest_framework.throttling import ScopedRateThrottle
from .models import Message, SeekerProfile, CustomUser, RoomMessage, FeedPost, FeedLike, FeedComment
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
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'register'

class MessageCreateView(generics.CreateAPIView):
    queryset = Message.objects.all()
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        SeekerProfile.objects.get_or_create(user=self.request.user)
        serializer.save(sender=self.request.user)

class RoomHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def _resolve_room(self, request, room_name):
        """Returns (technical_name, error_response). error_response is None on success."""
        technical_name = room_name.split('--')[-1]
        first_under = technical_name.find('_')
        last_user_under = technical_name.rfind('_user_')
        if first_under == -1 or last_user_under == -1:
            return None, Response({'error': 'Invalid room format'}, status=400)

        listing_type = technical_name[:first_under]
        listing_id = technical_name[first_under+1:last_user_under]
        seeker_id = technical_name[last_user_under+6:]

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
        except (ValueError, JobListing.DoesNotExist, RoomListing.DoesNotExist):
            pass

        if not (is_seeker or is_owner):
            return None, Response({'error': 'You do not have permission to view this chat'}, status=403)
        return technical_name, None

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

        technical_name, err = self._resolve_room(request, room_name)
        if err is not None:
            return err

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

    def delete(self, request, room_name):
        if request.user.is_staff:
            technical_name = room_name.split('--')[-1]
        else:
            technical_name, err = self._resolve_room(request, room_name)
            if err is not None:
                return err

        deleted, _ = RoomMessage.objects.filter(
            models.Q(room_name=room_name) | models.Q(room_name=technical_name)
        ).delete()
        return Response({'deleted': deleted}, status=200)

class MyChatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        seeker_suffix = f"_user_{user.id}"
        
        # 1. Efficiently find all room names involving the user
        all_rooms = RoomMessage.objects.filter(
            models.Q(room_name__contains=seeker_suffix) | 
            models.Q(room_name__contains=f"_user_") # Catch rooms user owns (filter later)
        ).order_by().values_list('room_name', flat=True).distinct()
        
        # 2. Filter rooms to only those the user owns or is seeker in
        my_job_ids = list(JobListing.objects.filter(owner=user).values_list('id', flat=True))
        my_job_slugs = list(JobListing.objects.filter(owner=user).values_list('slug', flat=True))
        my_room_ids = list(RoomListing.objects.filter(owner=user).values_list('id', flat=True))
        my_room_slugs = list(RoomListing.objects.filter(owner=user).values_list('slug', flat=True))
        
        final_room_names = []
        listing_info = [] # List of (type, id_or_slug)
        
        for room_name in set(all_rooms):
            # Format: type_id_user_seekerid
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
            except (ValueError, TypeError):
                continue

        if not final_room_names:
            return Response([])

        # 3. Bulk fetch listing titles
        job_ids = [info[1] for info in listing_info if info[0] == 'job' and info[1].isdigit()]
        job_slugs = [info[1] for info in listing_info if info[0] == 'job' and not info[1].isdigit()]
        room_ids = [info[1] for info in listing_info if info[0] == 'room' and info[1].isdigit()]
        room_slugs = [info[1] for info in listing_info if info[0] == 'room' and not info[1].isdigit()]
        
        titles_map = {}
        for j in JobListing.objects.filter(models.Q(id__in=job_ids) | models.Q(slug__in=job_slugs)):
            titles_map[f"job_{j.id}"] = j.title
            if j.slug: titles_map[f"job_{j.slug}"] = j.title
        for r in RoomListing.objects.filter(models.Q(id__in=room_ids) | models.Q(slug__in=room_slugs)):
            titles_map[f"room_{r.id}"] = r.title
            if r.slug: titles_map[f"room_{r.slug}"] = r.title

        # 4. Fetch last messages in bulk using Subquery to avoid N+1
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
            room_name = msg_data['room_name']
            if msg_data['last_message_time'] is None:
                continue

            # Identify the listing key for title lookup
            first_under = room_name.find('_')
            last_user_under = room_name.rfind('_user_')
            l_type = room_name[:first_under]
            l_id = room_name[first_under+1:last_user_under]

            title = titles_map.get(f"{l_type}_{l_id}", room_name)

            # Ensure timestamp is ISO formatted string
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
            
        chats_data.sort(key=lambda x: x['last_message_time'], reverse=True)
        return Response(chats_data)

from django.core.mail import send_mail
from .tasks import send_email_task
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
            print(f"Queueing verification email to: {user.contact_email} from {from_email}")
            send_email_task.delay(
                subject=subject, 
                message=text_content, 
                recipient_list=[user.contact_email],
                from_email=from_email,
                html_message=html_content
            )
            print(f"Email queued successfully")
        except Exception as e:
            print(f"CRITICAL: Failed to send verification email: {e}")
            import traceback
            traceback.print_exc()

class VerifyContactEmailView(APIView):
    permission_classes = [permissions.AllowAny]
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
            import logging
            logging.getLogger(__name__).warning('Email verification failed: %s', e)
            return Response({'error': 'Invalid or expired verification link.'}, status=400)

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
        except Notification.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)

class ContactView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'contact'
    def post(self, request):
        name = request.data.get('name')
        email = request.data.get('email')
        subject = request.data.get('subject')
        message = request.data.get('message')
        
        if not all([name, email, subject, message]):
            return Response({'error': 'All fields are required'}, status=400)
            
        full_message = f"New Contact Form Submission from SettleAU\n\nName: {name}\nEmail: {email}\nSubject: {subject}\n\nMessage:\n{message}"
        
        try:
            send_email_task.delay(
                subject=f"SettleAU Contact: {subject}",
                message=full_message,
                recipient_list=[settings.DEFAULT_FROM_EMAIL], # Send to admin
                from_email=settings.DEFAULT_FROM_EMAIL
            )
            return Response({'status': 'Message sent successfully'})
        except Exception as e:
            print(f"Error sending contact email: {e}")
            return Response({'error': 'Failed to send message'}, status=500)


# ============== Community Feed ==============

def _abs_image_url(request, file_field):
    if not file_field:
        return None
    try:
        url = file_field.url
    except (ValueError, AttributeError):
        return None
    if request and url and not url.startswith('http'):
        return request.build_absolute_uri(url)
    return url


def _serialize_feed_post(post, request, user):
    likes_list = post.likes.all()
    comments_list = post.comments.all()
    likes_count = len(likes_list)
    comments_count = len(comments_list)
    liked_by_me = bool(user and user.is_authenticated and any(like.user_id == user.id for like in likes_list))
    return {
        'id': post.id,
        'content': post.content,
        'image_url': _abs_image_url(request, post.image),
        'created_at': post.created_at.isoformat(),
        'author_id': post.author_id,
        'author_name': post.author.display_name or post.author.email.split('@')[0],
        'author_is_verified': getattr(post.author, 'is_verified', False),
        'likes_count': likes_count,
        'comments_count': comments_count,
        'liked_by_me': liked_by_me,
        'is_mine': bool(user and user.is_authenticated and post.author_id == user.id),
    }


def _serialize_feed_comment(comment, user):
    return {
        'id': comment.id,
        'content': comment.content,
        'created_at': comment.created_at.isoformat(),
        'author_id': comment.author_id,
        'author_name': comment.author.display_name or comment.author.email.split('@')[0],
        'author_is_verified': getattr(comment.author, 'is_verified', False),
        'is_mine': bool(user and user.is_authenticated and comment.author_id == user.id),
    }


class FeedListCreateView(APIView):
    """GET: paginated feed. POST: create a new post.

    Dev gate: feed is restricted to staff while we iterate. Non-staff users see
    the "coming soon" UI on the frontend; even direct API calls return 403.
    """
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        try:
            limit = max(1, min(int(request.GET.get('limit', 20)), 100))
        except (TypeError, ValueError):
            limit = 20
        try:
            offset = max(0, int(request.GET.get('offset', 0)))
        except (TypeError, ValueError):
            offset = 0

        qs = (FeedPost.objects
              .select_related('author')
              .prefetch_related('likes', 'comments')
              .order_by('-created_at'))
        total = qs.count()
        posts = qs[offset:offset + limit]
        user = request.user if request.user.is_authenticated else None
        return Response({
            'total': total,
            'limit': limit,
            'offset': offset,
            'results': [_serialize_feed_post(p, request, user) for p in posts],
        })

    def post(self, request):
        content = (request.data.get('content') or '').strip()
        if not content and 'image' not in request.FILES:
            return Response({'error': 'Post must have text or an image.'}, status=400)
        if len(content) > 4000:
            return Response({'error': 'Post is too long (max 4000 characters).'}, status=400)
        post = FeedPost.objects.create(
            author=request.user,
            content=content,
            image=request.FILES.get('image'),
        )
        return Response(_serialize_feed_post(post, request, request.user), status=201)


class FeedPostDetailView(APIView):
    """DELETE: only the author can delete their own post."""
    permission_classes = [permissions.IsAdminUser]

    def delete(self, request, pk):
        try:
            post = FeedPost.objects.get(pk=pk)
        except FeedPost.DoesNotExist:
            return Response({'error': 'Post not found'}, status=404)
        if post.author_id != request.user.id and not request.user.is_staff:
            return Response({'error': 'Not allowed'}, status=403)
        post.delete()
        return Response({'status': 'deleted'}, status=200)


class FeedLikeToggleView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, pk):
        try:
            post = FeedPost.objects.get(pk=pk)
        except FeedPost.DoesNotExist:
            return Response({'error': 'Post not found'}, status=404)
        like, created = FeedLike.objects.get_or_create(user=request.user, post=post)
        if not created:
            like.delete()
            liked = False
        else:
            liked = True
        return Response({
            'liked': liked,
            'likes_count': post.likes.count(),
        })


class FeedCommentListCreateView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request, pk):
        try:
            post = FeedPost.objects.get(pk=pk)
        except FeedPost.DoesNotExist:
            return Response({'error': 'Post not found'}, status=404)
        comments = post.comments.select_related('author').all()
        user = request.user if request.user.is_authenticated else None
        return Response([_serialize_feed_comment(c, user) for c in comments])

    def post(self, request, pk):
        try:
            post = FeedPost.objects.get(pk=pk)
        except FeedPost.DoesNotExist:
            return Response({'error': 'Post not found'}, status=404)
        content = (request.data.get('content') or '').strip()
        if not content:
            return Response({'error': 'Comment cannot be empty.'}, status=400)
        if len(content) > 1000:
            return Response({'error': 'Comment is too long (max 1000 characters).'}, status=400)
        comment = FeedComment.objects.create(post=post, author=request.user, content=content)
        return Response(_serialize_feed_comment(comment, request.user), status=201)


class FeedCommentDetailView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def delete(self, request, pk):
        try:
            comment = FeedComment.objects.get(pk=pk)
        except FeedComment.DoesNotExist:
            return Response({'error': 'Comment not found'}, status=404)
        if comment.author_id != request.user.id and not request.user.is_staff:
            return Response({'error': 'Not allowed'}, status=403)
        comment.delete()
        return Response({'status': 'deleted'}, status=200)

