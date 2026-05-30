import logging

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
from django.db.models import Count, Q
from django.utils import timezone
from django.utils.text import slugify
from datetime import timedelta
import re
from .models import FeedPostImage, FeedPostReport, Hashtag, FeedBookmark

logger = logging.getLogger(__name__)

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

def resolve_and_authorize_room(request, room_name):
    """
    Validates room_name format and verifies request.user is authorized.
    Returns (technical_name, error_response).
    error_response is None on success.
    """
    technical_name = room_name.split('--')[-1]
    first_under = technical_name.find('_')
    last_user_under = technical_name.rfind('_user_')
    if first_under == -1 or last_user_under == -1 or last_user_under < first_under:
        return None, Response({'error': 'Invalid room format'}, status=400)

    listing_type = technical_name[:first_under]
    
    from listings.models import JobListing, RoomListing, ItemListing, VehicleListing, ServiceListing, EventListing
    MODEL_MAP = {
        'job': JobListing,
        'room': RoomListing,
        'item': ItemListing,
        'vehicle': VehicleListing,
        'service': ServiceListing,
        'event': EventListing,
    }
    
    model = MODEL_MAP.get(listing_type)
    if not model:
        return None, Response({'error': 'Invalid room format'}, status=400)

    listing_id = technical_name[first_under+1:last_user_under]
    seeker_id = technical_name[last_user_under+6:]

    is_seeker = str(request.user.id) == str(seeker_id)
    is_owner = False
    try:
        if listing_id.isdigit():
            is_owner = model.objects.get(id=int(listing_id)).owner == request.user
        else:
            is_owner = model.objects.get(slug=listing_id).owner == request.user
    except (ValueError, model.DoesNotExist):
        pass

    if not (is_seeker or is_owner or request.user.is_staff or request.user.is_superuser):
        return None, Response({'error': 'You do not have permission to access this chat'}, status=403)
    return technical_name, None


class RoomHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def _sender_picture(self, msg, request):
        if not (msg.sender and msg.sender.profile_picture):
            return None
        try:
            url = msg.sender.profile_picture.url
        except (ValueError, AttributeError):
            return None
        if request and url and not url.startswith('http'):
            return request.build_absolute_uri(url)
        return url

    def _serialize_history(self, msg, request):
        return {
            'id': msg.id,
            'sender': msg.sender_name,
            'sender_id': msg.sender.id if msg.sender else None,
            'sender_picture': self._sender_picture(msg, request),
            'message': msg.message,
            'attachment': request.build_absolute_uri(msg.attachment.url) if msg.attachment else "",
            'timestamp': msg.timestamp.isoformat(),
            'is_edited': msg.is_edited,
            'is_deleted': msg.is_deleted,
            'likes_count': msg.liked_by.count(),
            'liked_by_users': list(msg.liked_by.values_list('id', flat=True)),
            'delivered_at': msg.delivered_at.isoformat() if msg.delivered_at else None,
            'read_at': msg.read_at.isoformat() if msg.read_at else None,
            'link_preview': {
                'url': msg.link_url,
                'title': msg.link_title,
                'description': msg.link_description,
                'image': msg.link_image,
                'site_name': msg.link_site_name,
            } if msg.link_url else None,
        }

    def get(self, request, room_name):
        technical_name, err = resolve_and_authorize_room(request, room_name)
        if err is not None:
            return err

        messages = RoomMessage.objects.select_related('sender').filter(
            models.Q(room_name=room_name) | models.Q(room_name=technical_name)
        ).order_by('timestamp')

        return Response([self._serialize_history(msg, request) for msg in messages])

    def delete(self, request, room_name):
        technical_name, err = resolve_and_authorize_room(request, room_name)
        if err is not None:
            return err

        deleted, _ = RoomMessage.objects.filter(
            models.Q(room_name=room_name) | models.Q(room_name=technical_name)
        ).delete()
        return Response({'deleted': deleted}, status=200)


class RoomMessageUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'chat_message'

    def post(self, request, room_name):
        from asgiref.sync import async_to_sync
        from channels.layers import get_channel_layer
        from .link_preview import extract_first_url, fetch_preview

        message_text = request.data.get('message', '')
        attachment = request.FILES.get('attachment')

        if not attachment and not message_text.strip():
            return Response({'error': 'Message or attachment required'}, status=400)
        if len(message_text) > 4000:
            return Response({'error': 'Message cannot exceed 4000 characters.'}, status=400)

        technical_name, err = resolve_and_authorize_room(request, room_name)
        if err is not None:
            return err

        msg = RoomMessage.objects.create(
            room_name=room_name,
            sender=request.user,
            sender_name=request.user.display_name or f"User {request.user.id}",
            message=message_text,
            attachment=attachment
        )

        # Attempt link preview
        url = extract_first_url(message_text)
        if url:
            try:
                preview = fetch_preview(url)
            except Exception:
                preview = {}
            if preview:
                msg.link_url = preview.get('url', '')
                msg.link_title = preview.get('title', '')
                msg.link_description = preview.get('description', '')
                msg.link_image = preview.get('image', '')
                msg.link_site_name = preview.get('site_name', '')
                msg.save(update_fields=[
                    'link_url', 'link_title', 'link_description',
                    'link_image', 'link_site_name',
                ])

        # Broadcast
        channel_layer = get_channel_layer()
        attachment_url = ""
        if msg.attachment:
            attachment_url = request.build_absolute_uri(msg.attachment.url)

        link_preview = {
            'url': msg.link_url,
            'title': msg.link_title,
            'description': msg.link_description,
            'image': msg.link_image,
            'site_name': msg.link_site_name,
        } if msg.link_url else None

        sender_picture = None
        if request.user.profile_picture:
            try:
                sender_picture = request.build_absolute_uri(request.user.profile_picture.url)
            except (ValueError, AttributeError):
                sender_picture = None

        payload = {
            'id': msg.id,
            'message': msg.message,
            'sender': msg.sender_name,
            'sender_id': request.user.id,
            'sender_picture': sender_picture,
            'attachment': attachment_url,
            'timestamp': msg.timestamp.isoformat(),
            'is_edited': False,
            'is_deleted': False,
            'likes_count': 0,
            'liked_by_users': [],
            'delivered_at': None,
            'read_at': None,
            'link_preview': link_preview,
        }

        async_to_sync(channel_layer.group_send)(
            f'chat_{room_name}',
            {'type': 'chat_message', **payload},
        )

        return Response(payload, status=201)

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
        from listings.models import JobListing, RoomListing, ItemListing, VehicleListing, ServiceListing, EventListing
        MODEL_MAP = {
            'job': JobListing,
            'room': RoomListing,
            'item': ItemListing,
            'vehicle': VehicleListing,
            'service': ServiceListing,
            'event': EventListing,
        }
        
        my_listings_ids = {}
        my_listings_slugs = {}
        for l_type, model in MODEL_MAP.items():
            my_listings_ids[l_type] = list(model.objects.filter(owner=user).values_list('id', flat=True))
            my_listings_slugs[l_type] = list(model.objects.filter(owner=user).values_list('slug', flat=True))
        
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
                
                if l_type in MODEL_MAP:
                    is_owner = (l_id.isdigit() and int(l_id) in my_listings_ids[l_type]) or (l_id in my_listings_slugs[l_type])
                    
                if is_seeker or is_owner:
                    final_room_names.append(room_name)
                    listing_info.append((l_type, l_id))
            except (ValueError, TypeError):
                continue

        if not final_room_names:
            return Response([])

        # 3. Bulk fetch listing titles
        titles_map = {}
        for l_type, model in MODEL_MAP.items():
            type_ids = [info[1] for info in listing_info if info[0] == l_type and info[1].isdigit()]
            type_slugs = [info[1] for info in listing_info if info[0] == l_type and not info[1].isdigit()]
            if type_ids or type_slugs:
                for item in model.objects.filter(models.Q(id__in=type_ids) | models.Q(slug__in=type_slugs)):
                    titles_map[f"{l_type}_{item.id}"] = item.title
                    if item.slug:
                        titles_map[f"{l_type}_{item.slug}"] = item.title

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

        # Unread counts per room for this user: messages from the other party that
        # this user hasn't read yet. Single grouped query to avoid N+1.
        unread_map = dict(
            RoomMessage.objects.filter(room_name__in=final_room_names, read_at__isnull=True)
            .exclude(sender_id=user.id)
            .values('room_name')
            .annotate(c=models.Count('id'))
            .values_list('room_name', 'c')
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
                'sender': msg_data['sender'],
                'unread_count': unread_map.get(room_name, 0),
            })
            
        chats_data.sort(key=lambda x: x['last_message_time'], reverse=True)
        return Response(chats_data)


