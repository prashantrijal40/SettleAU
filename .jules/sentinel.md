## 2026-05-09 - Mass Assignment in DRF Serializers
**Vulnerability:** A mass assignment vulnerability existed in `UserSerializer` where users could bypass email verification by providing `{"is_verified": true, "is_contact_email_verified": true}` during registration.
**Learning:** DRF ModelSerializers will allow any writeable model field to be set via API payloads unless explicitly marked as read-only. We must carefully consider which boolean status fields should be protected from client input.
**Prevention:** Always use `extra_kwargs` with `{'read_only': True}` or `read_only_fields` for internal status flags like verification, admin status, and permissions.
