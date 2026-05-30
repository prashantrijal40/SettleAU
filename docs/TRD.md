# Technical Requirements Document (TRD) - SettleAU

## 1. System Architecture
The SettleAU platform is designed as a decoupled, multi-client system consisting of a central API backend, a web frontend, and a cross-platform mobile application.

### 1.1 Backend
- **Framework:** Django (Python) with Django REST Framework (DRF) and Django Channels for WebSockets.
- **Database:** SQLite (Development) / PostgreSQL (Target Production).
- **Caching & Broker:** Redis (used for WebSockets channel layer and Celery task broker).
- **Asynchronous Tasks:** Celery for background processing (e.g., email dispatch, image processing, geo-coding).

### 1.2 Frontend (Web)
- **Framework:** Next.js (React) utilizing Server-Side Rendering (SSR) and Client-Side Rendering (CSR) patterns.
- **Styling:** Vanilla CSS / Tailwind CSS integrated via PostCSS.
- **State Management & Fetching:** SWR for data fetching and React Context for global state (e.g., authentication).

### 1.3 Mobile Application
- **Framework:** Flutter (Dart).
- **Target Platforms:** iOS and Android.
- **Architecture:** BLoC / Provider pattern for state management, interacting with the central Django API.

## 2. API & Data Access
- **RESTful API:** Core CRUD operations are exposed via standard REST endpoints using JSON formatting.
- **WebSockets:** Real-time data transmission for 1-on-1 chat (`/ws/chat/`) and real-time notifications.
- **Authentication:** JSON Web Tokens (JWT) using `djangorestframework-simplejwt`. Tokens are passed via `Authorization: Bearer <token>` headers, and appended to WebSocket connection strings where necessary.

## 3. Data Models & Storage
- **Media Storage:** Configured to use a `PrivateMediaStorage` backend (likely AWS S3 in production) to handle sensitive files such as Resumes and Chat Attachments.
- **Geo-Coding:** Address resolution uses Nominatim (OpenStreetMap) to automatically convert text locations into `latitude` and `longitude` during listing creation.
- **Rich Text & Metadata:** Open Graph metadata extraction for URLs shared in messages (Link Previews).

## 4. Security Protocols
- **Role-Based Access Control (RBAC):** Granular permissions ensuring Seekers cannot post Jobs, and only listing owners can edit/delete their listings.
- **File Validation:** Strict validators (`validate_image_file`, `validate_resume_file`) check file types, extensions, and size limits before saving to disk/storage.
- **Data Privacy:** Sensitive user details (email, phone) can be toggled via `show_email` and `show_phone` privacy settings.

## 5. Development & Deployment Operations
- **Containerization:** Dockerfiles exist for both the frontend and backend, enabling reproducible builds.
- **Environment Management:** Configurations are driven by `.env` variables (e.g., Database URLs, JWT secrets, Redis URLs).
- **Local Launcher:** A `start_local.sh` script automates booting the Next.js dev server and the Django `runserver` via terminal multiplexing.