class MarkAllChatsReadView(APIView):
    """Mark every unread message addressed to the current user as read across all
    of their conversations. Backs the Messages page 'Mark all read' action so the
    unread state is server-authoritative (and consistent with the nav badge)."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        from listings.models import (
            JobListing, RoomListing, ItemListing, VehicleListing, ServiceListing, EventListing,
        )
        MODEL_MAP = {
            'job': JobListing, 'room': RoomListing, 'item': ItemListing,
            'vehicle': VehicleListing, 'service': ServiceListing, 'event': EventListing,
        }

        # Rooms the user participates in — as the seeker (room ends with _user_<id>)
        # or as the owner of the listing the room belongs to. Derived server-side so
        # a client can't mark arbitrary rooms read.
        room_q = models.Q(room_name__endswith=f"_user_{user.id}")
        for l_type, model in MODEL_MAP.items():
            for lid, slug in model.objects.filter(owner=user).values_list('id', 'slug'):
                room_q |= models.Q(room_name__startswith=f"{l_type}_{lid}_user_")
                if slug:
                    room_q |= models.Q(room_name__startswith=f"{l_type}_{slug}_user_")

        now = timezone.now()
        unread = RoomMessage.objects.filter(room_q, read_at__isnull=True).exclude(sender_id=user.id)
        updated = unread.update(read_at=now)
        RoomMessage.objects.filter(room_q, delivered_at__isnull=True).exclude(sender_id=user.id).update(delivered_at=now)
        return Response({'marked_read': updated})


from django.core.mail import send_mail
from .tasks import send_email_task
from django.utils.http import urlsafe_base64_encode
from django.utils.encoding import force_bytes
from django.contrib.auth.tokens import default_token_generator
from django.template.loader import render_to_string

class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def _absolute_profile_picture(self, request, user):
        if not user.profile_picture:
            return None
        try:
            url = user.profile_picture.url
        except (ValueError, AttributeError):
            return None
        if request and url and not url.startswith('http'):
            return request.build_absolute_uri(url)
        return url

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
            'bio': user.bio,
            'show_email': user.show_email,
            'show_phone': user.show_phone,
            'is_contact_email_verified': user.is_contact_email_verified,
            'is_staff': user.is_staff,
            'profile_picture': self._absolute_profile_picture(request, user),
        })

    def put(self, request):
        from core.validators import validate_australian_phone, sanitize_html
        from django.core.validators import validate_email as dj_validate_email
        from django.core.exceptions import ValidationError as DjangoValidationError

        user = request.user
        old_contact_email = user.contact_email

        def _get(field, default):
            val = request.data.get(field, default)
            return val.strip() if isinstance(val, str) else val

        first_name = _get('first_name', user.first_name)
        last_name = _get('last_name', user.last_name)
        display_name = _get('display_name', user.display_name)
        location = _get('location', user.location)
        phone_number = _get('phone_number', user.phone_number)
        contact_email = _get('contact_email', user.contact_email)
        company_name = _get('company_name', user.company_name)
        bio = _get('bio', user.bio)

        errors = {}

        if first_name and len(first_name) > 150:
            errors['first_name'] = 'First name cannot exceed 150 characters.'
        if last_name and len(last_name) > 150:
            errors['last_name'] = 'Last name cannot exceed 150 characters.'
        if display_name and len(display_name) > 150:
            errors['display_name'] = 'Display name cannot exceed 150 characters.'
        if location and len(location) > 255:
            errors['location'] = 'Location cannot exceed 255 characters.'
        if company_name and len(company_name) > 255:
            errors['company_name'] = 'Company name cannot exceed 255 characters.'
        if bio and len(bio) > 5000:
            errors['bio'] = 'Bio cannot exceed 5000 characters.'

        if phone_number:
            try:
                validate_australian_phone(phone_number)
            except DjangoValidationError as e:
                errors['phone_number'] = e.message

        if contact_email:
            try:
                dj_validate_email(contact_email)
            except DjangoValidationError:
                errors['contact_email'] = 'Enter a valid email address.'

        if errors:
            return Response(errors, status=400)

        user.first_name = sanitize_html(first_name) if first_name else first_name
        user.last_name = sanitize_html(last_name) if last_name else last_name
        user.display_name = sanitize_html(display_name) if display_name else display_name
        user.location = sanitize_html(location) if location else location
        user.phone_number = phone_number
        user.contact_email = contact_email
        user.company_name = sanitize_html(company_name) if company_name else company_name
        user.bio = sanitize_html(bio) if bio else bio
        user.show_email = request.data.get('show_email', user.show_email)
        user.show_phone = request.data.get('show_phone', user.show_phone)

        # Profile picture: accept upload (multipart) or explicit clear ("remove": "true")
        if 'profile_picture' in request.FILES:
            if user.profile_picture:
                try:
                    user.profile_picture.delete(save=False)
                except Exception as exc:
                    logger.warning('Failed to delete previous profile picture for %s: %s', user.email, exc)
            user.profile_picture = request.FILES['profile_picture']
        elif str(request.data.get('remove_profile_picture', '')).lower() == 'true':
            if user.profile_picture:
                try:
                    user.profile_picture.delete(save=False)
                except Exception as exc:
                    logger.warning('Failed to delete profile picture on remove for %s: %s', user.email, exc)
            user.profile_picture = None

        # If contact email changed or is unverified, send/resend email
        if user.contact_email and (user.contact_email != old_contact_email or not user.is_contact_email_verified):
            if user.contact_email != old_contact_email:
                user.is_contact_email_verified = False
            self.send_verification_email(user)

        user.save()
        return Response({
            'status': 'Profile updated',
            'is_contact_email_verified': user.is_contact_email_verified,
            'profile_picture': self._absolute_profile_picture(request, user),
        })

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
            Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
            return Response({'status': 'All notifications marked as read'})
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
        from core.validators import sanitize_html
        from django.core.validators import validate_email as dj_validate_email
        from django.core.exceptions import ValidationError as DjangoValidationError

        name = (request.data.get('name') or '').strip()
        email = (request.data.get('email') or '').strip()
        subject = (request.data.get('subject') or '').strip()
        message = (request.data.get('message') or '').strip()

        errors = {}
        if not name:
            errors['name'] = 'Name is required.'
        elif len(name) > 200:
            errors['name'] = 'Name cannot exceed 200 characters.'

        if not email:
            errors['email'] = 'Email is required.'
        else:
            try:
                dj_validate_email(email)
            except DjangoValidationError:
                errors['email'] = 'Enter a valid email address.'

        if not subject:
            errors['subject'] = 'Subject is required.'
        elif len(subject) > 300:
            errors['subject'] = 'Subject cannot exceed 300 characters.'

        if not message:
            errors['message'] = 'Message is required.'
        elif len(message) > 2000:
            errors['message'] = 'Message cannot exceed 2000 characters.'

        if errors:
            return Response(errors, status=400)

        name = sanitize_html(name)
        subject = sanitize_html(subject)
        message = sanitize_html(message)

        full_message = (
            f"New Contact Form Submission from SettleAU\n\n"
            f"Name: {name}\nEmail: {email}\nSubject: {subject}\n\n"
            f"Message:\n{message}"
        )

        try:
            send_email_task.delay(
                subject=f"SettleAU Contact: {subject}",
                message=full_message,
                recipient_list=[settings.DEFAULT_FROM_EMAIL],
                from_email=settings.DEFAULT_FROM_EMAIL
            )
            return Response({'status': 'Message sent successfully'})
        except Exception as e:
            logger.error("Error sending contact email: %s", e)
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


HASHTAG_RE = re.compile(r'#([A-Za-z][\w-]{1,30})')


def _extract_and_attach_hashtags(post):
    """Extract #hashtags from post.content, create/update Hashtag rows, attach as M2M."""
    found = {m.group(1).lower() for m in HASHTAG_RE.finditer(post.content or '')}
    if not found:
        post.tags.clear()
        return []
    tag_objs = []
    for name in found:
        slug = slugify(name) or name
        tag, _ = Hashtag.objects.get_or_create(
            slug=slug,
            defaults={'name': name},
        )
        tag_objs.append(tag)
    post.tags.set(tag_objs)
    # Recompute usage_count for affected tags (cheap; tiny set)
    for tag in tag_objs:
        tag.usage_count = tag.posts.count()
        tag.save(update_fields=['usage_count'])
    return tag_objs


