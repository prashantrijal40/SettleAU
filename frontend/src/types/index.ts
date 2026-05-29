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
  type: 'job' | 'room' | 'item' | 'vehicle' | 'service' | 'event';
  location: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  cover_image?: string | null;
  gallery?: string[];
  owner_is_verified?: boolean;
  slug?: string | null;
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
  owner: number;
  owner_details?: {
    id: number;
    email?: string;
    display_name?: string;
    is_verified?: boolean;
  };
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

// ──────────────────────────────────────────────────────────────────
// Marketplace (cross-category browse + new categories)
// ──────────────────────────────────────────────────────────────────

export type MarketplaceCategory =
  | 'jobs'
  | 'rooms'
  | 'items'
  | 'vehicles'
  | 'services'
  | 'events';

export type MarketplaceSort = 'latest' | 'price_asc' | 'price_desc';

export interface MarketplaceCategoryCounts {
  jobs: number;
  rooms: number;
  items: number;
  vehicles: number;
  services: number;
  events: number;
  _total: number;
}

/** Shared shape any marketplace listing card consumes. Each category serializer
 *  adds its own specific fields on top of this. */
export interface MarketplaceListingBase {
  id: number;
  title: string;
  slug?: string | null;
  description: string;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  cover_image?: string | null;
  gallery?: string[];
  is_active: boolean;
  is_saved?: boolean;
  created_at: string;
  owner: number;
  owner_details?: {
    id: number;
    email?: string;
    display_name?: string;
    is_verified?: boolean;
  };
  category?: MarketplaceCategory;          // injected by /browse/
  category_label?: string;                  // injected by /browse/
  distance?: number | null;
}

export interface ItemListing extends MarketplaceListingBase {
  price: number;
  condition: 'NW' | 'LN' | 'US' | 'FR';
  subcategory: 'FN' | 'EL' | 'KT' | 'CL' | 'BK' | 'SP' | 'BB' | 'GD' | 'OT';
  is_negotiable: boolean;
  is_free: boolean;
  condition_display?: string;
  subcategory_display?: string;
}

export interface VehicleListing extends MarketplaceListingBase {
  price: number;
  subcategory: 'CR' | 'MC' | 'SC' | 'BC' | 'OT';
  make: string;
  model: string;
  year?: number | null;
  kms?: number | null;
  transmission: 'MN' | 'AT' | 'NA';
  fuel: 'PT' | 'DS' | 'EV' | 'HB' | 'NA';
  rego_expiry?: string | null;
  condition: 'NW' | 'UE' | 'UG' | 'UF' | 'FR';
  is_negotiable: boolean;
  subcategory_display?: string;
  transmission_display?: string;
  fuel_display?: string;
  condition_display?: string;
}

export interface ServiceListing extends MarketplaceListingBase {
  subcategory: 'TU' | 'PH' | 'BT' | 'HM' | 'CL' | 'MV' | 'LE' | 'FN' | 'CC' | 'IT' | 'OT';
  rate_type: 'HR' | 'FX' | 'QT';
  price?: number | null;
  availability: string;
  service_area: string;
  subcategory_display?: string;
  rate_type_display?: string;
}

export interface EventListing extends MarketplaceListingBase {
  subcategory: 'MU' | 'LG' | 'SP' | 'CU' | 'PR' | 'VL' | 'OT';
  starts_at: string;
  ends_at?: string | null;
  capacity?: number | null;
  is_free: boolean;
  price?: number | null;
  rsvp_url?: string;
  subcategory_display?: string;
}

/** Any of the marketplace listing types (used by the universal MarketplaceCard). */
export type AnyMarketplaceListing = (Listing | ItemListing | VehicleListing | ServiceListing | EventListing) & {
  category?: MarketplaceCategory;
  category_label?: string;
};

export interface MarketplaceBrowseResponse {
  total: number;
  limit: number;
  offset: number;
  category: MarketplaceCategory | 'all';
  results: AnyMarketplaceListing[];
}

export interface MarketplaceInquiry {
  id: number;
  content_type: number;
  object_id: number;
  sender: number | null;
  sender_email: string | null;
  sender_display_name: string | null;
  sender_name: string;
  contact_email: string;
  contact_phone: string;
  message: string;
  is_read: boolean;
  created_at: string;
  listing_type: string;
  listing_title: string;
}

// ──────────────────────────────────────────────────────────────────
// Dashboard
// ──────────────────────────────────────────────────────────────────

export interface DashboardSummary {
  listings: { total: number; active: number; closed: number };
  applicants: { total: number; pending: number };
  applications: { total: number };
  inquiries: { total: number; unread: number };
  saved: { total: number };
  reports?: { total: number };
  recent_applicants: ReceivedApplication[];
  recent_inquiries: MarketplaceInquiry[];
}
