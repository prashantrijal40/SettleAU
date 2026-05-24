from storages.backends.s3boto3 import S3Boto3Storage

class PrivateMediaStorage(S3Boto3Storage):
    """
    Storage backend for private assets like chat attachments and resumes.
    Bypasses the custom CDN domain to generate secure, temporary presigned URLs.
    """
    custom_domain = None
    querystring_auth = True
