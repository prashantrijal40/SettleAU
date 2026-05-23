import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from .models import RoomMessage
import re

def slugify(text):
    text = text.lower()
    text = re.sub(r'[^\w\s-]', '', text)
    text = re.sub(r'[-\s]+', '-', text).strip('-')
    return text

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_name = self.scope['url_route']['kwargs']['room_name']
        self.room_group_name = 'chat_%s' % self.room_name

        # 1. Get user from scope or token — BEFORE accepting
        user = self.scope.get('user')
        if not (user and user.is_authenticated):
            query_string = self.scope.get('query_string', b'').decode()
            from urllib.parse import parse_qs
            params = parse_qs(query_string)
            jwt_list = params.get('token', [None])
            jwt_val = jwt_list[0] if jwt_list else None

            if jwt_val and jwt_val != 'null' and jwt_val != 'undefined':
                user = await self.get_user_from_token(jwt_val)

        # Security: reject unauthenticated connections BEFORE accept()
        if not (user and user.is_authenticated):
            await self.close()
            return

        self.scope['user'] = user

        # Parse room name (e.g., job_slug_with_underscores_user_123)
        try:
            first_under = self.room_name.find('_')
            last_user_under = self.room_name.rfind('_user_')

            if first_under != -1 and last_user_under != -1:
                listing_type = self.room_name[:first_under]
                listing_id = self.room_name[first_under+1:last_user_under]
                seeker_id = self.room_name[last_user_under+6:]

                is_seeker = str(user.id) == str(seeker_id)
                is_owner = await self.is_listing_owner(listing_type, listing_id, user)

                if not (is_seeker or is_owner or user.is_staff):
                    await self.close()
                    return
        except Exception as e:
            print(f"Error parsing room name in WebSocket: {e}")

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
            from listings.models import JobListing, RoomListing
            model = JobListing if l_type == 'job' else RoomListing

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
                            'id': saved_msg['id'],
                            'message': saved_msg['message'],
                            'sender': saved_msg['sender'],
                            'sender_id': saved_msg['sender_id'],
                            'attachment': '',
                            'timestamp': saved_msg['timestamp'],
                            'is_edited': saved_msg['is_edited'],
                            'is_deleted': saved_msg['is_deleted'],
                            'likes_count': saved_msg['likes_count'],
                            'liked_by_users': saved_msg['liked_by_users']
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
                            'message': result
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

            # 2. Notification logic (wrapped in try-except to be safe)
            try:
                from listings.models import JobListing, RoomListing
                from users.models import Notification, CustomUser
                from asgiref.sync import async_to_sync
                from channels.layers import get_channel_layer

                channel_layer = get_channel_layer()
                owner = None
                title = room_name

                if room_name.startswith('job_') or room_name.startswith('room_'):
                    first_under = room_name.find('_')
                    last_user_under = room_name.rfind('_user_')

                    if first_under != -1 and last_user_under != -1:
                        l_type = room_name[:first_under]
                        listing_id = room_name[first_under+1:last_user_under]
                        seeker_id_str = room_name[last_user_under+6:]

                        if l_type == 'job':
                            if listing_id.isdigit():
                                try:
                                    job = JobListing.objects.get(id=int(listing_id))
                                except JobListing.DoesNotExist:
                                    job = JobListing.objects.get(slug=listing_id)
                            else:
                                job = JobListing.objects.get(slug=listing_id)
                            owner = job.owner
                            title = job.title
                        elif l_type == 'room':
                            if listing_id.isdigit():
                                try:
                                    room = RoomListing.objects.get(id=int(listing_id))
                                except RoomListing.DoesNotExist:
                                    room = RoomListing.objects.get(slug=listing_id)
                            else:
                                room = RoomListing.objects.get(slug=listing_id)
                            owner = room.owner
                            title = room.title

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

                if owner:
                    # Notify the listing owner if the sender is NOT the owner
                    if sender_user_id and owner.id != sender_user_id:
                        notif = Notification.objects.create(
                            user=owner,
                            message=f"New message from {sender} regarding '{title}'",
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
                                    message=f"New message from {sender} regarding '{title}'",
                                    target_url=target_url,
                                )
                                send_notif_event(seeker_user, notif.message, target_url)
                            except CustomUser.DoesNotExist:
                                pass
            except Exception as e:
                print(f"Error in notification logic: {e}")

            return {
                'id': msg.id,
                'message': msg.message,
                'sender': msg.sender_name,
                'sender_id': msg.sender.id if msg.sender else None,
                'timestamp': msg.timestamp.isoformat(),
                'is_edited': msg.is_edited,
                'is_deleted': msg.is_deleted,
                'likes_count': 0,
                'liked_by_users': []
            }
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
                msg.save()
                return True, msg.message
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

    # Receive message from room group
    async def chat_message(self, event):
        # Forward everything from group event to websocket client
        await self.send(text_data=json.dumps({
            'type': 'chat_message',
            'id': event.get('id'),
            'message': event.get('message', ''),
            'sender': event.get('sender', ''),
            'sender_id': event.get('sender_id'),
            'attachment': event.get('attachment', ''),
            'timestamp': event.get('timestamp', ''),
            'is_edited': event.get('is_edited', False),
            'is_deleted': event.get('is_deleted', False),
            'likes_count': event.get('likes_count', 0),
            'liked_by_users': event.get('liked_by_users', [])
        }))

    async def message_edited(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message_edited',
            'id': event['id'],
            'message': event['message'],
            'is_edited': True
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

class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user_id = self.scope['url_route']['kwargs'].get('user_id')

        # Authenticate via JWT before accepting
        user = self.scope.get('user')
        if not (user and user.is_authenticated):
            query_string = self.scope.get('query_string', b'').decode()
            from urllib.parse import parse_qs
            params = parse_qs(query_string)
            jwt_list = params.get('token', [None])
            jwt_val = jwt_list[0] if jwt_list else None

            if jwt_val and jwt_val != 'null' and jwt_val != 'undefined':
                user = await self._get_user_from_token(jwt_val)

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
