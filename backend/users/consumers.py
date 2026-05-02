import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from .models import RoomMessage

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_name = self.scope['url_route']['kwargs']['room_name']
        self.room_group_name = 'chat_%s' % self.room_name

        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):
        # Leave room group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    # Receive message from WebSocket
    async def receive(self, text_data):
        text_data_json = json.loads(text_data)
        message = text_data_json['message']
        sender = text_data_json.get('sender', 'Anonymous')

        # Save message to DB
        await self.save_message(self.room_name, sender, message)

        # Send message to room group
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                'type': 'chat_message',
                'message': message,
                'sender': sender
            }
        )

    @database_sync_to_async
    def save_message(self, room_name, sender, message):
        RoomMessage.objects.create(room_name=room_name, sender_name=sender, message=message)
        
        from listings.models import JobListing, RoomListing
        from users.models import Notification, CustomUser
        from asgiref.sync import async_to_sync
        from channels.layer import get_channel_layer
        
        channel_layer = get_channel_layer()
        owner = None
        title = room_name
        try:
            if room_name.startswith('job_'):
                job = JobListing.objects.get(id=int(room_name.split('_')[1]))
                owner = job.owner
                title = job.title
            elif room_name.startswith('room_'):
                room = RoomListing.objects.get(id=int(room_name.split('_')[1]))
                owner = room.owner
                title = room.title
        except Exception:
            pass

        def send_notif_event(user, msg):
            async_to_sync(channel_layer.group_send)(
                f"notifications_{user.id}",
                {
                    "type": "notification_event",
                    "message": msg,
                    "target_url": f"/chat/{room_name}"
                }
            )

        if owner:
            if owner.display_name != sender:
                notif = Notification.objects.create(
                    user=owner,
                    message=f"New message from {sender} regarding '{title}'",
                    target_url=f"/chat/{room_name}"
                )
                send_notif_event(owner, notif.message)
            else:
                other_senders = RoomMessage.objects.filter(room_name=room_name).exclude(sender_name=sender).values_list('sender_name', flat=True).distinct()
                users_to_notify = CustomUser.objects.filter(display_name__in=other_senders)
                for u in users_to_notify:
                    notif = Notification.objects.create(
                        user=u,
                        message=f"New message from {sender} regarding '{title}'",
                        target_url=f"/chat/{room_name}"
                    )
                    send_notif_event(u, notif.message)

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
