# Product Requirements Document (PRD) - SettleAU

## 1. Product Vision & Overview
SettleAU is a comprehensive, multi-platform marketplace and community application designed to help people settling in Australia. By combining housing, employment, peer-to-peer marketplace trading, and community engagement in a single ecosystem, SettleAU aims to streamline the transition for newcomers, students, and locals alike. 

## 2. Target Audience
- **New Migrants & International Students:** Individuals arriving in Australia who need quick access to housing, jobs, and essential items.
- **Local Residents:** People looking to buy/sell items, find housemates, or discover local events.
- **Employers & Landlords:** Businesses and property owners seeking reliable candidates and tenants.
- **Service Providers:** Freelancers and businesses (tutors, cleaners, handymen) looking to offer their services.

## 3. User Personas
### 3.1 Seekers
Users looking for opportunities. They browse job listings, search for shared or private rooms, and engage in the community feed for advice.
### 3.2 Employers
Business entities or individuals posting job listings. They review applications, resumes, and contact candidates directly through the platform.
### 3.3 Landlords / Listers
Users who list properties, rooms, items, vehicles, or services. They manage their listings and communicate with interested parties via the in-app chat.

## 4. Core Features

### 4.1 Listings Ecosystem
A unified listing architecture supporting multiple categories:
- **Jobs:** Full-time, part-time, casual, and contract positions. Includes salary ranges and application tracking (with resume uploads).
- **Rooms/Housing:** Studio, shared, private, and entire houses. Includes rent pricing, amenities, and move-in dates.
- **Marketplace (Items & Vehicles):** Buying and selling new or used goods (furniture, electronics, cars, etc.). Includes condition, negotiability, and categories.
- **Services:** Local services categorized by type (tutoring, beauty, handywork) with hourly/fixed rates.
- **Events:** Community gatherings, meetups, and professional networking. Includes date, capacity, and RSVP links.

### 4.2 Real-Time Communication
- **1-on-1 Chat:** WebSocket-based real-time messaging between users (e.g., buyer and seller, employer and applicant).
- **Marketplace Inquiries:** Quick one-shot contact forms for unauthenticated or first-time interactions.
- **Notifications:** Real-time system notifications for new messages, application updates, and community interactions.

### 4.3 Community Feed
A social space for users to ask questions, share tips, and build connections.
- Features include posting (with images), categorized topics, hashtags, likes/reactions, comments, and post bookmarking.

### 4.4 User Profiles & Authentication
- Secure email-based registration with email/phone verification.
- Role-Based Access Control (RBAC) supporting Admin, Moderator, Seeker, Employer, and Landlord roles.
- Dedicated profile types for Employers (Company details) and Seekers (Resumes, Bio).

## 5. Success Metrics
- **User Growth:** Number of new registrations per month.
- **Engagement:** Daily Active Users (DAU) and Monthly Active Users (MAU) on the community feed and messaging system.
- **Liquidity:** Average time to fill a job vacancy or rent a room.
- **Retention:** Percentage of users who return to the platform after their first month.
