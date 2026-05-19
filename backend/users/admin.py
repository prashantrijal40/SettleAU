from django.contrib import admin
from .models import CustomUser, EmployerProfile, SeekerProfile, Message, UserRole

@admin.register(CustomUser)
class CustomUserAdmin(admin.ModelAdmin):
    list_display = ('email', 'is_staff', 'is_superuser', 'is_active', 'date_joined')
    search_fields = ('email',)
    list_filter = ('is_staff', 'is_superuser', 'is_active')

@admin.register(UserRole)
class UserRoleAdmin(admin.ModelAdmin):
    list_display = ('user', 'role', 'granted_at')
    list_filter = ('role',)
    search_fields = ('user__email',)
    raw_id_fields = ('user',)

admin.site.register(EmployerProfile)
admin.site.register(SeekerProfile)
admin.site.register(Message)
