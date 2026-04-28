from django.contrib import admin
from .models import CustomUser, EmployerProfile, SeekerProfile, Message

@admin.register(CustomUser)
class CustomUserAdmin(admin.ModelAdmin):
    list_display = ('email', 'is_staff', 'is_superuser', 'is_active', 'date_joined')
    search_fields = ('email',)
    list_filter = ('is_staff', 'is_superuser', 'is_active')

admin.site.register(EmployerProfile)
admin.site.register(SeekerProfile)
admin.site.register(Message)
