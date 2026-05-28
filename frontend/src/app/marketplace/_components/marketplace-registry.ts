/**
 * Marketplace category registry — single source of truth for icon, color tokens,
 * label, sub-category mapping, and shared formatting helpers.
 *
 * Adding a new category later: add an entry here + a backend ViewSet.
 * The rest of the UI is driven off this registry.
 */

import {
    Briefcase, Home, ShoppingBag, Car, Wrench, Calendar,
    type LucideIcon,
} from 'lucide-react';
import type {
    MarketplaceCategory, AnyMarketplaceListing, ItemListing, VehicleListing,
    ServiceListing, EventListing,
} from '../../../types';

export interface CategoryConfig {
    slug: MarketplaceCategory;
    label: string;
    pluralLabel: string;
    icon: LucideIcon;
    /** Tailwind colour tokens for badges, hero gradients, hover state */
    accent: {
        text: string;       // e.g. 'text-amber-700 dark:text-amber-300'
        tint: string;       // e.g. 'bg-amber-100 dark:bg-amber-500/15'
        border: string;     // e.g. 'border-amber-200/60 dark:border-amber-500/30'
        gradient: string;   // e.g. 'from-amber-500 to-orange-500'
        ring: string;       // e.g. 'ring-amber-500/30'
    };
    /** Detail-page URL helper given a listing id-or-slug */
    detailHref: (idOrSlug: string | number) => string;
    /** Marketplace browse URL filtered to this category */
    browseHref: () => string;
    /** Sub-categories: short value → human label */
    subcategories?: Record<string, string>;
    /** API list endpoint path (relative) */
    listEndpoint: string;
}

export const MARKETPLACE_REGISTRY: Record<MarketplaceCategory, CategoryConfig> = {
    jobs: {
        slug: 'jobs',
        label: 'Job',
        pluralLabel: 'Jobs',
        icon: Briefcase,
        accent: {
            text: 'text-sky-700 dark:text-sky-300',
            tint: 'bg-sky-100 dark:bg-sky-500/15',
            border: 'border-sky-200/60 dark:border-sky-500/30',
            gradient: 'from-sky-500 to-blue-600',
            ring: 'ring-sky-500/30',
        },
        detailHref: (id) => `/listing/job/${id}`,
        browseHref: () => '/marketplace?category=jobs',
        listEndpoint: '/api/jobs/',
    },
    rooms: {
        slug: 'rooms',
        label: 'Room',
        pluralLabel: 'Rooms',
        icon: Home,
        accent: {
            text: 'text-emerald-700 dark:text-emerald-300',
            tint: 'bg-emerald-100 dark:bg-emerald-500/15',
            border: 'border-emerald-200/60 dark:border-emerald-500/30',
            gradient: 'from-emerald-500 to-teal-600',
            ring: 'ring-emerald-500/30',
        },
        detailHref: (id) => `/listing/room/${id}`,
        browseHref: () => '/marketplace?category=rooms',
        listEndpoint: '/api/rooms/',
    },
    items: {
        slug: 'items',
        label: 'Item',
        pluralLabel: 'Items',
        icon: ShoppingBag,
        accent: {
            text: 'text-amber-700 dark:text-amber-300',
            tint: 'bg-amber-100 dark:bg-amber-500/15',
            border: 'border-amber-200/60 dark:border-amber-500/30',
            gradient: 'from-amber-500 to-orange-500',
            ring: 'ring-amber-500/30',
        },
        detailHref: (id) => `/listing/item/${id}`,
        browseHref: () => '/marketplace?category=items',
        listEndpoint: '/api/items/',
        subcategories: {
            FN: 'Furniture', EL: 'Electronics', KT: 'Kitchen & appliances',
            CL: 'Clothing', BK: 'Books & media', SP: 'Sports & outdoors',
            BB: 'Baby & kids', GD: 'Garden & DIY', OT: 'Other',
        },
    },
    vehicles: {
        slug: 'vehicles',
        label: 'Vehicle',
        pluralLabel: 'Vehicles',
        icon: Car,
        accent: {
            text: 'text-rose-700 dark:text-rose-300',
            tint: 'bg-rose-100 dark:bg-rose-500/15',
            border: 'border-rose-200/60 dark:border-rose-500/30',
            gradient: 'from-rose-500 to-pink-500',
            ring: 'ring-rose-500/30',
        },
        detailHref: (id) => `/listing/vehicle/${id}`,
        browseHref: () => '/marketplace?category=vehicles',
        listEndpoint: '/api/vehicles/',
        subcategories: {
            CR: 'Car', MC: 'Motorcycle', SC: 'Scooter', BC: 'Bicycle', OT: 'Other',
        },
    },
    services: {
        slug: 'services',
        label: 'Service',
        pluralLabel: 'Services',
        icon: Wrench,
        accent: {
            text: 'text-violet-700 dark:text-violet-300',
            tint: 'bg-violet-100 dark:bg-violet-500/15',
            border: 'border-violet-200/60 dark:border-violet-500/30',
            gradient: 'from-violet-500 to-fuchsia-500',
            ring: 'ring-violet-500/30',
        },
        detailHref: (id) => `/listing/service/${id}`,
        browseHref: () => '/marketplace?category=services',
        listEndpoint: '/api/services/',
        subcategories: {
            TU: 'Tutoring & education', PH: 'Photography & video',
            BT: 'Beauty & wellness', HM: 'Handyman & repairs',
            CL: 'Cleaning', MV: 'Moving & delivery',
            LE: 'Legal & migration', FN: 'Finance & accounting',
            CC: 'Childcare & pets', IT: 'IT & tech', OT: 'Other',
        },
    },
    events: {
        slug: 'events',
        label: 'Event',
        pluralLabel: 'Events',
        icon: Calendar,
        accent: {
            text: 'text-indigo-700 dark:text-indigo-300',
            tint: 'bg-indigo-100 dark:bg-indigo-500/15',
            border: 'border-indigo-200/60 dark:border-indigo-500/30',
            gradient: 'from-indigo-500 to-violet-600',
            ring: 'ring-indigo-500/30',
        },
        detailHref: (id) => `/listing/event/${id}`,
        browseHref: () => '/marketplace?category=events',
        listEndpoint: '/api/events/',
        subcategories: {
            MU: 'Meetup', LG: 'Language exchange', SP: 'Sports & fitness',
            CU: 'Cultural & arts', PR: 'Professional & networking',
            VL: 'Volunteer', OT: 'Other',
        },
    },
};

