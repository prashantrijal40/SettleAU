"use client";
import Image from 'next/image';
import { useState } from 'react';
import {
    Briefcase, Home, ShoppingBag, Car, Wrench, Calendar, ChevronLeft, ChevronRight,
    Code2, Utensils, HardHat, Truck, Calculator, HeartPulse, Sprout, GraduationCap,
    Shield, SprayCan, BedDouble, Building2, Users2, Users, Bike, Sofa, Laptop, Shirt,
    BookOpen, Dumbbell, Baby, Package, Camera, Sparkles, Hammer, Scale, Languages,
    Activity, Palette, HeartHandshake,
    type LucideIcon,
} from 'lucide-react';
import { cn } from './ui/cn';

/**
 * Unified listing cover used by both ListingCard (homepage/profile/post) and
 * MarketplaceCard (marketplace grid + list). One visual language everywhere:
 *  - With photo(s): full-bleed image, hover zoom, legibility scrim, optional carousel.
 *  - Without a photo: an "editorial" category-tinted gradient with a faded glyph and a
 *    title monogram, so image-less listings still look intentional and never twin.
 * The parent must be `position: relative` and define the size/aspect + overflow + rounding.
 */

export type CoverCategory =
    | 'job' | 'jobs' | 'room' | 'rooms' | 'item' | 'items'
    | 'vehicle' | 'vehicles' | 'service' | 'services' | 'event' | 'events';

interface CoverTheme {
    gradient: string;   // editorial background gradient
    label: string;      // category pill label
    icon: LucideIcon;
    pillText: string;   // category pill text color on the light pill chip
}

const COVER_THEME: Record<string, CoverTheme> = {
    job:     { gradient: 'from-sky-500 via-blue-600 to-indigo-700',        label: 'Job',     icon: Briefcase,  pillText: 'text-sky-700 dark:text-sky-300' },
    room:    { gradient: 'from-emerald-500 via-teal-600 to-cyan-700',      label: 'Room',    icon: Home,       pillText: 'text-emerald-700 dark:text-emerald-300' },
    item:    { gradient: 'from-amber-500 via-orange-500 to-yellow-600',    label: 'Item',    icon: ShoppingBag, pillText: 'text-amber-700 dark:text-amber-300' },
    vehicle: { gradient: 'from-rose-500 via-pink-600 to-red-600',          label: 'Vehicle', icon: Car,        pillText: 'text-rose-700 dark:text-rose-300' },
    service: { gradient: 'from-violet-500 via-purple-600 to-fuchsia-600',  label: 'Service', icon: Wrench,     pillText: 'text-violet-700 dark:text-violet-300' },
    event:   { gradient: 'from-indigo-500 via-violet-600 to-purple-700',   label: 'Event',   icon: Calendar,   pillText: 'text-indigo-700 dark:text-indigo-300' },
};

function themeFor(category: string): CoverTheme {
    const key = category && category.endsWith('s') ? category.slice(0, -1) : category;
    return COVER_THEME[key] || COVER_THEME.item;
}

const has = (t: string, re: RegExp) => re.test(t);

/**
 * Pick a glyph that actually describes the listing, so an image-less cover reads as
 * "a forklift job" or "a studio room" rather than meaningless initials.
 *  - Jobs/rooms: inferred from the title keywords (no reliable subcategory).
 *  - Items/vehicles/services/events: driven by the model's subcategory code, with a
 *    title-keyword fallback.
 */