def _serialize_feed_post(post, request, user):
    likes_list = post.likes.all()
    comments_list = post.comments.all()
    images_list = post.images.all()
    tags_list = post.tags.all()
    likes_count = len(likes_list)
    comments_count = len(comments_list)
    liked_by_me = bool(user and user.is_authenticated and any(like.user_id == user.id for like in likes_list))
    my_reaction = next((like.reaction_type for like in likes_list if user and user.is_authenticated and like.user_id == user.id), None)

    is_admin = bool(user and getattr(user, 'is_staff', False))
    hide_identity = post.is_anonymous and not is_admin

    bookmarked_by_me = False
    if user and user.is_authenticated:
        bookmarked_by_me = FeedBookmark.objects.filter(user=user, post_id=post.id).exists()

    payload = {
        'id': post.id,
        'content': post.content,
        'images': [_abs_image_url(request, img.image) for img in images_list],
        'is_anonymous': post.is_anonymous,
        'is_hidden': post.is_hidden,
        'is_pinned': post.is_pinned,
        'category': post.category,
        'answered_at': post.answered_at.isoformat() if post.answered_at else None,
        'tags': [{'name': t.name, 'slug': t.slug} for t in tags_list],
        'created_at': post.created_at.isoformat(),
        'author_id': None if hide_identity else post.author_id,
        'author_name': "Anonymous" if hide_identity else (post.author.display_name or post.author.email.split('@')[0]),
        'author_is_verified': False if hide_identity else getattr(post.author, 'is_verified', False),
        'likes_count': likes_count,
        'comments_count': comments_count,
        'liked_by_me': liked_by_me,
        'my_reaction': my_reaction,
        'is_mine': bool(user and user.is_authenticated and post.author_id == user.id),
        'bookmarked_by_me': bookmarked_by_me,
    }
    if is_admin:
        payload['admin_note'] = post.admin_note or ''
    return payload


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
    """GET: paginated feed. POST: create a new post."""
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    throttle_scope = 'feed_post'

    def get_throttles(self):
        if self.request.method == 'POST':
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def get(self, request):
        try:
            limit = max(1, min(int(request.GET.get('limit', 20)), 100))
        except (TypeError, ValueError):
            limit = 20
        try:
            offset = max(0, int(request.GET.get('offset', 0)))
        except (TypeError, ValueError):
            offset = 0

        category = (request.GET.get('category') or '').strip().lower()
        sort = (request.GET.get('sort') or 'latest').strip().lower()
        tag_slug = (request.GET.get('tag') or '').strip().lower()
        view = (request.GET.get('view') or '').strip().lower()
        pinned_only = request.GET.get('pinned') in ('1', 'true', 'yes')

        user = request.user if request.user.is_authenticated else None
        qs = FeedPost.objects.select_related('author').prefetch_related(
            'likes', 'comments', 'images', 'tags'
        )

        if not (user and getattr(user, 'is_staff', False)):
            qs = qs.filter(is_hidden=False)

        valid_categories = {c[0] for c in FeedPost.CATEGORY_CHOICES}
        if category and category in valid_categories:
            qs = qs.filter(category=category)

        if tag_slug:
            qs = qs.filter(tags__slug=tag_slug)

        if view == 'saved' and user:
            qs = qs.filter(bookmarks__user=user)
        elif view == 'mine' and user:
            qs = qs.filter(author=user)

        if pinned_only:
            qs = qs.filter(is_pinned=True)

        if sort == 'unanswered':
            qs = qs.filter(category='question', answered_at__isnull=True)
            qs = qs.order_by('-is_pinned', '-created_at')
        elif sort == 'trending':
            since = timezone.now() - timedelta(hours=48)
            qs = qs.annotate(
                recent_likes=Count('likes', filter=Q(likes__created_at__gte=since), distinct=True),
                recent_comments=Count('comments', filter=Q(comments__created_at__gte=since), distinct=True),
            ).order_by('-is_pinned', '-recent_comments', '-recent_likes', '-created_at')
        else:
            qs = qs.order_by('-is_pinned', '-created_at')

        qs = qs.distinct()
        total = qs.count()
        posts = qs[offset:offset + limit]
        return Response({
            'total': total,
            'limit': limit,
            'offset': offset,
            'results': [_serialize_feed_post(p, request, user) for p in posts],
        })

    def post(self, request):
        content = (request.data.get('content') or '').strip()
        is_anonymous = request.data.get('is_anonymous') == 'true' or request.data.get('is_anonymous') is True
        category = (request.data.get('category') or 'discussion').strip().lower()
        valid_categories = {c[0] for c in FeedPost.CATEGORY_CHOICES}
        if category not in valid_categories:
            category = 'discussion'
        images = request.FILES.getlist('images')

        if not content and not images:
            return Response({'error': 'Post must have text or an image.'}, status=400)
        if len(content) > 4000:
            return Response({'error': 'Post is too long (max 4000 characters).'}, status=400)

        from core.validators import sanitize_html
        content = sanitize_html(content)

        post = FeedPost.objects.create(
            author=request.user,
            content=content,
            is_anonymous=is_anonymous,
            category=category,
        )

        for img in images:
            FeedPostImage.objects.create(post=post, image=img)

        _extract_and_attach_hashtags(post)

        # Refetch with relations
        post = FeedPost.objects.prefetch_related('likes', 'comments', 'images', 'tags').get(id=post.id)
        
        # Broadcast to channel layer
        try:
            from asgiref.sync import async_to_sync
            from channels.layers import get_channel_layer
            channel_layer = get_channel_layer()
            if channel_layer:
                async_to_sync(channel_layer.group_send)(
                    'feed',
                    {
                        'type': 'feed_post_created',
                        'post_id': post.id,
                        'author_name': "Anonymous" if post.is_anonymous else (post.author.display_name or post.author.email.split('@')[0]),
                        'author_id': None if post.is_anonymous else post.author_id,
                    }
                )
        except Exception as e:
            logger.error("Failed to broadcast new feed post: %s", e)

        return Response(_serialize_feed_post(post, request, request.user), status=201)