export const MARKETPLACE_CATEGORY_ORDER: MarketplaceCategory[] = [
    'jobs', 'rooms', 'items', 'vehicles', 'services', 'events',
];

// ──────────────────────────────────────────────────────────────────────
// Formatting helpers
// ──────────────────────────────────────────────────────────────────────

const AUD = new Intl.NumberFormat('en-AU', {
    style: 'currency', currency: 'AUD', maximumFractionDigits: 0,
});

export function formatPrice(value: number | null | undefined, suffix = ''): string {
    if (value === null || value === undefined) return '—';
    if (value === 0) return 'Free';
    return AUD.format(value) + suffix;
}

export function shortDate(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
}

export function shortDateTime(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('en-AU', {
        day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
    });
}

export function timeAgo(iso?: string | null): string {
    if (!iso) return '';
    const t = new Date(iso).getTime();
    if (isNaN(t)) return '';
    const diff = Math.max(0, Date.now() - t);
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'now';
    if (min < 60) return `${min}m`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day}d`;
    return shortDate(iso);
}

/** Pull a price-like display string out of any marketplace listing, category-aware. */
export function listingPrimaryPrice(listing: AnyMarketplaceListing): string {
    const cat = listing.category;
    if (cat === 'jobs') {
        // JobListing uses salary_range
        const j = listing as { salary_range?: string };
        return j.salary_range || '—';
    }
    if (cat === 'rooms') {
        const r = listing as { price_per_week?: number | null };
        return r.price_per_week != null ? formatPrice(Number(r.price_per_week), ' / wk') : '—';
    }
    if (cat === 'events') {
        const e = listing as EventListing;
        return e.is_free ? 'Free' : formatPrice(e.price != null ? Number(e.price) : null);
    }
    if (cat === 'services') {
        const s = listing as ServiceListing;
        if (s.rate_type === 'QT' || s.price == null) return 'Get a quote';
        const suffix = s.rate_type === 'HR' ? ' / hr' : '';
        return formatPrice(Number(s.price), suffix);
    }
    // items + vehicles + fallback
    const p = (listing as ItemListing | VehicleListing).price;
    return formatPrice(p != null ? Number(p) : null);
}

/** Sub-category label resolution — falls back to the raw value if unknown. */
export function listingSubcategoryLabel(listing: AnyMarketplaceListing): string | null {
    const cat = listing.category;
    if (!cat) return null;
    const reg = MARKETPLACE_REGISTRY[cat];
    if (!reg?.subcategories) return null;
    const sub = (listing as { subcategory?: string }).subcategory;
    if (!sub) return null;
    return reg.subcategories[sub] || sub;
}

/** Compact summary line — category-specific 1-line metadata under the title. */
export function listingMetaSummary(listing: AnyMarketplaceListing): string {
    const cat = listing.category;
    const parts: string[] = [];
    if (cat === 'vehicles') {
        const v = listing as VehicleListing;
        if (v.year) parts.push(String(v.year));
        if (v.make) parts.push(v.make);
        if (v.model) parts.push(v.model);
        if (v.kms) parts.push(`${v.kms.toLocaleString()} km`);
    } else if (cat === 'items') {
        const i = listing as ItemListing;
        if (i.condition_display) parts.push(i.condition_display);
        const sub = listingSubcategoryLabel(listing);
        if (sub) parts.push(sub);
    } else if (cat === 'services') {
        const s = listing as ServiceListing;
        const sub = listingSubcategoryLabel(listing);
        if (sub) parts.push(sub);
        if (s.availability) parts.push(s.availability);
    } else if (cat === 'events') {
        const e = listing as EventListing;
        if (e.starts_at) parts.push(shortDateTime(e.starts_at));
        if (e.capacity) parts.push(`${e.capacity} spots`);
    } else if (cat === 'rooms') {
        const r = listing as { room_type?: string };
        if (r.room_type) parts.push(r.room_type);
    } else if (cat === 'jobs') {
        const j = listing as { job_type?: string };
        if (j.job_type) parts.push(j.job_type);
    }
    return parts.join(' · ');
}