function resolveGlyph(category: string, title: string, subcategory?: string | null): LucideIcon {
    const cat = category && category.endsWith('s') ? category.slice(0, -1) : category;
    const t = (title || '').toLowerCase();
    const sub = (subcategory || '').toUpperCase();

    if (cat === 'job') {
        if (has(t, /forklift|warehouse|storeperson|picker|packer/)) return Package;
        if (has(t, /driver|delivery|courier|truck|uber|taxi|rideshare|chauffeur/)) return Truck;
        if (has(t, /dev|developer|software|engineer|programmer|\bit\b|tech|web|data|designer/)) return Code2;
        if (has(t, /chef|cook|wait|waiter|waitress|barista|kitchen|restaurant|cafe|hospitality|food|dishwasher/)) return Utensils;
        if (has(t, /construct|build|carpenter|labour|laborer|labor|site|paint|plumb|electric|trades|roofer|welder/)) return HardHat;
        if (has(t, /clean|housekeep|janitor/)) return SprayCan;
        if (has(t, /account|bookkeep|finance|audit|payroll|\btax\b|admin|clerk|data entry/)) return Calculator;
        if (has(t, /nurse|health|carer|care worker|aged care|disability|medical|hospital|clinic|doctor|dental/)) return HeartPulse;
        if (has(t, /farm|harvest|pick|fruit|agri|vineyard|orchard/)) return Sprout;
        if (has(t, /teach|tutor|education|trainer|lecturer|childcare|nanny/)) return GraduationCap;
        if (has(t, /security|guard|patrol/)) return Shield;
        if (has(t, /retail|sales|shop|store|cashier|customer|reception/)) return ShoppingBag;
        return Briefcase;
    }
    if (cat === 'room') {
        if (has(t, /studio|bedsit|loft/)) return BedDouble;
        if (has(t, /apartment|flat|unit|condo/)) return Building2;
        if (has(t, /shared|sharehouse|share house|roommate|housemate/)) return Users2;
        return Home;
    }
    if (cat === 'vehicle') {
        if (sub === 'MC' || sub === 'SC' || sub === 'BC' || has(t, /motorc|motorbike|scooter|bicycle|\bbike\b/)) return Bike;
        if (has(t, /truck|\bute\b|\bvan\b|trailer/)) return Truck;
        return Car;
    }
    if (cat === 'item') {
        const map: Record<string, LucideIcon> = {
            FN: Sofa, EL: Laptop, KT: Utensils, CL: Shirt, BK: BookOpen,
            SP: Dumbbell, BB: Baby, GD: Sprout, OT: Package,
        };
        if (map[sub]) return map[sub];
        if (has(t, /sofa|couch|chair|table|desk|bed|wardrobe|furnitur/)) return Sofa;
        if (has(t, /phone|laptop|\btv\b|computer|electronic|camera|console|monitor/)) return Laptop;
        if (has(t, /book|novel|textbook/)) return BookOpen;
        return Package;
    }
    if (cat === 'service') {
        const map: Record<string, LucideIcon> = {
            TU: GraduationCap, PH: Camera, BT: Sparkles, HM: Hammer, CL: SprayCan,
            MV: Truck, LE: Scale, FN: Calculator, CC: Baby, IT: Laptop, OT: Wrench,
        };
        if (map[sub]) return map[sub];
        return Wrench;
    }
    if (cat === 'event') {
        const map: Record<string, LucideIcon> = {
            MU: Users, LG: Languages, SP: Activity, CU: Palette,
            PR: Briefcase, VL: HeartHandshake, OT: Calendar,
        };
        if (map[sub]) return map[sub];
        return Calendar;
    }
    return ShoppingBag;
}

interface Props {
    images?: string[] | null;
    title: string;
    category: string;
    /** Model subcategory code (e.g. "FN", "MC") — sharpens the contextual glyph when no photo. */
    subcategory?: string | null;
    /** Price/headline label shown as a chip on the cover (e.g. "$90,000 / yr", "Free"). */
    priceLabel?: string | null;
    isFree?: boolean;
    /** Enable prev/next + dots when more than one image is supplied. */
    carousel?: boolean;
    /** Smaller glyph/monogram for list rows + thumbnails. */
    compact?: boolean;
    /** next/image sizes attribute. */
    sizes?: string;
    /** Slot pinned top-right (e.g. a save/bookmark button). */
    overlayTopRight?: React.ReactNode;
    /** Slot pinned just left of the top-right slot (e.g. a "New" pill). */
    overlayTopRightInner?: React.ReactNode;
    /** Hide the built-in category pill (when the parent renders its own). */
    hideCategoryPill?: boolean;
}

