"""
File upload validators, phone validator, and HTML sanitization helpers for SettleAU.

Used in serializers, models, and views to enforce:
- Maximum file size
- Allowed content types (images, documents)
- Maximum number of gallery images per listing
- Australian phone number format
- HTML sanitization (bleach) for user-generated content
"""
import re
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


# ── Image validators ─────────────────────────────────────────────────

def validate_image_magic_number(file):
    """
    Verify the file is actually an image by reading its header bytes via Pillow.
    Prevents a spoofed Content-Type bypass.
    """
    from PIL import Image as PilImage
    try:
        file.seek(0)
        img = PilImage.open(file)
        img.verify()
        file.seek(0)
    except Exception:
        raise ValidationError(
            'The uploaded file is not a valid image. Please upload a JPEG, PNG, GIF, or WebP.'
        )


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

    validate_image_magic_number(file)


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


# ── Australian phone validator ────────────────────────────────────────
# Accepts: +61xxxxxxxxx, +61 xxx xxx xxx, 04xxxxxxxx, 0x xxxx xxxx, 0x-xxxx-xxxx
_AU_PHONE_RE = re.compile(
    r'^(\+61[\s\-]?)?'
    r'(0?[2-578])'
    r'[\s\-]?\d{4}'
    r'[\s\-]?\d{4}$'
)


def validate_australian_phone(value):
    """
    Validate Australian phone number formats.
    Examples: 0412 345 678, +61 412 345 678, 0299998888
    Blank values are allowed — call separately if required.
    """
    if not value:
        return
    if not _AU_PHONE_RE.match(value.strip()):
        raise ValidationError(
            'Enter a valid Australian phone number (e.g. 0412 345 678 or +61 412 345 678).'
        )


# ── HTML sanitization helpers (bleach) ────────────────────────────────

def sanitize_html(value: str, *, strip: bool = True) -> str:
    """
    Strip all HTML tags from a plain-text field value.
    Use for: names, bios, locations, comments, messages, cover letters.
    """
    if not value:
        return value
    import bleach
    return bleach.clean(value, tags=[], attributes={}, strip=strip)


# Tags allowed in ReactQuill rich-text output (listing descriptions)
_RICH_ALLOWED_TAGS = [
    'p', 'br', 'strong', 'em', 'u', 's', 'b', 'i',
    'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'blockquote',
    'a', 'span',
]
_RICH_ALLOWED_ATTRS = {
    'a': ['href', 'title', 'rel'],
    'span': ['class'],
}


def sanitize_rich_html(value: str) -> str:
    """
    Sanitize rich-text HTML from ReactQuill — keeps safe formatting tags only.
    Use for: listing description, requirements fields.
    """
    if not value:
        return value
    import bleach
    return bleach.clean(
        value,
        tags=_RICH_ALLOWED_TAGS,
        attributes=_RICH_ALLOWED_ATTRS,
        strip=True,
    )