class FeedPostDetailView(APIView):
    """PUT: Edit post (author). DELETE: delete post (author/admin). PATCH: admin hide."""
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):
        try:
            post = FeedPost.objects.get(pk=pk)
        except FeedPost.DoesNotExist:
            return Response({'error': 'Post not found'}, status=404)
        if post.author_id != request.user.id:
            return Response({'error': 'Not allowed'}, status=403)

        content = (request.data.get('content') or '').strip()
        category = (request.data.get('category') or '').strip().lower()
        valid_categories = {c[0] for c in FeedPost.CATEGORY_CHOICES}
        changed = False
        if content:
            from core.validators import sanitize_html
            post.content = sanitize_html(content)
            changed = True
        if category and category in valid_categories:
            post.category = category
            changed = True
        if changed:
            post.save()
            _extract_and_attach_hashtags(post)
        post = FeedPost.objects.prefetch_related('likes', 'comments', 'images', 'tags').get(id=post.id)
        return Response(_serialize_feed_post(post, request, request.user), status=200)

    def patch(self, request, pk):
        if not request.user.is_staff:
            return Response({'error': 'Not allowed'}, status=403)
        try:
            post = FeedPost.objects.get(pk=pk)
        except FeedPost.DoesNotExist:
            return Response({'error': 'Post not found'}, status=404)

        fields_updated = []
        if 'is_hidden' in request.data:
            post.is_hidden = bool(request.data['is_hidden'])
            fields_updated.append('is_hidden')
        if 'is_pinned' in request.data:
            post.is_pinned = bool(request.data['is_pinned'])
            fields_updated.append('is_pinned')
        if 'admin_note' in request.data:
            note = (request.data.get('admin_note') or '').strip()
            post.admin_note = note[:2000]
            fields_updated.append('admin_note')
        if 'answered' in request.data:
            post.answered_at = timezone.now() if request.data.get('answered') else None
            fields_updated.append('answered_at')
        if fields_updated:
            post.save(update_fields=fields_updated)
        post = FeedPost.objects.prefetch_related('likes', 'comments', 'images', 'tags').get(id=post.id)
        return Response(_serialize_feed_post(post, request, request.user), status=200)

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
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            post = FeedPost.objects.get(pk=pk)
        except FeedPost.DoesNotExist:
            return Response({'error': 'Post not found'}, status=404)
        
        reaction_type = request.data.get('reaction_type', 'like')
        like = FeedLike.objects.filter(user=request.user, post=post).first()
        
        if like:
            if like.reaction_type == reaction_type:
                like.delete()
                liked = False
                my_reaction = None
            else:
                like.reaction_type = reaction_type
                like.save()
                liked = True
                my_reaction = reaction_type
        else:
            like = FeedLike.objects.create(user=request.user, post=post, reaction_type=reaction_type)
            liked = True
            my_reaction = reaction_type

        return Response({
            'liked': liked,
            'my_reaction': my_reaction,
            'likes_count': post.likes.count(),
        })


class FeedCommentListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'feed_comment'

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
        from core.validators import sanitize_html
        content = sanitize_html(content)
        comment = FeedComment.objects.create(post=post, author=request.user, content=content)
        return Response(_serialize_feed_comment(comment, request.user), status=201)


class FeedCommentDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):
        try:
            comment = FeedComment.objects.get(pk=pk)
        except FeedComment.DoesNotExist:
            return Response({'error': 'Comment not found'}, status=404)
        if comment.author_id != request.user.id and not request.user.is_staff:
            return Response({'error': 'Not allowed'}, status=403)
        comment.delete()
        return Response({'status': 'deleted'}, status=200)

class FeedPostReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            post = FeedPost.objects.get(pk=pk)
        except FeedPost.DoesNotExist:
            return Response({'error': 'Post not found'}, status=404)
            
        reason = (request.data.get('reason') or '').strip()
        if not reason:
            return Response({'error': 'Reason is required.'}, status=400)
        if len(reason) > 1000:
            return Response({'error': 'Reason cannot exceed 1000 characters.'}, status=400)
        from core.validators import sanitize_html
        reason = sanitize_html(reason)
        FeedPostReport.objects.create(post=post, reporter=request.user, reason=reason)
        return Response({'status': 'Report submitted successfully.'}, status=201)

class AdminReportListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not request.user.is_staff:
            return Response({'error': 'Not allowed'}, status=403)
            
        reports = FeedPostReport.objects.filter(is_resolved=False).select_related('post', 'post__author', 'reporter').order_by('created_at')
        results = []
        for r in reports:
            results.append({
                'id': r.id,
                'post_id': r.post.id,
                'post_content': r.post.content,
                'reporter_email': r.reporter.email,
                'reporter_id': r.reporter.id,
                'author_email': r.post.author.email,
                'author_id': r.post.author.id,
                'reason': r.reason,
                'created_at': r.created_at.isoformat(),
            })
        return Response(results)

class AdminReportActionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        if not request.user.is_staff:
            return Response({'error': 'Not allowed'}, status=403)
            
        try:
            report = FeedPostReport.objects.get(pk=pk)
        except FeedPostReport.DoesNotExist:
            return Response({'error': 'Report not found'}, status=404)
            
        action = request.data.get('action')
        if action == 'hide_post':
            report.post.is_hidden = True
            report.post.save()
            report.is_resolved = True
            report.save()
            return Response({'status': 'Post hidden and report resolved.'})
        elif action == 'delete_post':
            report.post.delete() # Cascadely deletes the report
            return Response({'status': 'Post deleted and report resolved.'})
        elif action == 'ban_user':
            author = report.post.author
            author.is_active = False
            author.save()
            report.is_resolved = True
            report.save()
            return Response({'status': 'User banned and report resolved.'})
        elif action == 'dismiss':
            report.is_resolved = True
            report.save()
            return Response({'status': 'Report dismissed.'})

        return Response({'error': 'Invalid action'}, status=400)


