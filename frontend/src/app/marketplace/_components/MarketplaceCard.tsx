"use client";
import Link from 'next/link';
import { useState } from 'react';
import { MapPin, Send, Bookmark, BadgeCheck, Clock } from 'lucide-react';
import {
    MARKETPLACE_REGISTRY, listingPrimaryPrice, listingMetaSummary, timeAgo,
} from './marketplace-registry';
import { cn } from '../../../components/ui/cn';
import { ListingCover } from '../../../components/ListingCover';
import { useBookmarks } from '../_hooks/useBookmarks';
import { useRecentlyViewed } from '../_hooks/useRecentlyViewed';
import type { AnyMarketplaceListing, MarketplaceCategory } from '../../../types';

/** Pins "now" to mount time so the "New" badge stays idempotent across re-renders. */
function useIsNew(iso: string): boolean {
    const [anchor] = useState<number>(() => Date.now());
    const t = new Date(iso).getTime();
    if (isNaN(t)) return false;
    return (anchor - t) <= 24 * 60 * 60 * 1000;
}

/** Resolve relative media URLs to absolute (and force https when the API is https). */
function getFullUrl(url: string): string {
    if (!url) return '';
    if (url.startsWith('http')) {
        if (process.env.NEXT_PUBLIC_API_URL?.startsWith('https://') && url.startsWith('http://')) {
            return url.replace('http://', 'https://');
        }
        return url;
    }
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || '';
    const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    const cleanPath = url.startsWith('/') ? url : `/${url}`;
    return `${cleanBase}${cleanPath}`;
}

function coverImages(listing: AnyMarketplaceListing): string[] {
    if (listing.gallery && listing.gallery.length > 0) return listing.gallery.map(getFullUrl);
    if (listing.cover_image) return [getFullUrl(listing.cover_image)];
    return [];
}

interface Props {
    listing: AnyMarketplaceListing;
    onInquire?: (listing: AnyMarketplaceListing) => void;
    forceCategory?: MarketplaceCategory;
    variant?: 'grid' | 'list';
    index?: number;
}

