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
        
        # Accept connection first to avoid handshake timeouts
        await self.accept()
        
        # 1. Get user from scope or token
        user = self.scope.get('user')
        if not (user and user.is_authenticated):
            # Try to get token from query string
            query_string = self.scope.get('query_string', b'').decode()
            from urllib.parse import parse_qs
            params = parse_qs(query_string)
            token_list = params.get('token', [None])
            token = token_list[0] if token_list else None
            
            if token and token != 'null' and token != 'undefined':
                user = await self.get_user_from_token(token)

        # Security check: only authenticated participants can join
        if not (user and user.is_authenticated):
            print(f"WebSocket rejected: Anonymous user for room {self.room_name}")
            await self.send(text_data=json.dumps({'error': 'Authentication required'}))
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
                    print(f"WebSocket rejected: User {user.id} not authorized for room {self.room_name}")
                    await self.send(text_data=json.dumps({'error': 'Unauthorized'}))
                    await self.close()
                    return
        except Exception as e:
            print(f"Error parsing room name in WebSocket: {e}")
        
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
            message = text_data_json['message']
            sender = text_data_json.get('sender', 'Anonymous')

            # Send message to room group IMMEDIATELY for real-time feel
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'chat_message',
                    'message': message,
                    'sender': sender
                }
            )

            # Save message to DB in background
            await self.save_message(self.room_name, sender, message)
        except Exception as e:
            print(f"Error in receive: {e}")

    @database_sync_to_async
    def save_message(self, room_name, sender, message):
        try:
            # 1. Save to DB
            RoomMessage.objects.create(room_name=room_name, sender_name=sender, message=message)
            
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

                if owner:
                    if owner.display_name != sender:
                        notif = Notification.objects.create(
                            user=owner,
                            message=f"New message from {sender} regarding '{title}'",
                            target_url=f"/chat/{slugify(title)}--{room_name}"
                        )
                        send_notif_event(owner, notif.message, f"/chat/{slugify(title)}--{room_name}")
                    else:
                        # Notify other participants
                        other_senders = RoomMessage.objects.filter(room_name=room_name).exclude(sender_name=sender).values_list('sender_name', flat=True).distinct()
                        users_to_notify = CustomUser.objects.filter(display_name__in=other_senders)
                        for u in users_to_notify:
                            notif = Notification.objects.create(
                                user=u,
                                message=f"New message from {sender} regarding '{title}'",
                                target_url=f"/chat/{slugify(title)}--{room_name}"
                            )
                            send_notif_event(u, notif.message, f"/chat/{slugify(title)}--{room_name}")
            except Exception as e:
                print(f"Error in notification logic: {e}")
        except Exception as e:
            print(f"Error saving message: {e}")

    # Receive message from room group
    async def chat_message(self, event):
        message = event['message']
        sender = event['sender']

        # Send message to WebSocket
        await self.send(text_data=json.dumps({
            'message': message,
            'sender': sender
        }))

class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # We'll use a user ID in the URL for simplicity, or scope['user']
        # For now, let's use user_id from URL
        self.user_id = self.scope['url_route']['kwargs'].get('user_id')
        
        if self.user_id:
            self.group_name = f"notifications_{self.user_id}"
            await self.channel_layer.group_add(
                self.group_name,
                self.channel_name
            )
            await self.accept()
        else:
            await self.close()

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
