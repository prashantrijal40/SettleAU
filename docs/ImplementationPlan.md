# Implementation Plan - SettleAU

This document outlines the phased implementation strategy for the SettleAU platform, covering the Backend (Django), Web Frontend (Next.js), and Mobile App (Flutter).

## Phase 1: Foundation & Authentication
**Goal:** Establish the core infrastructure and user identity management.
- Set up Django project with PostgreSQL/SQLite.
- Implement `CustomUser` extending `AbstractUser`.
- Create JWT authentication endpoints (`TokenObtainPairView`, `TokenRefreshView`).
- Develop Role-Based Access Control (RBAC) and basic `SeekerProfile` / `EmployerProfile` models.
- Set up Next.js frontend with SWR for data fetching and NextAuth / Custom Context for session management.
- Build mobile (Flutter) authentication flows and secure token storage.

## Phase 2: Core Listings & Geolocation
**Goal:** Allow users to create, browse, and filter jobs and properties.
- Implement the `BaseListing` abstract model.
- Integrate Nominatim OpenStreetMap API for automated geocoding of location strings.
- Develop `JobListing` and `RoomListing` endpoints with filtering capabilities (by type, location, price).
- Build the Generic `ListingImage` model to support galleries for any listing type.
- **Frontend/Mobile:** Develop masonry grids and list views for browsing. Implement the detailed listing view pages.

## Phase 3: Marketplace Expansion
**Goal:** Broaden the platform to support peer-to-peer commerce and services.
- Extend `BaseListing` to include `ItemListing`, `VehicleListing`, `ServiceListing`, and `EventListing`.
- Implement `SavedListing` (Bookmarks) functionality across all listing types using Django ContentTypes (GenericForeignKeys).
- Create the `MarketplaceInquiry` system for fast, one-shot initial contact from potential buyers/attendees.

## Phase 4: Real-Time Communication
**Goal:** Enable seamless, instant messaging between users.
- Configure Redis and Django Channels for WebSocket support.
- Implement the `RoomMessage` model to store chat history.
- Build the `/ws/chat/` consumer to handle real-time dispatch, read receipts (`delivered_at`, `read_at`), and presence.
- Integrate Open Graph parsing for link previews within chat messages.
- **Frontend/Mobile:** Build the real-time chat UI, handling WebSocket lifecycle events (connect, disconnect, reconnect).

## Phase 5: Community Feed & Engagement
**Goal:** Foster a sense of community for users settling in Australia.
- Develop the `FeedPost`, `FeedComment`, and `FeedLike` models.
- Implement automatic hashtag extraction and the `Hashtag` model for categorization.
- Add reporting/moderation tools (`FeedPostReport`) to maintain community standards.
- Build the interactive Community Feed UI on both Web and Mobile clients.

## Phase 6: Optimization & Production Readiness
**Goal:** Prepare the platform for scale and high traffic.
- Transition background tasks (email delivery, geocoding) to Celery workers to unblock HTTP requests.
- Configure `PrivateMediaStorage` using AWS S3 for scalable asset hosting.
- Implement comprehensive caching strategies for heavily accessed endpoints (e.g., Feed, public listings).
- Containerize the application using Docker and deploy via CI/CD pipelines.