export function MarketplaceCard({ listing, onInquire, forceCategory, variant = 'grid', index = 0 }: Props) {
    const cat: MarketplaceCategory = forceCategory || listing.category || 'items';
    const reg = MARKETPLACE_REGISTRY[cat];
    const { isBookmarked, toggle } = useBookmarks();
    const { record } = useRecentlyViewed();
    const isNew = useIsNew(listing.created_at);
    if (!reg) return null;
    const Icon = reg.icon;
    const idOrSlug = listing.slug || listing.id;
    const detailHref = reg.detailHref(idOrSlug);
    const images = coverImages(listing);
    const price = listingPrimaryPrice(listing);
    const meta = listingMetaSummary({ ...listing, category: cat });
    const verified = !!listing.owner_details?.is_verified;
    const isFree = price === 'Free';
    const bookmarked = isBookmarked({ category: cat, id: listing.id });

    const handleBookmark = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        toggle({ category: cat, id: listing.id });
    };

    const handleOpen = () => {
        record({ ...listing, category: cat });
    };

    if (variant === 'list') {
        return (
            <article
                className={cn(
                    'group relative flex gap-4 p-3 md:p-4 bg-white dark:bg-slate-900/90',
                    'rounded-2xl border transition-all duration-200',
                    'shadow-[0_2px_10px_rgb(0,0,0,0.02)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.30)]',
                    'hover:shadow-[0_8px_24px_rgb(0,0,0,0.06)] dark:hover:shadow-[0_8px_24px_rgb(0,0,0,0.40)]',
                    reg.accent.border,
                    'animate-card-entrance',
                )}
                style={{ animationDelay: `${Math.min(index % 12, 11) * 35}ms` }}
            >
                <Link
                    href={detailHref}
                    onClick={handleOpen}
                    className="relative shrink-0 w-28 h-28 md:w-36 md:h-36 rounded-xl overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    aria-label={`View ${listing.title}`}
                >
                    <ListingCover
                        images={images}
                        title={listing.title}
                        category={cat}
                        subcategory={(listing as { subcategory?: string }).subcategory}
                        compact
                        hideCategoryPill
                        sizes="(max-width: 768px) 112px, 144px"
                    />
                </Link>
                <div className="flex flex-col flex-1 min-w-0 gap-1">
                    <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                                <span className={cn(
                                    'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider',
                                    reg.accent.tint, reg.accent.text,
                                )}>
                                    <Icon className="w-2.5 h-2.5" />
                                    {reg.label}
                                </span>
                                {isNew && <NewPill />}
                                {verified && <VerifiedPill />}
                            </div>
                            <Link href={detailHref} onClick={handleOpen} className="block focus-visible:outline-none focus-visible:underline">
                                <h3 className="font-bold text-sm md:text-base text-gray-900 dark:text-slate-100 leading-snug line-clamp-2 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors">
                                    {listing.title}
                                </h3>
                            </Link>
                            {meta && (
                                <p className="text-xs text-gray-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                                    {meta}
                                </p>
                            )}
                        </div>
                        <BookmarkButton bookmarked={bookmarked} onClick={handleBookmark} />
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-gray-500 dark:text-slate-400 mt-auto pt-1 flex-wrap">
                        <span className="inline-flex items-center gap-1 min-w-0">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{listing.location || '—'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {timeAgo(listing.created_at)}
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-slate-800/60">
                        <span className={cn(
                            'font-black text-base md:text-lg whitespace-nowrap',
                            isFree ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-900 dark:text-slate-100',
                        )}>
                            {price}
                        </span>
                        {onInquire && (
                            <InquireButton onClick={(e) => { e.preventDefault(); e.stopPropagation(); onInquire(listing); }} title={listing.title} />
                        )}
                    </div>
                </div>
            </article>
        );
    }

    return (
        <article
            className={cn(
                'group relative flex flex-col bg-white dark:bg-slate-900/90',
                'rounded-2xl border overflow-hidden transition-all duration-300',
                'shadow-[0_4px_20px_rgb(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.30)]',
                'hover:shadow-[0_12px_36px_rgb(0,0,0,0.08)] dark:hover:shadow-[0_12px_36px_rgb(0,0,0,0.5)]',
                'hover:-translate-y-0.5',
                reg.accent.border,
                'animate-card-entrance',
            )}
            style={{ animationDelay: `${Math.min(index % 12, 11) * 35}ms` }}
        >
            <Link
                href={detailHref}
                onClick={handleOpen}
                className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-t-2xl"
                aria-label={`View ${listing.title}`}
            >
                <div className="relative aspect-[16/10] overflow-hidden">
                    <ListingCover
                        images={images}
                        title={listing.title}
                        category={cat}
                        subcategory={(listing as { subcategory?: string }).subcategory}
                        priceLabel={price}
                        isFree={isFree}
                        carousel
                        overlayTopRightInner={isNew ? <OnImageNewPill /> : undefined}
                        overlayTopRight={
                            <button
                                type="button"
                                onClick={handleBookmark}
                                aria-label={bookmarked ? 'Remove from saved' : 'Save listing'}
                                aria-pressed={bookmarked}
                                className={cn(
                                    'inline-flex items-center justify-center w-8 h-8 rounded-full backdrop-blur-md transition-all',
                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 active:scale-90',
                                    bookmarked
                                        ? 'bg-indigo-600 text-white shadow-md'
                                        : 'bg-white/85 dark:bg-slate-900/70 text-gray-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800',
                                )}
                            >
                                <Bookmark className={cn('w-4 h-4', bookmarked && 'fill-current')} />
                            </button>
                        }
                    />
                </div>
            </Link>

            <div className="flex flex-col flex-1 p-4 gap-1.5">
                {verified && (
                    <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                        <VerifiedPill />
                    </div>
                )}
                <Link
                    href={detailHref}
                    onClick={handleOpen}
                    className="block focus-visible:outline-none focus-visible:underline"
                >
                    <h3 className="font-bold text-sm md:text-base text-gray-900 dark:text-slate-100 leading-snug line-clamp-2 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors">
                        {listing.title}
                    </h3>
                </Link>

                {meta && (
                    <p className="text-xs text-gray-500 dark:text-slate-400 line-clamp-1">
                        {meta}
                    </p>
                )}

                <p className="mt-auto pt-2 flex items-center gap-1 text-[11px] text-gray-500 dark:text-slate-400">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{listing.location || '—'}</span>
                    <span aria-hidden className="mx-1 text-gray-300 dark:text-slate-700">·</span>
                    <span className="shrink-0">{timeAgo(listing.created_at)}</span>
                </p>

                {onInquire && (
                    <div className="pt-2 border-t border-gray-100 dark:border-slate-800/60">
                        <InquireButton onClick={(e) => { e.preventDefault(); e.stopPropagation(); onInquire(listing); }} title={listing.title} full />
                    </div>
                )}
            </div>
        </article>
    );
}

// ────────────────────────────────────────────────────────────
// Internal subcomponents
// ────────────────────────────────────────────────────────────

function VerifiedPill() {
    return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">
            <BadgeCheck className="w-3 h-3" />
            Verified
        </span>
    );
}

function NewPill() {
    return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            New
        </span>
    );
}

/** "New" badge styled to sit on top of the cover image/gradient. */
function OnImageNewPill() {
    return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/95 text-white shadow-sm backdrop-blur-md">
            New
        </span>
    );
}

function BookmarkButton({ bookmarked, onClick }: { bookmarked: boolean; onClick: (e: React.MouseEvent) => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={bookmarked ? 'Remove from saved' : 'Save listing'}
            aria-pressed={bookmarked}
            className={cn(
                'inline-flex items-center justify-center w-8 h-8 shrink-0 rounded-full transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 active:scale-90',
                bookmarked
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-slate-800/60 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-800',
            )}
        >
            <Bookmark className={cn('w-4 h-4', bookmarked && 'fill-current')} />
        </button>
    );
}

function InquireButton({ onClick, title, full }: { onClick: (e: React.MouseEvent) => void; title: string; full?: boolean }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={`Contact about ${title}`}
            className={cn(
                'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 active:scale-95',
                'bg-gray-100 dark:bg-slate-800/60 text-gray-700 dark:text-slate-200',
                'hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-500',
                full && 'w-full justify-center',
            )}
        >
            <Send className="w-3 h-3" />
            <span>Contact</span>
        </button>
    );
}

// Inject CSS keyframe animations for smooth staggering card entrance
if (typeof document !== 'undefined') {
    const styleId = 'settleau-card-entrance-keyframes';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.innerHTML = `
            @keyframes cardEntrance {
                from { opacity: 0; transform: translateY(8px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .animate-card-entrance {
                animation: cardEntrance 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
            }
        `;
        document.head.appendChild(style);
    }
}
