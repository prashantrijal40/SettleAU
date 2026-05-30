from django.contrib import admin
from core.admin_site import admin_site
from django.urls import path, include, re_path
from django.views.static import serve
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from users.serializers import TwoFactorTokenObtainPairSerializer
from rest_framework.throttling import ScopedRateThrottle
from rest_framework import permissions
from users.views import (
    RegisterView, MessageCreateView, RoomHistoryView, RoomMessageUploadView, MyChatsView,
    MarkAllChatsReadView,
    ProfileView, NotificationView, VerifyContactEmailView, ContactView,
    FeedListCreateView, FeedPostDetailView, FeedLikeToggleView, FeedCommentListCreateView,
    FeedCommentDetailView, FeedPostReportView, AdminReportListView, AdminReportActionView,
    FeedBookmarkView, FeedBookmarkListView, FeedPinToggleView,
    FeedHashtagTrendingView, FeedCategoryCountsView,
)
from users.social_auth import SocialLoginView
from users.auth_views import PasswordResetRequestView, PasswordResetConfirmView, TwoFactorLoginVerifyView, Enable2FAView, Confirm2FAView, Disable2FAView, TwoFAStatusView
from users.password_views import ChangePasswordView
from users.chatbot_views import ChatbotView
from listings.views import (
    UnifiedListingView, JobViewSet, RoomViewSet, ExportListingsView, MyListingsView,
    MyApplicationsView, MyRoomApplicationsView, ListingApplicationsView, RoomApplicationsView,
    UpdateApplicationStatusView, UpdateRoomApplicationStatusView, ToggleSavedListingView,
    MySavedListingsView, DashboardView, DashboardSummaryView, ReceivedApplicationsView,
    ItemViewSet, VehicleViewSet, ServiceViewSet, EventViewSet,
    MarketplaceBrowseView, MarketplaceCategoryCountsView,
    MarketplaceInquiryCreateView, MyMarketplaceInquiriesView, MarketplaceInquiryMarkReadView,
)
from django.conf import settings
from django.conf.urls.static import static

from django.http import HttpResponse

from django.db import connections
from django.db.utils import OperationalError


# Rate-limited login view — prevents brute-force attacks
class ThrottledTokenObtainPairView(TokenObtainPairView):
    serializer_class = TwoFactorTokenObtainPairSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'


# Rate-limited token refresh
class ThrottledTokenRefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]

def liveness(request):
    """Lightweight ALB health check — no DB hit, fast 200.

    A brief RDS blip shouldn't flap ECS tasks. Use /health/ for a deeper check.
    """
    return HttpResponse("OK", status=200)


def health_check(request):
    """Deep health check including DB connectivity, for monitoring."""
    try:
        db_conn = connections['default']
        db_conn.cursor()
    except OperationalError:
        return HttpResponse("Database unreachable", status=503)
    return HttpResponse("OK", status=200)

router = DefaultRouter()
router.register(r'jobs', JobViewSet, basename='job')
router.register(r'rooms', RoomViewSet, basename='room')
router.register(r'items', ItemViewSet, basename='item')
router.register(r'vehicles', VehicleViewSet, basename='vehicle')
router.register(r'services', ServiceViewSet, basename='service')
router.register(r'events', EventViewSet, basename='event')

