import json
from django.utils import timezone
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from .models import RoomMessage
from .link_preview import extract_first_url, fetch_preview
import re


def is_first_message_in_room(room_name, current_msg):
    """True only when `current_msg` is the very first message of the conversation
    (i.e. the initial inquiry sent from the listing).

    Push notifications fire only on this first message; every later message in an
    active thread is surfaced via the in-app unread badge instead, so the
    notification center isn't spammed. DB-based (no cache/Redis dependency)."""
    return not RoomMessage.objects.filter(
        room_name=room_name,
        timestamp__lt=current_msg.timestamp,
    ).exists()


def slugify(text):
    text = text.lower()
    text = re.sub(r'[^\w\s-]', '', text)
    text = re.sub(r'[-\s]+', '-', text).strip('-')
    return text


def _sender_picture_url(msg):
    """Return absolute URL string for the sender's profile picture, or None.
    Note: WebSocket consumer doesn't have access to `request.build_absolute_uri`,
    so we return the storage URL as-is. With MEDIA_URL set to a full URL (S3 in prod)
    this is already absolute; for local dev the frontend prepends the API host.
    """
    if not (msg.sender and msg.sender.profile_picture):
        return None
    try:
        return msg.sender.profile_picture.url
    except (ValueError, AttributeError):
        return None


