# UI/UX Brief - SettleAU

## 1. Design Philosophy
SettleAU's design focuses on approachability, clarity, and trust. Because the platform serves people in a transitional phase of their lives (moving to a new country/city), the interface must be intuitive, minimizing cognitive load while maximizing discoverability of essential services (Jobs, Housing, Marketplace).

## 2. Core Layout & Navigation
- **Global Navigation Bar:** Always visible at the top, housing the logo (Home), primary modules (Jobs, Rooms, Marketplace, Community Feed), global search bar, Notification Bell (with unread badges), and the User Profile dropdown.
- **Mobile Responsiveness:** A bottom navigation bar replaces the top navigation on mobile screens, providing ergonomic thumb access to Home, Search, Messages, and Profile.
- **Content Grids:** Listings (Jobs, Rooms, Marketplace items) are displayed in responsive masonry or flex grids.

## 3. Component Design

### 3.1 Listing Cards
- **Visuals First:** For Rooms, Marketplace Items, and Vehicles, a high-quality cover image dominates the top of the card.
- **Key Information:** Title, Price, Location, and a brief description snippet are prioritized.
- **Interaction:** Hover effects (e.g., slight elevation/shadow increase) indicate interactivity. A Quick Save/Bookmark icon allows users to save listings without leaving the page.

### 3.2 Real-Time Chat Interface (`/chat`)
- **Familiar Chat UI:** Modeled after standard messaging apps. Left pane shows the Inbox (list of active conversations with latest message previews). Right pane shows the active chat room.
- **Message Bubbles:** Outgoing messages align right (primary brand color), incoming messages align left (neutral gray).
- **Rich Media Support:** Image attachments and Open Graph link previews are rendered directly within the chat timeline.

### 3.3 Community Feed (`/feed`)
- **Categorized Feeds:** A segmented control or sidebar allows filtering the feed by "Questions," "Tips," or "Announcements."
- **Social Proof:** Reactions (Like, Love, Insightful) and comment counts are clearly visible beneath each post to encourage interaction.
- **Pinning & Tagging:** Important community guidelines or announcements are visually distinct (pinned). Hashtags act as clickable filters.

## 4. Typography & Color Palette
- **Typography:** Modern, legible sans-serif fonts (e.g., Inter, Roboto, or system defaults) for optimal readability across various devices and screen sizes.
- **Colors:**
  - **Primary:** A trustworthy and energetic brand color (typically a vibrant blue or green, indicative of "settling" and growth).
  - **Background:** Clean white or light gray for the main canvas to make content pop.
  - **Accents:** Semantic colors for states (Red for errors/alerts, Green for success, Orange for pending).
- **Dark Mode:** A complete dark theme implementation utilizing deep grays (not pure black) to reduce eye strain in low-light environments.

## 5. Accessibility & Inclusivity
- **Contrast Ratios:** Ensure text and background colors meet WCAG AA standards.
- **Aria Labels:** Screen reader compatibility across all interactive elements.
- **Form Validation:** Real-time, clear error messaging on forms (e.g., Registration, Application submission) to prevent user frustration.
