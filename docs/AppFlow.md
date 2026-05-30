# App Flow - SettleAU

## 1. Onboarding Journey
1. **Landing Page (`/`)**: Users are presented with the value proposition of SettleAU and can navigate to the Marketplace, Jobs, or Rooms, or choose to Sign Up/Log In.
2. **Registration (`/register`)**:
   - User inputs email, password, and basic details.
   - A verification email is dispatched.
3. **Verification (`/verify-email`)**: User clicks the link in their email to activate the account.
4. **Profile Setup (`/profile`)**:
   - **Seeker**: Uploads resume, adds bio and skills.
   - **Employer/Landlord**: Fills in company details or property contact information.

## 2. Core User Flows

### 2.1 Browsing & Discovery
- **Marketplace (`/marketplace`)**: 
  - Users filter through subcategories (Furniture, Vehicles, Services, Events).
  - Clicking an item opens the Detailed View (`/listing/[id]`).
- **Jobs & Rooms**: 
  - Users filter by job type (Full-time, Part-time) or room type (Studio, Shared).
  - Search leverages geo-coordinates to display listings near the user's location.

### 2.2 Interaction & Application
- **Applying for a Job/Room**:
  - Authenticated user views a listing.
  - Clicks "Apply".
  - Fills out a brief application form (Cover letter, Contact info, Move-in date, etc.).
  - The listing owner receives a System Notification.
- **Marketplace Inquiry**:
  - Buyer views an item.
  - Clicks "Contact Seller".
  - Fills out the Marketplace Inquiry form.
  - A real-time chat room is created between the buyer and seller.

### 2.3 Real-Time Messaging (`/messages`)
- Users navigate to their Inbox to view ongoing conversations.
- Chat rooms display active 1-on-1 conversations (`/chat/[room]`).
- Users can send text and image attachments.
- Unread counts are displayed dynamically via the WebSocket connection.

### 2.4 Community Feed (`/feed`)
- Users navigate to the Community page.
- Users can post questions or tips.
- Other members interact by leaving comments or selecting reactions (Like, Love, Insightful, Support).
- Users can bookmark posts for later reading.

## 3. Account Management
- **Settings (`/settings`)**: Users manage privacy toggles (Show Email, Show Phone) and reset passwords (`/forgot-password`, `/reset-password`).
- **My Listings**: Landlords/Employers can view, edit, or deactivate their active listings and review incoming applications.