def _serialize_message(msg):
    return {
        'id': msg.id,
        'message': msg.message,
        'sender': msg.sender_name,
        'sender_id': msg.sender.id if msg.sender else None,
        'sender_picture': _sender_picture_url(msg),
        'attachment': '',
        'timestamp': msg.timestamp.isoformat(),
        'is_edited': msg.is_edited,
        'is_deleted': msg.is_deleted,
        'likes_count': 0,
        'liked_by_users': [],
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


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_name = self.scope['url_route']['kwargs']['room_name']
        self.room_group_name = 'chat_%s' % self.room_name

        # Authenticate — prioritize the JWT token from the query string (the frontend's
        # active identity) over any Django session cookie AuthMiddlewareStack attached.
        # A Django-admin login in the same browser can be a DIFFERENT account; trusting it
        # here would save messages under the wrong user and break the client's
        # "is this message mine?" check (own messages would render as the other party's).
        from urllib.parse import parse_qs
        query_string = self.scope.get('query_string', b'').decode()
        params = parse_qs(query_string)
        jwt_list = params.get('token', [None])
        jwt_val = jwt_list[0] if jwt_list else None

        user = None
        if jwt_val and jwt_val not in ('null', 'undefined', ''):
            user = await self.get_user_from_token(jwt_val)

        # Fall back to the session user only when no valid token was supplied.
        if not (user and user.is_authenticated):
            session_user = self.scope.get('user')
            if session_user and session_user.is_authenticated:
                user = session_user

        # Security: reject unauthenticated connections BEFORE accept()
        if not (user and user.is_authenticated):
            await self.close()
            return

        self.scope['user'] = user

        # Parse room name (e.g., job_slug_with_underscores_user_123)
        try:
            first_under = self.room_name.find('_')
            last_user_under = self.room_name.rfind('_user_')

            if first_under == -1 or last_user_under == -1 or last_user_under < first_under:
                await self.close()
                return

            listing_type = self.room_name[:first_under]
            if listing_type not in ('job', 'room', 'item', 'vehicle', 'service', 'event'):
                await self.close()
                return

            listing_id = self.room_name[first_under+1:last_user_under]
            seeker_id = self.room_name[last_user_under+6:]

            is_seeker = str(user.id) == str(seeker_id)
            is_owner = await self.is_listing_owner(listing_type, listing_id, user)

            if not (is_seeker or is_owner or user.is_staff or user.is_superuser):
                await self.close()
                return
        except Exception as e:
            print(f"Error parsing room name in WebSocket: {e}")
            await self.close()
            return

        # Accept connection only after auth + authorization
        await self.accept()

        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

    @database_sync_to_async
    def get_user_from_token(self, token):
        try:
            from rest_framework_simplejwt.tokens import AccessToken
            from django.contrib.auth import get_user_model
            User = get_user_model()
            access_token = AccessToken(token)
            user_id = access_token['user_id']
            return User.objects.get(id=user_id)
        except Exception as e:
            print(f"WebSocket Token Auth Error: {e}")
            return None

    @database_sync_to_async
    def is_listing_owner(self, l_type, l_id, user):
        try:
            from listings.models import JobListing, RoomListing, ItemListing, VehicleListing, ServiceListing, EventListing
            MODEL_MAP = {
                'job': JobListing,
                'room': RoomListing,
                'item': ItemListing,
                'vehicle': VehicleListing,
                'service': ServiceListing,
                'event': EventListing,
            }
            model = MODEL_MAP.get(l_type)
            if not model:
                return False

            if l_id.isdigit():
                try:
                    return model.objects.get(id=int(l_id)).owner == user
                except model.DoesNotExist:
                    pass

            return model.objects.get(slug=l_id).owner == user
        except Exception as e:
            print(f"Error in is_listing_owner: {e}")
            return False

    async def disconnect(self, close_code):
        # Leave room group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    # Receive message from WebSocket
    async def receive(self, text_data):
        try:
            text_data_json = json.loads(text_data)
            action = text_data_json.get('action', 'send_message')

            # Get the authenticated user's ID
            user = self.scope.get('user')
            sender_user_id = user.id if user and user.is_authenticated else None

            if action == 'send_message':
                message = text_data_json.get('message', '')
                sender = text_data_json.get('sender', 'Anonymous')

                # Save message to DB and get details
                saved_msg = await self.save_message(self.room_name, sender, message, sender_user_id)
                if saved_msg:
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        {
                            'type': 'chat_message',
                            **saved_msg,
                        }
                    )
            elif action == 'edit_message':
                message_id = text_data_json.get('message_id')
                new_message = text_data_json.get('message', '')

                success, result = await self.update_message(message_id, new_message, sender_user_id)
                if success:
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        {
                            'type': 'message_edited',
                            'id': message_id,
                            'message': result.get('message'),
                            'link_preview': result.get('link_preview'),
                        }
                    )
                else:
                    await self.send(text_data=json.dumps({'error': result}))
            elif action == 'delete_message':
                message_id = text_data_json.get('message_id')

                success, result = await self.delete_message_db(message_id, sender_user_id)
                if success:
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        {
                            'type': 'message_deleted',
                            'id': message_id
                        }
                    )
                else:
                    await self.send(text_data=json.dumps({'error': result}))
            elif action == 'like_message':
                message_id = text_data_json.get('message_id')
                if not sender_user_id:
                    await self.send(text_data=json.dumps({'error': 'Authentication required'}))
                    return

                success, result = await self.toggle_like_message(message_id, sender_user_id)
                if success:
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        {
                            'type': 'message_liked',
                            'id': message_id,
                            'likes_count': result['likes_count'],
                            'liked_by_users': result['liked_by_users']
                        }
                    )
                else:
                    await self.send(text_data=json.dumps({'error': result}))
            elif action == 'typing':
                if not sender_user_id:
                    return
                is_typing = bool(text_data_json.get('is_typing', True))
                # Broadcast to everyone in the room; clients filter their own echo by sender_id
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        'type': 'typing_indicator',
                        'sender_id': sender_user_id,
                        'sender': text_data_json.get('sender', ''),
                        'is_typing': is_typing,
                    }
                )
            elif action == 'mark_delivered':
                if not sender_user_id:
                    return
                ids = text_data_json.get('message_ids') or []
                updated = await self.mark_delivered(ids, sender_user_id)
                if updated:
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        {
                            'type': 'message_receipt',
                            'state': 'delivered',
                            'message_ids': [r['id'] for r in updated],
                            'timestamp': updated[0]['timestamp'],
                            'by_user_id': sender_user_id,
                        }
                    )
            elif action == 'mark_read':
                if not sender_user_id:
                    return
                ids = text_data_json.get('message_ids') or []
                updated = await self.mark_read(ids, sender_user_id)
                if updated:
                    await self.channel_layer.group_send(
                        self.room_group_name,
                        {
                            'type': 'message_receipt',
                            'state': 'read',
                            'message_ids': [r['id'] for r in updated],
                            'timestamp': updated[0]['timestamp'],
                            'by_user_id': sender_user_id,
                        }
                    )
        except Exception as e:
            print(f"Error in receive: {e}")

    @database_sync_to_async
    def save_message(self, room_name, sender, message, sender_user_id=None):
        try:
            from django.contrib.auth import get_user_model
            User = get_user_model()
            sender_user = User.objects.filter(id=sender_user_id).first() if sender_user_id else None

            # 1. Save to DB
            msg = RoomMessage.objects.create(
                room_name=room_name,
                sender=sender_user,
                sender_name=sender,
                message=message
            )

            # 1b. Attempt link preview extraction (fail-safe)
            url = extract_first_url(message)
            if url:
                try:
                    preview = fetch_preview(url)
                except Exception as e:
                    preview = {}
                    print(f"Link preview fetch error: {e}")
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

            # 2. Notification logic (wrapped in try-except to be safe)
            try:
                from listings.models import JobListing, RoomListing, ItemListing, VehicleListing, ServiceListing, EventListing
                from users.models import Notification, CustomUser
                from asgiref.sync import async_to_sync
                from channels.layers import get_channel_layer

                channel_layer = get_channel_layer()
                owner = None
                title = room_name

                prefixes = ('job', 'room', 'item', 'vehicle', 'service', 'event')
                if any(room_name.startswith(f"{prefix}_") for prefix in prefixes):
                    first_under = room_name.find('_')
                    last_user_under = room_name.rfind('_user_')

                    if first_under != -1 and last_user_under != -1:
                        l_type = room_name[:first_under]
                        listing_id = room_name[first_under+1:last_user_under]
                        seeker_id_str = room_name[last_user_under+6:]

                        MODEL_MAP = {
                            'job': JobListing,
                            'room': RoomListing,
                            'item': ItemListing,
                            'vehicle': VehicleListing,
                            'service': ServiceListing,
                            'event': EventListing,
                        }
                        model = MODEL_MAP.get(l_type)
                        if model:
                            if listing_id.isdigit():
                                try:
                                    listing = model.objects.get(id=int(listing_id))
                                except model.DoesNotExist:
                                    listing = model.objects.get(slug=listing_id)
                            else:
                                listing = model.objects.get(slug=listing_id)
                            owner = listing.owner
                            title = listing.title

                def send_notif_event(user, msg, target_url):
                    try:
                        async_to_sync(channel_layer.group_send)(
                            f"notifications_{user.id}",
                            {
                                "type": "notification_event",
                                "message": msg,
                                "target_url": target_url
                            }
                        )
                    except Exception as ne:
                        print(f"Failed to send notif event: {ne}")

                target_url = f"/chat/{slugify(title)}--{room_name}"

                # Only push on the first message of the conversation (the initial
                # inquiry). Later messages are surfaced via the in-app unread badge.
                notify_first = is_first_message_in_room(room_name, msg)

                if owner and notify_first:
                    # Notify the listing owner if the sender is NOT the owner
                    if sender_user_id and owner.id != sender_user_id:
                        notif = Notification.objects.create(
                            user=owner,
                            message=f"New inquiry from {sender} regarding '{title}'",
                            target_url=target_url,
                        )
                        send_notif_event(owner, notif.message, target_url)
                    elif sender_user_id and owner.id == sender_user_id:
                        # Owner sent the message — notify the seeker by user ID
                        if seeker_id_str and seeker_id_str.isdigit():
                            try:
                                seeker_user = CustomUser.objects.get(id=int(seeker_id_str))
                                notif = Notification.objects.create(
                                    user=seeker_user,
                                    message=f"New inquiry from {sender} regarding '{title}'",
                                    target_url=target_url,
                                )
                                send_notif_event(seeker_user, notif.message, target_url)
                            except CustomUser.DoesNotExist:
                                pass
            except Exception as e:
                print(f"Error in notification logic: {e}")

            return _serialize_message(msg)
        except Exception as e:
            print(f"Error saving message: {e}")
            return None

    @database_sync_to_async
    def update_message(self, message_id, new_content, user_id):
        try:
            msg = RoomMessage.objects.get(id=message_id)
            if msg.sender_id == user_id:
                msg.message = new_content
                msg.is_edited = True
                # Re-extract preview on edit
                url = extract_first_url(new_content)
                if url:
                    try:
                        preview = fetch_preview(url)
                    except Exception:
                        preview = {}
                    msg.link_url = preview.get('url', '') if preview else ''
                    msg.link_title = preview.get('title', '') if preview else ''
                    msg.link_description = preview.get('description', '') if preview else ''
                    msg.link_image = preview.get('image', '') if preview else ''
                    msg.link_site_name = preview.get('site_name', '') if preview else ''
                else:
                    msg.link_url = ''
                    msg.link_title = ''
                    msg.link_description = ''
                    msg.link_image = ''
                    msg.link_site_name = ''
                msg.save()
                return True, {
                    'message': msg.message,
                    'link_preview': {
                        'url': msg.link_url,
                        'title': msg.link_title,
                        'description': msg.link_description,
                        'image': msg.link_image,
                        'site_name': msg.link_site_name,
                    } if msg.link_url else None,
                }
            return False, "Permission denied"
        except RoomMessage.DoesNotExist:
            return False, "Message not found"
        except Exception as e:
            return False, str(e)

    @database_sync_to_async
    def delete_message_db(self, message_id, user_id):
        try:
            msg = RoomMessage.objects.get(id=message_id)
            if msg.sender_id == user_id:
                msg.delete()
                return True, None
            return False, "Permission denied"
        except RoomMessage.DoesNotExist:
            return False, "Message not found"
        except Exception as e:
            return False, str(e)

    @database_sync_to_async
    def toggle_like_message(self, message_id, user_id):
        try:
            from django.contrib.auth import get_user_model
            User = get_user_model()
            user = User.objects.get(id=user_id)
            msg = RoomMessage.objects.get(id=message_id)

            if msg.liked_by.filter(id=user_id).exists():
                msg.liked_by.remove(user)
            else:
                msg.liked_by.add(user)

            return True, {
                'likes_count': msg.liked_by.count(),
                'liked_by_users': list(msg.liked_by.values_list('id', flat=True))
            }
        except Exception as e:
            return False, str(e)

    @database_sync_to_async
    def mark_delivered(self, message_ids, by_user_id):
        """Mark messages NOT sent by this user as delivered (idempotent)."""
        if not message_ids:
            return []
        now = timezone.now()
        qs = RoomMessage.objects.filter(
            id__in=message_ids,
            room_name=self.room_name,
            delivered_at__isnull=True,
        ).exclude(sender_id=by_user_id)
        ids = list(qs.values_list('id', flat=True))
        if not ids:
            return []
        qs.update(delivered_at=now)
        return [{'id': i, 'timestamp': now.isoformat()} for i in ids]

    @database_sync_to_async
    def mark_read(self, message_ids, by_user_id):
        """Mark messages NOT sent by this user as read (also sets delivered_at if unset)."""
        if not message_ids:
            return []
        now = timezone.now()
        qs = RoomMessage.objects.filter(
            id__in=message_ids,
            room_name=self.room_name,
            read_at__isnull=True,
        ).exclude(sender_id=by_user_id)
        ids = list(qs.values_list('id', flat=True))
        if not ids:
            return []
        # Update read_at, and also delivered_at for any rows where it was null
        qs.update(read_at=now)
        RoomMessage.objects.filter(id__in=ids, delivered_at__isnull=True).update(delivered_at=now)
        return [{'id': i, 'timestamp': now.isoformat()} for i in ids]

    # Receive message from room group
    async def chat_message(self, event):
        # Strip the channels routing key before forwarding to the client
        payload = {k: v for k, v in event.items() if k != 'type'}
        payload['type'] = 'chat_message'
        await self.send(text_data=json.dumps(payload))

    async def message_edited(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message_edited',
            'id': event['id'],
            'message': event['message'],
            'is_edited': True,
            'link_preview': event.get('link_preview'),
        }))

    async def message_deleted(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message_deleted',
            'id': event['id']
        }))

    async def message_liked(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message_liked',
            'id': event['id'],
            'likes_count': event['likes_count'],
            'liked_by_users': event['liked_by_users']
        }))

    async def typing_indicator(self, event):
        await self.send(text_data=json.dumps({
            'type': 'typing_indicator',
            'sender_id': event.get('sender_id'),
            'sender': event.get('sender', ''),
            'is_typing': bool(event.get('is_typing', True)),
        }))

    async def message_receipt(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message_receipt',
            'state': event.get('state'),
            'message_ids': event.get('message_ids', []),
            'timestamp': event.get('timestamp'),
            'by_user_id': event.get('by_user_id'),
        }))


