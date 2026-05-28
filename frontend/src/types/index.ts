export interface UserProfile {
  id: number;
  email?: string;
  first_name?: string;
  last_name?: string;
  display_name?: string;
  location?: string;
  phone_number?: string;
  contact_email?: string;
  company_name?: string;
  bio?: string;
  show_email?: boolean;
  show_phone?: boolean;
  is_contact_email_verified?: boolean;
  is_verified?: boolean;
  is_staff?: boolean;
  profile_picture?: string | null;
}

export interface Listing {
  id: string | number;
  title: string;
  type: 'job' | 'room';
  location: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  cover_image?: string;
  owner_is_verified?: boolean;
  slug?: string;
  // Job-specific fields
  salary_range?: string;
  job_type?: string;
  job_slug?: string;
  job?: number;
  // Room-specific fields
  price_per_week?: number;
  room_type?: string;
  room_slug?: string;
  room?: number;
  is_saved?: boolean;
}

export interface Application {
  id: number;
  status: string;
  applied_at: string;
  created_at?: string;
  job_title: string;
  job_location: string;
  job_slug?: string;
  job?: number;
}

export interface RoomApplication {
  id: number;
  status: string;
  applied_at: string;
  created_at?: string;
  room_title: string;
  room_location: string;
  room_slug?: string;
  room?: number;
}

export interface ReceivedApplication {
  id: number;
  listing_type: 'job' | 'room';
  listing_title: string;
  listing_slug?: string;
  listing_id?: string | number;
  applicant_name?: string;
  applicant_email?: string;
  applicant_is_verified?: boolean;
  applicant_id?: number;
  status: string;
  applied_at: string;
  created_at?: string;
}

// ──────────────────────────────────────────────────────────────────
// Community Feed
// ──────────────────────────────────────────────────────────────────

export type FeedReaction = 'like' | 'love' | 'insightful' | 'celebrate' | 'support';

export type FeedCategory =
  | 'question'
  | 'tip'
  | 'looking_for'
  | 'recommendation'
  | 'announcement'
  | 'discussion';

export type FeedSort = 'latest' | 'trending' | 'unanswered';

export type FeedView = '' | 'mine' | 'saved';

export interface FeedHashtag {
  name: string;
  slug: string;
  count?: number;
}

export interface FeedPost {
  id: number;
  content: string;
  images: string[];
  is_anonymous: boolean;
  is_hidden: boolean;
  is_pinned: boolean;
  category: FeedCategory;
  answered_at: string | null;
  tags: { name: string; slug: string }[];
  created_at: string;
  author_id: number | null;
  author_name: string;
  author_is_verified: boolean;
  likes_count: number;
  comments_count: number;
  liked_by_me: boolean;
  my_reaction: FeedReaction | null;
  is_mine: boolean;
  bookmarked_by_me: boolean;
  admin_note?: string;
}

export interface FeedComment {
  id: number;
  content: string;
  created_at: string;
  author_id: number;
  author_name: string;
  author_is_verified: boolean;
  is_mine: boolean;
}

export interface FeedCategoryCounts {
  question: number;
  tip: number;
  looking_for: number;
  recommendation: number;
  announcement: number;
  discussion: number;
  _total: number;
  _unanswered: number;
  _mine?: number;
  _saved?: number;
}
