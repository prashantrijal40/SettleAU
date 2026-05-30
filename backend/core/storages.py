from storages.backends.s3boto3 import S3Boto3Storage
from whitenoise.storage import CompressedManifestStaticFilesStorage


class PrivateMediaStorage(S3Boto3Storage):
    """
    Storage backend for private assets like chat attachments and resumes.
    Bypasses the custom CDN domain to generate secure, temporary presigned URLs.
    """
    custom_domain = None
    querystring_auth = True


class WhiteNoiseStaticFilesStorage(CompressedManifestStaticFilesStorage):
    """Production static-file storage for the Django admin + Unfold assets.

    Compressed manifest storage makes ``collectstatic`` emit content-hashed,
    pre-compressed (gzip + brotli) files, which WhiteNoise then serves with
    immutable far-future ``Cache-Control`` headers. The browser caches them across
    admin navigations instead of re-downloading the (heavy) CSS/JS on every page —
    the biggest single win for perceived admin load speed.
    """

    # Don't hard-fail a render if a template references a static file missing from
    # the manifest (e.g. an optional third-party asset); fall back to the un-hashed
    # path so one stale reference can't 500 the whole admin.
    manifest_strict = False
