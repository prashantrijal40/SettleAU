from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager
from core.validators import validate_resume_file, validate_image_file
from core.storages import PrivateMediaStorage

class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Users must have an email address')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra_fields)

class CustomUser(AbstractUser):
    username = None
    email = models.EmailField(unique=True)
    display_name = models.CharField(max_length=150, blank=True, null=True)
    location = models.CharField(max_length=255, blank=True, null=True)
    
    # New Profile Fields
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    contact_email = models.EmailField(blank=True, null=True)
    company_name = models.CharField(max_length=255, blank=True, null=True)
    bio = models.TextField(max_length=1000, blank=True, null=True)
    
    # Privacy Toggles
    show_email = models.BooleanField(default=False)
    show_phone = models.BooleanField(default=False)
    
    is_verified = models.BooleanField(default=False)
    is_contact_email_verified = models.BooleanField(default=False)

    profile_picture = models.ImageField(
        upload_to='profile_pics/',
        blank=True,
        null=True,
        validators=[validate_image_file],
    )

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    objects = CustomUserManager()

    def save(self, *args, **kwargs):
        if not self.display_name:
            if self.first_name:
                self.display_name = f"{self.first_name} {self.last_name}".strip()
            
            # If still empty (e.g. both first and last name are empty)
            if not self.display_name:
                import uuid
                self.display_name = f"user_{uuid.uuid4().hex[:8]}"
        super().save(*args, **kwargs)

    def __str__(self):
        return self.email


class UserRole(models.Model):
    """RBAC role assignment — each user can hold one or more roles."""

    class Role(models.TextChoices):
        SEEKER = 'seeker', 'Seeker'
        EMPLOYER = 'employer', 'Employer'
        LANDLORD = 'landlord', 'Landlord'
        MODERATOR = 'moderator', 'Moderator'
        ADMIN = 'admin', 'Admin'

    user = models.ForeignKey(
        CustomUser,
        on_delete=models.CASCADE,
        related_name='roles',
    )
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.SEEKER,
    )
    granted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'role')
        verbose_name = 'User Role'
        verbose_name_plural = 'User Roles'

    def __str__(self):
        return f'{self.user.email} — {self.get_role_display()}'

class EmployerProfile(models.Model):
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='employer_profile')
    company_name = models.CharField(max_length=255, blank=True)
    website = models.URLField(blank=True)

    def __str__(self):
        return self.company_name or f"Employer {self.user.email}"

class SeekerProfile(models.Model):
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='seeker_profile')
    bio = models.TextField(blank=True, max_length=5000)
    resume = models.FileField(
        storage=PrivateMediaStorage(),
        upload_to='resumes/',
        blank=True,
        null=True,
        validators=[validate_resume_file],
    )

    def __str__(self):
        return f"Seeker {self.user.email}"

class Message(models.Model):
    sender = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='received_messages')
    content = models.TextField(max_length=4000)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"From {self.sender.email} to {self.receiver.email}"

class RoomMessage(models.Model):
    room_name = models.CharField(max_length=255, db_index=True)
    sender = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='room_messages')
    sender_name = models.CharField(max_length=255)
    message = models.TextField(blank=True, default="", max_length=4000)
    attachment = models.ImageField(
        storage=PrivateMediaStorage(),
        upload_to='chat_attachments/',
        blank=True,
        null=True,
        validators=[validate_image_file],
    )
    timestamp = models.DateTimeField(auto_now_add=True)
    is_edited = models.BooleanField(default=False)
    is_deleted = models.BooleanField(default=False)
    liked_by = models.ManyToManyField(CustomUser, related_name='liked_room_messages', blank=True)

    # Delivery state (1-on-1 chats: single counterparty)
    delivered_at = models.DateTimeField(null=True, blank=True)
    read_at = models.DateTimeField(null=True, blank=True)

    # Cached Open Graph metadata for the first URL in the message
    link_url = models.URLField(max_length=2048, blank=True, default="")
    link_title = models.CharField(max_length=512, blank=True, default="")
    link_description = models.TextField(blank=True, default="")
    link_image = models.URLField(max_length=2048, blank=True, default="")
    link_site_name = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"[{self.room_name}] {self.sender_name}: {self.message[:20]}"

class Notification(models.Model):
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='notifications')
    message = models.CharField(max_length=255)
    target_url = models.CharField(max_length=255, blank=True, null=True)
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} - {self.message}"


class FeedPost(models.Model):
    """Community feed post — text and optional image, by any authenticated user."""
    CATEGORY_CHOICES = [
        ('question', 'Question'),
        ('tip', 'Tip'),
        ('looking_for', 'Looking for'),
        ('recommendation', 'Recommendation'),
        ('announcement', 'Announcement'),
        ('discussion', 'Discussion'),
    ]
    author = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='feed_posts')
    content = models.TextField(max_length=4000)
    is_anonymous = models.BooleanField(default=False)
    is_hidden = models.BooleanField(default=False)
    is_pinned = models.BooleanField(default=False, db_index=True)
    category = models.CharField(
        max_length=20, choices=CATEGORY_CHOICES, default='discussion', db_index=True
    )
    answered_at = models.DateTimeField(blank=True, null=True)
    admin_note = models.TextField(max_length=2000, blank=True, default='')
    tags = models.ManyToManyField('Hashtag', blank=True, related_name='posts')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-is_pinned', '-created_at']
        indexes = [
            models.Index(fields=['category', '-created_at']),
            models.Index(fields=['-is_pinned', '-created_at']),
        ]

    def __str__(self):
        return f"{self.author.email}: {self.content[:50]}"


class Hashtag(models.Model):
    """Community feed hashtag — extracted from post content on save."""
    name = models.CharField(max_length=64, unique=True, db_index=True)
    slug = models.SlugField(max_length=80, unique=True)
    usage_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-usage_count', 'name']

    def __str__(self):
        return f"#{self.name}"


class FeedBookmark(models.Model):
    """Per-user saved/bookmarked feed posts."""
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='feed_bookmarks')
    post = models.ForeignKey(FeedPost, on_delete=models.CASCADE, related_name='bookmarks')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        unique_together = ('user', 'post')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} ★ Post {self.post_id}"


class FeedPostImage(models.Model):
    post = models.ForeignKey(FeedPost, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(
        upload_to='feed/',
        validators=[validate_image_file],
    )
    created_at = models.DateTimeField(auto_now_add=True)


class FeedPostReport(models.Model):
    post = models.ForeignKey(FeedPost, on_delete=models.CASCADE, related_name='reports')
    reporter = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='feed_reports')
    reason = models.TextField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    is_resolved = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Report by {self.reporter.email} on Post {self.post.id}"


class FeedLike(models.Model):
    REACTION_CHOICES = [
        ('like', 'Like'),
        ('love', 'Love'),
        ('insightful', 'Insightful'),
        ('celebrate', 'Celebrate'),
        ('support', 'Support'),
    ]
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='feed_likes')
    post = models.ForeignKey(FeedPost, on_delete=models.CASCADE, related_name='likes')
    reaction_type = models.CharField(max_length=20, choices=REACTION_CHOICES, default='like')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'post')


class FeedComment(models.Model):
    post = models.ForeignKey(FeedPost, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='feed_comments')
    content = models.TextField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.author.email}: {self.content[:50]}"