class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user_id = self.scope['url_route']['kwargs'].get('user_id')

        # Authenticate — prioritize the JWT token (frontend identity) over the Django
        # session cookie, so a Django-admin login in the same browser can't shadow the
        # frontend user and fail the IDOR check below for a legitimately-subscribed user.
        from urllib.parse import parse_qs
        query_string = self.scope.get('query_string', b'').decode()
        params = parse_qs(query_string)
        jwt_list = params.get('token', [None])
        jwt_val = jwt_list[0] if jwt_list else None

        user = None
        if jwt_val and jwt_val not in ('null', 'undefined', ''):
            user = await self._get_user_from_token(jwt_val)

        if not (user and user.is_authenticated):
            session_user = self.scope.get('user')
            if session_user and session_user.is_authenticated:
                user = session_user

        # Reject unauthenticated connections
        if not (user and user.is_authenticated):
            await self.close()
            return

        # IDOR prevention: user can only subscribe to their own notifications
        if str(user.id) != str(self.user_id):
            await self.close()
            return

        self.group_name = f"notifications_{self.user_id}"
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        await self.accept()

    @database_sync_to_async
    def _get_user_from_token(self, token):
        try:
            from rest_framework_simplejwt.tokens import AccessToken
            from django.contrib.auth import get_user_model
            User = get_user_model()
            access_token = AccessToken(token)
            user_id = access_token['user_id']
            return User.objects.get(id=user_id)
        except Exception as e:
            return None

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )

    async def notification_event(self, event):
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'message': event['message'],
            'target_url': event['target_url']
        }))


class FeedConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.group_name = 'feed'
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.group_name,
            self.channel_name
        )

    async def feed_post_created(self, event):
        await self.send(text_data=json.dumps({
            'type': 'feed_post_created',
            'post_id': event.get('post_id'),
            'author_name': event.get('author_name'),
            'author_id': event.get('author_id'),
        }))