class FeedBookmarkView(APIView):
    """POST: save a post for later. DELETE: unsave."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            post = FeedPost.objects.get(pk=pk)
        except FeedPost.DoesNotExist:
            return Response({'error': 'Post not found'}, status=404)
        FeedBookmark.objects.get_or_create(user=request.user, post=post)
        return Response({'status': 'saved', 'bookmarked': True}, status=201)

    def delete(self, request, pk):
        FeedBookmark.objects.filter(user=request.user, post_id=pk).delete()
        return Response({'status': 'removed', 'bookmarked': False}, status=200)


class FeedBookmarkListView(APIView):
    """GET: paginated list of the requesting user's saved posts."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            limit = max(1, min(int(request.GET.get('limit', 20)), 100))
        except (TypeError, ValueError):
            limit = 20
        try:
            offset = max(0, int(request.GET.get('offset', 0)))
        except (TypeError, ValueError):
            offset = 0
        qs = (
            FeedPost.objects
            .filter(bookmarks__user=request.user, is_hidden=False)
            .select_related('author')
            .prefetch_related('likes', 'comments', 'images', 'tags')
            .order_by('-bookmarks__created_at')
            .distinct()
        )
        total = qs.count()
        posts = qs[offset:offset + limit]
        return Response({
            'total': total,
            'limit': limit,
            'offset': offset,
            'results': [_serialize_feed_post(p, request, request.user) for p in posts],
        })


class FeedPinToggleView(APIView):
    """POST: admin-only pin/unpin toggle."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        if not request.user.is_staff:
            return Response({'error': 'Not allowed'}, status=403)
        try:
            post = FeedPost.objects.get(pk=pk)
        except FeedPost.DoesNotExist:
            return Response({'error': 'Post not found'}, status=404)
        post.is_pinned = not post.is_pinned
        post.save(update_fields=['is_pinned'])
        return Response({'status': 'updated', 'is_pinned': post.is_pinned})


class FeedHashtagTrendingView(APIView):
    """GET: top trending hashtags by usage in the last `?days=` window."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        try:
            days = max(1, min(int(request.GET.get('days', 7)), 90))
        except (TypeError, ValueError):
            days = 7
        try:
            limit = max(1, min(int(request.GET.get('limit', 10)), 30))
        except (TypeError, ValueError):
            limit = 10
        since = timezone.now() - timedelta(days=days)
        qs = (
            Hashtag.objects
            .filter(posts__created_at__gte=since, posts__is_hidden=False)
            .annotate(recent_count=Count('posts', filter=Q(posts__created_at__gte=since), distinct=True))
            .order_by('-recent_count', '-usage_count', 'name')[:limit]
        )
        return Response([
            {'name': t.name, 'slug': t.slug, 'count': t.recent_count}
            for t in qs
        ])


class FeedCategoryCountsView(APIView):
    """GET: count of posts per category (for left-rail nav badges)."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        qs = FeedPost.objects.filter(is_hidden=False)
        counts = {c[0]: 0 for c in FeedPost.CATEGORY_CHOICES}
        agg = qs.values('category').annotate(n=Count('id'))
        for row in agg:
            counts[row['category']] = row['n']
        counts['_total'] = qs.count()
        counts['_unanswered'] = qs.filter(category='question', answered_at__isnull=True).count()
        if request.user.is_authenticated:
            counts['_mine'] = qs.filter(author=request.user).count()
            counts['_saved'] = FeedBookmark.objects.filter(user=request.user).count()
        return Response(counts)

