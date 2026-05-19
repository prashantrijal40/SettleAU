"""
File upload validators for SettleAU.

Used in serializers and models to enforce:
- Maximum file size
- Allowed content types (images, documents)
- Maximum number of gallery images per listing
"""
from django.core.exceptions import ValidationError


# ── Size limits ──────────────────────────────────────────────────────
MAX_IMAGE_SIZE_MB = 5
MAX_RESUME_SIZE_MB = 10
MAX_GALLERY_IMAGES = 10

MAX_IMAGE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024
MAX_RESUME_BYTES = MAX_RESUME_SIZE_MB * 1024 * 1024

# ── Allowed MIME types ───────────────────────────────────────────────
ALLOWED_IMAGE_TYPES = {
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
}

ALLOWED_RESUME_TYPES = {
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}


def validate_image_file(file):
    """Validate an uploaded image (cover images, gallery images, feed images)."""
    if file.size > MAX_IMAGE_BYTES:
        raise ValidationError(
            f'Image file too large. Maximum size is {MAX_IMAGE_SIZE_MB} MB '
            f'(uploaded: {file.size / (1024*1024):.1f} MB).'
        )

    content_type = getattr(file, 'content_type', '')
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise ValidationError(
            f'Unsupported image type: {content_type}. '
            f'Allowed types: JPEG, PNG, GIF, WebP.'
        )


def validate_resume_file(file):
    """Validate an uploaded resume (job applications)."""
    if file.size > MAX_RESUME_BYTES:
        raise ValidationError(
            f'Resume file too large. Maximum size is {MAX_RESUME_SIZE_MB} MB '
            f'(uploaded: {file.size / (1024*1024):.1f} MB).'
        )

    content_type = getattr(file, 'content_type', '')
    if content_type not in ALLOWED_RESUME_TYPES:
        raise ValidationError(
            f'Unsupported resume type: {content_type}. '
            f'Allowed types: PDF, DOC, DOCX.'
        )


def validate_gallery_count(listing_model_class, listing_id, max_count=MAX_GALLERY_IMAGES):
    """Check that a listing hasn't exceeded the maximum gallery image count."""
    from django.contrib.contenttypes.models import ContentType
    from listings.models import ListingImage

    ct = ContentType.objects.get_for_model(listing_model_class)
    current_count = ListingImage.objects.filter(
        content_type=ct, object_id=listing_id
    ).count()
    if current_count >= max_count:
        raise ValidationError(
            f'Maximum of {max_count} gallery images per listing. '
            f'You already have {current_count}.'
        )