export function ListingCover({
    images, title, category, subcategory, priceLabel, isFree,
    carousel = false, compact = false,
    sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
    overlayTopRight, overlayTopRightInner, hideCategoryPill = false,
}: Props) {
    const theme = themeFor(category);
    const Icon = theme.icon;
    const glyphIcon = resolveGlyph(category, title, subcategory);
    const list = (images || []).filter(Boolean);
    const hasImage = list.length > 0;
    const [idx, setIdx] = useState(0);
    const safeIdx = Math.min(idx, Math.max(0, list.length - 1));
    const activeSrc = list[safeIdx];
    // Local file previews (blob:/data: from the post form) can't go through next/image's
    // optimizer or hostname allow-list — render them as-is to avoid an "unconfigured host" crash.
    const isLocalPreview =
        typeof activeSrc === 'string' && (activeSrc.startsWith('blob:') || activeSrc.startsWith('data:'));

    return (
        <div className="absolute inset-0 overflow-hidden group/cover">
            {hasImage ? (
                <>
                    <Image
                        src={activeSrc}
                        alt={title}
                        fill
                        sizes={sizes}
                        unoptimized={isLocalPreview}
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    {/* legibility scrim for the chips */}
                    <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                    {carousel && list.length > 1 && (
                        <>
                            <button
                                type="button"
                                aria-label="Previous image"
                                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIdx(i => Math.max(0, i - 1)); }}
                                className={cn(
                                    'absolute left-2 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-sm hover:scale-110 active:scale-95 transition-all',
                                    'opacity-0 group-hover/cover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                                    safeIdx === 0 && 'hidden',
                                )}
                            >
                                <ChevronLeft className="w-4 h-4 text-slate-700 dark:text-slate-200" />
                            </button>
                            <button
                                type="button"
                                aria-label="Next image"
                                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIdx(i => Math.min(list.length - 1, i + 1)); }}
                                className={cn(
                                    'absolute right-2 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-sm hover:scale-110 active:scale-95 transition-all',
                                    'opacity-0 group-hover/cover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                                    safeIdx === list.length - 1 && 'hidden',
                                )}
                            >
                                <ChevronRight className="w-4 h-4 text-slate-700 dark:text-slate-200" />
                            </button>
                            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-20">
                                {list.map((_, i) => (
                                    <span key={i} className={cn('h-1.5 rounded-full transition-all', i === safeIdx ? 'w-3 bg-white' : 'w-1.5 bg-white/50')} />
                                ))}
                            </div>
                        </>
                    )}
                </>
            ) : (
                <EditorialFallback theme={theme} GlyphIcon={glyphIcon} compact={compact} />
            )}

            {/* Category pill (top-left) */}
            {!hideCategoryPill && (
                <span className={cn(
                    'absolute top-3 left-3 z-10 inline-flex items-center gap-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider',
                    'px-2 py-0.5 backdrop-blur-md ring-1 ring-black/5 bg-white/90 dark:bg-slate-900/80',
                    theme.pillText,
                    compact && 'top-1.5 left-1.5 px-1.5',
                )}>
                    <Icon className={cn(compact ? 'w-2.5 h-2.5' : 'w-3 h-3')} />
                    {theme.label}
                </span>
            )}

            {/* Top-right slots */}
            {(overlayTopRight || overlayTopRightInner) && (
                <div className={cn('absolute top-3 right-3 z-10 flex items-center gap-1.5', compact && 'top-1.5 right-1.5')}>
                    {overlayTopRightInner}
                    {overlayTopRight}
                </div>
            )}

            {/* Price chip (bottom-left) */}
            {priceLabel && !compact && (
                <span className={cn(
                    'absolute bottom-3 left-3 z-10 inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-black backdrop-blur-md ring-1 ring-white/20 shadow-sm',
                    isFree
                        ? 'bg-emerald-500/95 text-white'
                        : 'bg-slate-900/85 text-white dark:bg-white/90 dark:text-slate-900',
                )}>
                    {priceLabel}
                </span>
            )}
        </div>
    );
}

function EditorialFallback({ theme, GlyphIcon, compact }: {
    theme: CoverTheme;
    GlyphIcon: LucideIcon;
    compact: boolean;
}) {
    return (
        <div className={cn('absolute inset-0 bg-gradient-to-br', theme.gradient)}>
            {/* ambient light highlights for depth */}
            <span aria-hidden className="absolute -top-10 -right-8 w-40 h-40 rounded-full bg-white/25 blur-3xl" />
            <span aria-hidden className="absolute -bottom-14 -left-10 w-44 h-44 rounded-full bg-black/15 blur-3xl" />
            {/* fine dot texture */}
            <div
                aria-hidden
                className="absolute inset-0 opacity-[0.14] mix-blend-overlay"
                style={{ backgroundImage: 'radial-gradient(white 1px, transparent 1px)', backgroundSize: '16px 16px' }}
            />
            {/* contextual hero glyph in a frosted tile — describes what the listing is */}
            <div className="absolute inset-0 flex items-center justify-center">
                <div className={cn(
                    'flex items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm shadow-[0_8px_30px_rgba(0,0,0,0.18)]',
                    compact ? 'w-12 h-12' : 'w-20 h-20 md:w-24 md:h-24',
                )}>
                    <GlyphIcon
                        aria-hidden
                        strokeWidth={1.75}
                        className={cn('text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.25)]', compact ? 'w-6 h-6' : 'w-9 h-9 md:w-11 md:h-11')}
                    />
                </div>
            </div>
            {/* bottom scrim so the price chip stays legible */}
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/30 to-transparent" />
        </div>
    );
}
