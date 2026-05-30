# Backend Schema - SettleAU

The backend schema is structured around a relational database (SQLite/PostgreSQL) managed by Django ORM. Below is an overview of the core entities and their relationships.

## 1. Core User Models

### CustomUser (extends `AbstractUser`)
- **Fields:** `email` (PK/Username), `password`, `display_name`, `location`, `phone_number`, `contact_email`, `company_name`, `bio`, `show_email`, `show_phone`, `is_verified`, `is_contact_email_verified`, `profile_picture`.
- **Purpose:** Central authentication and identity model.

### UserRole
- **Fields:** `user` (FK to CustomUser), `role` (Choices: seeker, employer, landlord, moderator, admin), `granted_at`.
- **Purpose:** RBAC mapping allowing users to hold multiple permission roles.

### Profiles
- **EmployerProfile:** `user` (OneToOne), `company_name`, `website`.
- **SeekerProfile:** `user` (OneToOne), `bio`, `resume` (Private Media).

## 2. Listings Core Models

### BaseListing (Abstract)
- **Fields:** `owner` (FK to CustomUser), `title`, `slug`, `description`, `location`, `latitude`, `longitude`, `cover_image`, `created_at`, `is_active`.
- **Behavior:** Automatically geocodes `location` into coordinates using Nominatim. Generates unique slugs.

### Listing Types (inherit from BaseListing)
- **JobListing:** `salary_range`, `job_type`, `requirements`, `images` (GenericRelation).
- **RoomListing:** `price_per_week`, `room_type`, `amenities`, `images` (GenericRelation).
- **ItemListing:** `price`, `condition`, `subcategory`, `is_negotiable`, `is_free`, `images`.
- **VehicleListing:** `price`, `subcategory`, `make`, `model`, `year`, `kms`, `transmission`, `fuel`, `rego_expiry`, `condition`, `is_negotiable`, `images`.
- **ServiceListing:** `subcategory`, `rate_type`, `price`, `availability`, `service_area`, `images`.
- **EventListing:** `subcategory`, `starts_at`, `ends_at`, `capacity`, `is_free`, `price`, `rsvp_url`, `images`.

### Listing Interactions
- **ListingImage:** `image`, `content_type`, `object_id`. (Generic ForeignKey allowing multiple images attached to any listing type).
- **SavedListing:** `user`, `content_type`, `object_id`. (Bookmarking system for any listing).

## 3. Application Models

### JobApplication
- **Fields:** `job` (FK to JobListing), `applicant` (FK to CustomUser), `applied_at`, `status`, `cover_letter`, `resume`, `phone`, `contact_email`, `years_experience`, `available_start`.

### RoomApplication
- **Fields:** `room` (FK to RoomListing), `applicant` (FK to CustomUser), `applied_at`, `status`, `message`, `phone`, `contact_email`, `occupation`, `monthly_income`, `move_in_date`.

## 4. Communication Models

### RoomMessage
- **Fields:** `room_name`, `sender` (FK to CustomUser), `sender_name`, `message`, `attachment`, `timestamp`, `is_edited`, `is_deleted`, `liked_by` (M2M).
- **Read Receipts:** `delivered_at`, `read_at`.
- **Open Graph Metadata:** `link_url`, `link_title`, `link_description`, `link_image`, `link_site_name`.
- **Purpose:** Core model driving the real-time WebSocket chat architecture.

### MarketplaceInquiry
- **Fields:** `content_type`, `object_id`, `sender` (FK to CustomUser, optional), `sender_name`, `contact_email`, `contact_phone`, `message`, `is_read`, `created_at`.
- **Purpose:** Initial contact point for any listing.

## 5. Community Feed Models

### FeedPost
- **Fields:** `author` (FK), `content`, `is_anonymous`, `is_hidden`, `is_pinned`, `category`, `answered_at`, `admin_note`, `tags` (M2M to Hashtag).

### Feed Interactions
- **Hashtag:** `name`, `slug`, `usage_count`.
- **FeedBookmark:** `user`, `post`.
- **FeedPostImage:** `post`, `image`.
- **FeedLike:** `user`, `post`, `reaction_type`.
- **FeedComment:** `post`, `author`, `content`.
- **FeedPostReport:** `post`, `reporter`, `reason`, `is_resolved`.
