"""
RBAC permission classes for SettleAU.

Usage in views:
    from users.permissions import HasRole
    
    class MyEmployerView(APIView):
        permission_classes = [IsAuthenticated, HasRole('employer')]
    
    class ModeratorDashboard(APIView):
        permission_classes = [IsAuthenticated, HasRole('moderator', 'admin')]
"""
from rest_framework.permissions import BasePermission


class HasRole(BasePermission):
    """
    Grants access if the user holds at least one of the specified roles.
    
    Staff/superusers always pass (they have implicit full access).
    
    Usage:
        HasRole('employer')
        HasRole('moderator', 'admin')
    """

    def __init__(self, *required_roles):
        self.required_roles = set(required_roles)

    def __call__(self):
        """DRF instantiates permission classes; return self so it works both ways."""
        return self

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        # Superusers and staff bypass role checks
        if user.is_superuser or user.is_staff:
            return True

        # Check if user has at least one required role
        return user.roles.filter(role__in=self.required_roles).exists()


class IsEmployer(BasePermission):
    """Shortcut: user must be an employer (or staff/superuser)."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser or user.is_staff:
            return True
        return user.roles.filter(role='employer').exists()


class IsLandlord(BasePermission):
    """Shortcut: user must be a landlord (or staff/superuser)."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser or user.is_staff:
            return True
        return user.roles.filter(role='landlord').exists()


class IsModerator(BasePermission):
    """Shortcut: user must be a moderator or admin (or staff/superuser)."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser or user.is_staff:
            return True
        return user.roles.filter(role__in=('moderator', 'admin')).exists()