urlpatterns = [
    path('', liveness, name='liveness'),
    path('health/', health_check, name='health-check'),
    path('admin/', admin_site.urls),

    path('api/', include(router.urls)),
    path('api/token/', ThrottledTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', ThrottledTokenRefreshView.as_view(), name='token_refresh'),
    path('api/register/', RegisterView.as_view(), name='register'),
    path('api/social-login/', SocialLoginView.as_view(), name='social-login'),
    path('api/password-reset/', PasswordResetRequestView.as_view(), name='password_reset'),
    path('api/password-reset/confirm/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('api/change-password/', ChangePasswordView.as_view(), name='change_password'),
    path('api/chatbot/', ChatbotView.as_view(), name='chatbot'),

    # Two-factor authentication (API)
    path('api/token/verify-2fa/', TwoFactorLoginVerifyView.as_view(), name='token_verify_2fa'),
    path('api/security/2fa/enable/', Enable2FAView.as_view(), name='security_2fa_enable'),
    path('api/security/2fa/confirm/', Confirm2FAView.as_view(), name='security_2fa_confirm'),
    path('api/security/2fa/disable/', Disable2FAView.as_view(), name='security_2fa_disable'),
    path('api/security/2fa/status/', TwoFAStatusView.as_view(), name='security_2fa_status'),
    path('api/verify-contact-email/', VerifyContactEmailView.as_view(), name='verify-contact-email'),
    path('accounts/', include('allauth.urls')),
    
    path('api/listings/', UnifiedListingView.as_view(), name='listings-list'),
    path('api/listings/my/', MyListingsView.as_view(), name='listings-my'),
    path('api/listings/my-applications/', MyApplicationsView.as_view(), name='listings-my-applications'),
    path('api/listings/my-room-applications/', MyRoomApplicationsView.as_view(), name='listings-my-room-applications'),
    path('api/listings/received-applications/', ReceivedApplicationsView.as_view(), name='listings-received-applications'),
    path('api/listings/saved/', MySavedListingsView.as_view(), name='listings-saved'),
    path('api/listings/<str:type_str>/<str:pk>/save/', ToggleSavedListingView.as_view(), name='listings-save-toggle'),
    path('api/listings/export/', ExportListingsView.as_view(), name='listings-export'),
    path('api/dashboard/', DashboardView.as_view(), name='dashboard-data'),
    path('api/dashboard/summary/', DashboardSummaryView.as_view(), name='dashboard-summary'),
    path('api/jobs/<str:pk>/applications/', ListingApplicationsView.as_view(), name='job-applications'),
    path('api/rooms/<str:pk>/applications/', RoomApplicationsView.as_view(), name='room-applications'),
    path('api/applications/<int:pk>/status/', UpdateApplicationStatusView.as_view(), name='application-status-update'),
    path('api/room-applications/<int:pk>/status/', UpdateRoomApplicationStatusView.as_view(), name='room-application-status-update'),
    
    
    path('api/messages/send/', MessageCreateView.as_view(), name='message-send'),
    path('api/chat/my-chats/', MyChatsView.as_view(), name='my-chats'),
    path('api/chat/mark-all-read/', MarkAllChatsReadView.as_view(), name='chat-mark-all-read'),
    path('api/chat/<str:room_name>/history/', RoomHistoryView.as_view(), name='chat-history'),
    path('api/chat/<str:room_name>/upload/', RoomMessageUploadView.as_view(), name='chat-upload'),
    path('api/profile/', ProfileView.as_view(), name='profile'),
    path('api/notifications/', NotificationView.as_view(), name='notifications'),
    path('api/notifications/<int:pk>/read/', NotificationView.as_view(), name='notification-read'),
    path('api/contact/', ContactView.as_view(), name='contact'),

    # Community feed
    path('api/feed/', FeedListCreateView.as_view(), name='feed-list-create'),
    path('api/feed/<int:pk>/', FeedPostDetailView.as_view(), name='feed-detail'),
    path('api/feed/<int:pk>/like/', FeedLikeToggleView.as_view(), name='feed-like'),
    path('api/feed/<int:pk>/comments/', FeedCommentListCreateView.as_view(), name='feed-comments'),
    path('api/feed/comments/<int:pk>/', FeedCommentDetailView.as_view(), name='feed-comment-detail'),
    path('api/feed/<int:pk>/report/', FeedPostReportView.as_view(), name='feed-report'),
    path('api/feed/reports/', AdminReportListView.as_view(), name='feed-reports-list'),
    path('api/feed/reports/<int:pk>/action/', AdminReportActionView.as_view(), name='feed-report-action'),
    path('api/feed/bookmarks/', FeedBookmarkListView.as_view(), name='feed-bookmarks-list'),
    path('api/feed/<int:pk>/bookmark/', FeedBookmarkView.as_view(), name='feed-bookmark'),
    path('api/feed/<int:pk>/pin/', FeedPinToggleView.as_view(), name='feed-pin'),
    path('api/feed/hashtags/trending/', FeedHashtagTrendingView.as_view(), name='feed-hashtags-trending'),
    path('api/feed/categories/counts/', FeedCategoryCountsView.as_view(), name='feed-category-counts'),

    # Marketplace cross-category endpoints
    path('api/marketplace/browse/', MarketplaceBrowseView.as_view(), name='marketplace-browse'),
    path('api/marketplace/categories/counts/', MarketplaceCategoryCountsView.as_view(), name='marketplace-category-counts'),
    path('api/marketplace/<str:category>/<int:pk>/inquire/', MarketplaceInquiryCreateView.as_view(), name='marketplace-inquire'),
    path('api/marketplace/inquiries/mine/', MyMarketplaceInquiriesView.as_view(), name='marketplace-my-inquiries'),
    path('api/marketplace/inquiries/<int:pk>/read/', MarketplaceInquiryMarkReadView.as_view(), name='marketplace-inquiry-read'),
]

# Serve media files locally only in development (S3 handles this in production)
if hasattr(settings, 'MEDIA_ROOT'):
    urlpatterns += [
        re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
    ]
