from rest_framework import generics, permissions
from .models import Message, SeekerProfile, CustomUser, RoomMessage
from .serializers import UserSerializer
from users.serializers_msg import MessageSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from listings.models import JobListing, RoomListing
from .models import Notification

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
    def get(self, request, room_name):
        messages = RoomMessage.objects.filter(room_name=room_name)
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
        user_identity = f"User {request.user.id}"
        messages_sent = RoomMessage.objects.filter(sender_name=user_identity)
        room_names = set([msg.room_name for msg in messages_sent])
        
        my_jobs = JobListing.objects.filter(owner=request.user)
        for job in my_jobs:
            room_names.add(f"job_{job.id}")
            
        my_rooms = RoomListing.objects.filter(owner=request.user)
        for room in my_rooms:
            room_names.add(f"room_{room.id}")
            
        chats_data = []
        for room_name in room_names:
            last_msg = RoomMessage.objects.filter(room_name=room_name).order_by('-timestamp').first()
            if not last_msg:
                continue
                
            title = room_name
            if room_name.startswith('job_'):
                try:
                    title = JobListing.objects.get(id=int(room_name.split('_')[1])).title
                except:
                    pass
            elif room_name.startswith('room_'):
                try:
                    title = RoomListing.objects.get(id=int(room_name.split('_')[1])).title
                except:
                    pass
                    
            chats_data.append({
                'room_name': room_name,
                'title': title,
                'last_message': last_msg.message,
                'last_message_time': last_msg.timestamp.isoformat(),
                'sender': last_msg.sender_name
            })
            
        chats_data.sort(key=lambda x: x['last_message_time'], reverse=True)
        return Response(chats_data)

class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        return Response({
            'email': user.email,
            'display_name': user.display_name,
            'location': user.location
        })

    def put(self, request):
        user = request.user
        user.display_name = request.data.get('display_name', user.display_name)
        user.location = request.data.get('location', user.location)
        user.save()
        return Response({'status': 'Profile updated'})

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

    def post(self, request, pk):
        try:
            n = Notification.objects.get(id=pk, user=request.user)
            n.is_read = True
            n.save()
            return Response({'status': 'Marked as read'})
        except:
            return Response({'error': 'Not found'}, status=404)


