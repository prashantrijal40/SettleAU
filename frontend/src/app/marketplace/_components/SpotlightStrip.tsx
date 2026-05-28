"use client";
import { Sparkles, ChevronRight, ChevronLeft } from 'lucide-react';
import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MARKETPLACE_REGISTRY, listingPrimaryPrice, timeAgo } from './marketplace-registry';
import { cn } from '../../../components/ui/cn';
import type { AnyMarketplaceListing, MarketplaceCategory } from '../../../types';

interface Props {
    listings: AnyMarketplaceListing[];
}

/**
 * Horizontal-scroll "Spotlight" strip — surfaces listings WITH cover images
 * picked from the current result set. Helps the page feel curated even when
 * the long-tail has empty placeholders.
 */
export function SpotlightStrip({ listings }: Props) {
    const scrollerRef = useRef<HTMLDivElement>(null);

    const picks = pickSpotlight(listings);
    if (picks.length === 0) return null;

    const scrollBy = (dx: number) => {
        scrollerRef.current?.scrollBy({ left: dx, behavior: 'smooth' });
    };

    return (
        <section
            aria-label="Spotlight listings"
            className="relative bg-gradient-to-br from-indigo-50 via-violet-50 to-fuchsia-50 dark:from-indigo-500/10 dark:via-violet-500/10 dark:to-fuchsia-500/10 rounded-2xl border border-indigo-200/60 dark:border-indigo-500/20 p-4 md:p-5"
        >
            <div className="flex items-center justify-between mb-3 md:mb-4">
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-sm">
                        <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <h2 className="text-sm md:text-base font-black text-indigo-900 dark:text-indigo-200">
                        Spotlight
                    </h2>
                    <span className="hidden sm:inline text-[11px] text-indigo-700/70 dark:text-indigo-300/70 font-medium">
                        Hand-picked from the latest community listings
                    </span>
                </div>
                <div className="hidden md:flex items-center gap-1">
                    <ScrollerBtn label="Scroll left" onClick={() => scrollBy(-360)} icon={ChevronLeft} />
                    <ScrollerBtn label="Scroll right" onClick={() => scrollBy(360)} icon={ChevronRight} />
                </div>
            </div>

            <div ref={scrollerRef} className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-1 px-1 pb-1">
                {picks.map((listing) => (
                    <SpotlightCard key={`${listing.category}-${listing.id}`} listing={listing} />
                ))}
            </div>
        </section>
    );
}

function pickSpotlight(listings: AnyMarketplaceListing[]): AnyMarketplaceListing[] {
    const withImages = listings.filter((l) => !!(l.cover_image || (l.gallery && l.gallery[0])));
    const verified = withImages.filter((l) => l.owner_details?.is_verified);
    // Prefer verified-with-image first, then any-with-image. Cap to 8.
    const ordered = [...verified, ...withImages.filter((l) => !l.owner_details?.is_verified)];
    const seen = new Set<string>();
    const unique: AnyMarketplaceListing[] = [];
    for (const l of ordered) {
        const k = `${l.category || ''}-${l.id}`;
        if (seen.has(k)) continue;
        seen.add(k);
        unique.push(l);
        if (unique.length >= 8) break;
    }
    // Hide the strip if we only have 1-2 — looks weird.
    return unique.length >= 3 ? unique : [];
}

function SpotlightCard({ listing }: { listing: AnyMarketplaceListing }) {
    const cat: MarketplaceCategory = listing.category || 'items';
    const reg = MARKETPLACE_REGISTRY[cat];
    const Icon = reg.icon;
    const idOrSlug = listing.slug || listing.id;
    const href = reg.detailHref(idOrSlug);
    const cover = listing.cover_image || (listing.gallery && listing.gallery[0]) || null;
    const price = listingPrimaryPrice(listing);

    return (
        <Link
            href={href}
            className={cn(
                'group relative shrink-0 snap-start w-64 md:w-72 rounded-xl overflow-hidden bg-white dark:bg-slate-900',
                'border border-white/40 dark:border-slate-800/60 shadow-[0_4px_16px_rgb(99,102,241,0.10)] dark:shadow-[0_4px_16px_rgb(0,0,0,0.30)]',
                'hover:shadow-[0_10px_28px_rgb(99,102,241,0.18)] hover:-translate-y-0.5 transition-all duration-300',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
            )}
        >
            <div className="relative aspect-[4/3] overflow-hidden">
                {cover ? (
                    <Image
                        src={getFullUrl(cover)}
                        alt={listing.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                ) : (
                    <div className={cn('w-full h-full bg-gradient-to-br', reg.accent.gradient)} />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-transparent" />
                <span className={cn(
                    'absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider',
                    'bg-white/90 dark:bg-slate-900/80 backdrop-blur-sm', reg.accent.text,
                )}>
                    <Icon className="w-3 h-3" />
                    {reg.label}
                </span>
                <span className="absolute bottom-2 left-2 inline-flex items-center px-2 py-0.5 rounded-md text-xs font-black text-white bg-black/55 backdrop-blur-sm">
                    {price}
                </span>
            </div>
            <div className="p-3">
                <h3 className="font-bold text-sm text-gray-900 dark:text-slate-100 line-clamp-1 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                    {listing.title}
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                    {listing.location || '—'} · {timeAgo(listing.created_at)}
                </p>
            </div>
        </Link>
    );
}

function ScrollerBtn({ label, onClick, icon: Icon }: {
    label: string;
    onClick: () => void;
    icon: React.ComponentType<{ className?: string }>;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/80 dark:bg-slate-900/80 border border-indigo-200/60 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 hover:bg-white dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
            <Icon className="w-3.5 h-3.5" />
        </button>
    );
}

const getFullUrl = (url: string) => {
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
};
