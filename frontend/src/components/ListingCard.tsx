import {
    MapPin, Briefcase, Home, Heart, BadgeCheck,
    Code2, Utensils, Hammer, ShoppingBag, HeartPulse,
    Tractor, BedDouble, Building2, Users2,
    Car, Wrench, Calendar, Layers,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import { ListingCover } from './ListingCover';

export default function ListingCard({
    listing,
    isOwner = false,
    showButton = true,
    showSaveButton = true,
    from,
    isPreview = false
}: {
    listing: any,
    isOwner?: boolean,
    showButton?: boolean,
    showSaveButton?: boolean,
    from?: string,
    isPreview?: boolean
}) {
    const isJob = listing.type === 'job';
    const isRoom = listing.type === 'room';
    const slugOrId = listing.slug || listing.id;
    const { showToast } = useToast();

    // Build detail link
    const hasApps = isJob || isRoom;
    let detailLink = (isOwner && hasApps) 
        ? `/listing/${listing.type}/${slugOrId}/applications` 
        : `/listing/${listing.type}/${slugOrId}`;
    if (from) {
        detailLink += `?from=${from}`;
    }

    const [isSaved, setIsSaved] = useState(listing.is_saved || false);

    const handleLinkClick = () => {
        // Save scroll position for homepage restoration
        if (typeof window !== 'undefined' && window.location.pathname === '/') {
            sessionStorage.setItem('home_scroll_pos', window.scrollY.toString());
        }
    };

    const handleSave = async (e: React.MouseEvent) => {
        e.preventDefault();
        const token = localStorage.getItem('access_token');
        if (!token) {
            showToast('Please login to save listings!', 'warning');
            return;
        }
        try {
            await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/${listing.type}/${listing.id}/save/`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setIsSaved(!isSaved);
        } catch (error) {
            console.error('Error saving', error);
        }
    };

    const jobTypeMap: Record<string, string> = { FT: 'Full-time', PT: 'Part-time', CT: 'Contract', CS: 'Casual' };
    const roomTypeMap: Record<string, string> = {
        ST: 'Studio',
        SH: 'Shared',
        PR: 'Private Room',
        UN: 'Unit',
        AP: 'Apartment',
        HO: 'House'
    };

    const stripHtml = (html: string): string => {
        if (!html) return "";
        let text = "";
        if (typeof document !== 'undefined') {
            const tmp = document.createElement('div');
            tmp.innerHTML = html;
            text = tmp.textContent || tmp.innerText || '';
        } else {
            // Fallback for SSR
            text = html
                .replace(/<[^>]+>/g, ' ')
                .replace(/&amp;/g, '&')
                .replace(/&nbsp;/g, ' ')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&quot;/g, '"')
                .replace(/&#39;/g, "'")
                .replace(/&rsquo;/g, "'")
                .replace(/&lsquo;/g, "'")
                .replace(/&ldquo;/g, '"')
                .replace(/&rdquo;/g, '"');
        }
        // Normalize ALL whitespace (newlines, tabs, and non-breaking spaces \u00A0) to a single space
        return text.replace(/[\s\u00A0]+/g, ' ').trim();
    };
    const plainDesc = listing.description ? stripHtml(listing.description) : "";

    // Clean redundant city names from the title
    const cleanTitle = (title: string, location: string) => {
        if (!title || !location) return title;
        const city = location.split(',')[0].trim();
        const regex = new RegExp(`\\s*-\\s*${city}\\s*$`, 'i');
        return title.replace(regex, '');
    };
    const displayTitle = cleanTitle(listing.title, listing.location);

    // Handle Absolute vs Relative URL for images. Accepts either a plain URL string
    // or an image record ({image|url|src}) — galleries arrive as URL strings from the
    // API but as {image} objects from the post-form preview, so normalize both here
    // (passing an object to .startsWith() was throwing "url.startsWith is not a function").
    const getFullUrl = (raw: unknown): string => {
        let url = '';
        if (typeof raw === 'string') {
            url = raw;
        } else if (raw && typeof raw === 'object') {
            const o = raw as Record<string, unknown>;
            url = String(o.image ?? o.url ?? o.src ?? '');
        }
        if (!url) return '';
        // Local object/data URLs (e.g. file previews from the post form) must be used
        // verbatim — never prefix the API base, or we'd build "…:8000/blob:…" garbage.
        if (url.startsWith('blob:') || url.startsWith('data:')) return url;
        if (url.startsWith('http')) {
            // Force https if the API URL is https to prevent mixed content & 301 redirects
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

    const images = listing.gallery && listing.gallery.length > 0
        ? listing.gallery.map((img: unknown) => getFullUrl(img)).filter(Boolean)
        : (listing.cover_image ? [getFullUrl(listing.cover_image)] : []);

    // Headline price/label for the cover chip (category-aware), unified with MarketplaceCard.
    const priceLabel: string | null = (() => {
        if (isJob) return listing.salary_range || null;
        if (isRoom) return listing.price_per_week != null ? `$${listing.price_per_week}/wk` : null;
        if (listing.type === 'service') return listing.price ? `$${Number(listing.price).toLocaleString()}` : 'Get a quote';
        if (listing.type === 'item' || listing.type === 'vehicle' || listing.type === 'event') {
            if (listing.is_free) return 'Free';
            return listing.price != null ? `$${Number(listing.price).toLocaleString()}` : null;
        }
        return null;
    })();
    const isFreeCover = listing.is_free === true || priceLabel === 'Free';
    const isClosed = !listing.is_active && from !== 'listings';

    const getAccentClasses = () => {
        const type = listing.type;
        if (type === 'job') return { bg: 'bg-indigo-100 dark:bg-indigo-500/15', text: 'text-indigo-700 dark:text-indigo-300', tagBg: 'bg-indigo-50/70 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300 border-indigo-100/50 dark:border-indigo-900/30', glow: 'bg-indigo-500/20 dark:bg-indigo-500/10' };
        if (type === 'room') return { bg: 'bg-emerald-100 dark:bg-emerald-500/15', text: 'text-emerald-700 dark:text-emerald-300', tagBg: 'bg-emerald-50/70 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 border-emerald-100/50 dark:border-emerald-900/30', glow: 'bg-emerald-500/20 dark:bg-emerald-500/10' };
        if (type === 'item') return { bg: 'bg-amber-100 dark:bg-amber-500/15', text: 'text-amber-700 dark:text-amber-300', tagBg: 'bg-amber-50/70 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 border-amber-100/50 dark:border-amber-900/30', glow: 'bg-amber-500/20 dark:bg-amber-500/10' };
        if (type === 'vehicle') return { bg: 'bg-rose-100 dark:bg-rose-500/15', text: 'text-rose-700 dark:text-rose-300', tagBg: 'bg-rose-50/70 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 border-rose-100/50 dark:border-rose-900/30', glow: 'bg-rose-500/20 dark:bg-rose-500/10' };
        if (type === 'service') return { bg: 'bg-violet-100 dark:bg-violet-500/15', text: 'text-violet-700 dark:text-violet-300', tagBg: 'bg-violet-50/70 dark:bg-violet-950/20 text-violet-700 dark:text-violet-300 border-violet-100/50 dark:border-violet-900/30', glow: 'bg-violet-500/20 dark:bg-violet-500/10' };
        if (type === 'event') return { bg: 'bg-purple-100 dark:bg-purple-500/15', text: 'text-purple-700 dark:text-purple-300', tagBg: 'bg-purple-50/70 dark:bg-purple-950/20 text-purple-700 dark:text-purple-300 border-purple-100/50 dark:border-purple-900/30', glow: 'bg-indigo-500/20 dark:bg-indigo-500/10' };
        return { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300', tagBg: 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200', glow: 'bg-slate-500/20 dark:bg-slate-500/10' };
    };
    const accents = getAccentClasses();

    // Determine category themed icon for CSS placeholders
    const getHeaderIcon = () => {
        const textForIcon = (listing.title + ' ' + (listing.description || '')).toLowerCase();
        if (isJob) {
            if (/\b(dev|software|engineer|it|tech|code)\b/.test(textForIcon)) {
                return Code2;
            }
            if (/\b(chef|cook|wait|waiter|waitress|barista|kitchen|restaurant|cafe|hospitality)\b/.test(textForIcon)) {
                return Utensils;
            }
            if (/\b(build|construct|carpenter|labor|laborer|site|paint|plumb|electric)\b/.test(textForIcon)) {
                return Hammer;
            }
            if (/\b(retail|sales|shop|store|cashier|customer|reception|receptionist|admin)\b/.test(textForIcon)) {
                return ShoppingBag;
            }
            if (/\b(nurse|health|care|medical|hospital|clinic|doctor)\b/.test(textForIcon)) {
                return HeartPulse;
            }
            if (/\b(farm|harvest|pick|pack|agriculture)\b/.test(textForIcon)) {
                return Tractor;
            }
            return Briefcase;
        } else if (isRoom) {
            if (/\b(studio|bedsitter|loft)\b/.test(textForIcon)) {
                return BedDouble;
            }
            if (/\b(apartment|flat|unit|condo)\b/.test(textForIcon)) {
                return Building2;
            }
            if (/\b(shared|sharehouse|roommate|room)\b/.test(textForIcon)) {
                return Users2;
            }
            return Home;
        } else if (listing.type === 'item') {
            return ShoppingBag;
        } else if (listing.type === 'vehicle') {
            return Car;
        } else if (listing.type === 'service') {
            return Wrench;
        } else if (listing.type === 'event') {
            return Calendar;
        }
        return Layers;
    };
    const HeaderIcon = getHeaderIcon();

    const CardWrapper = isPreview ? 'div' : Link;
    const wrapperProps = isPreview ? { className: "block h-full cursor-default group" } : { href: detailLink, onClick: handleLinkClick, className: "block h-full group" };

    return (
        <CardWrapper
            {...(wrapperProps as any)}
            className={`bg-white dark:bg-slate-900 rounded-3xl shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_20px_40px_rgba(99,102,241,0.06)] dark:hover:shadow-[0_20px_40px_rgba(0,0,0,0.35)] hover:-translate-y-1 hover:border-indigo-500/20 dark:hover:border-indigo-500/15 transition-all duration-300 flex flex-col h-full border border-gray-100 dark:border-slate-800 overflow-hidden relative ${isPreview ? 'cursor-default' : 'cursor-pointer group'}`}
        >
            <div className="h-52 w-full relative overflow-hidden shrink-0">
                <ListingCover
                    images={images}
                    title={listing.title}
                    category={listing.type}
                    subcategory={listing.subcategory}
                    priceLabel={priceLabel}
                    isFree={isFreeCover}
                    carousel
                    hideCategoryPill={isClosed || from === 'listings'}
                    overlayTopRight={showSaveButton ? (
                        <button
                            onClick={handleSave}
                            aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
                            aria-pressed={isSaved}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/85 dark:bg-slate-900/70 backdrop-blur-md shadow-sm hover:scale-110 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            <Heart className={`w-4 h-4 transition-colors ${isSaved ? 'fill-rose-500 text-rose-500' : 'text-gray-600 dark:text-slate-300'}`} />
                        </button>
                    ) : undefined}
                />
                {isClosed && (
                    <span className="absolute top-3 left-3 z-10 px-2.5 py-1 bg-rose-600 text-white text-[10px] font-black rounded-full shadow-lg inline-flex items-center gap-1.5 tracking-wider">
                        <span className="w-1.5 h-1.5 bg-white rounded-full" />
                        CLOSED
                    </span>
                )}
            </div>
            <div className="p-6 flex-grow flex flex-col bg-white dark:bg-slate-900">
                <div className="flex justify-between items-start mb-3 gap-2 min-w-0">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100 leading-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex items-start gap-2 min-w-0 flex-1">
                        <span className="line-clamp-2 break-words min-w-0" title={displayTitle}>{displayTitle}</span>
                        {listing.owner_is_verified && <BadgeCheck className="text-blue-500 dark:text-blue-400 w-5 h-5 shrink-0 mt-0.5 animate-pulse" />}
                    </h2>
                </div>

                <div className="flex items-center text-gray-500 dark:text-slate-400 text-sm mb-4 font-medium min-w-0 flex-wrap gap-y-1">
                    <div className="flex items-center min-w-0 truncate">
                        <MapPin className="w-4 h-4 mr-1 text-indigo-500 dark:text-indigo-400 shrink-0" />
                        <span className="truncate min-w-0">{listing.location}</span>
                    </div>
                    {listing.distance !== undefined && listing.distance !== null && (
                        <span className="ml-2 px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold rounded-full border border-indigo-100/50 dark:border-indigo-900/30 shrink-0 whitespace-nowrap">
                            {listing.distance < 0.1
                                ? 'Nearby'
                                : listing.distance < 1 
                                ? `${(listing.distance * 1000).toFixed(0)}m away` 
                                : `${listing.distance.toFixed(1)}km away`}
                        </span>
                    )}
                </div>

                <p className="text-gray-600 dark:text-slate-300 mb-6 line-clamp-2 text-sm leading-relaxed break-words whitespace-normal overflow-hidden">{plainDesc}</p>

                {/* Type / subcategory badge — the headline price now lives on the cover chip. */}
                <div className="flex flex-wrap gap-2 text-xs font-bold mt-auto">
                    <span className={`flex items-center px-3 py-1.5 rounded-xl border ${accents.tagBg}`}>
                        <HeaderIcon className="w-3.5 h-3.5 mr-1.5" />
                        {listing.type === 'job' && (jobTypeMap[listing.job_type] || listing.job_type || 'Job')}
                        {listing.type === 'room' && (roomTypeMap[listing.room_type] || listing.room_type || 'Room')}
                        {listing.type === 'item' && (listing.subcategory_display || listing.subcategory || 'Item')}
                        {listing.type === 'vehicle' && (listing.subcategory_display || listing.subcategory || 'Vehicle')}
                        {listing.type === 'service' && (listing.subcategory_display || listing.subcategory || 'Service')}
                        {listing.type === 'event' && (listing.subcategory_display || listing.subcategory || 'Event')}
                    </span>
                </div>

                {showButton && (
                    <div className="absolute bottom-0 left-0 right-0 p-6 translate-y-[120%] opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 ease-out bg-gradient-to-t from-white via-white/95 dark:from-slate-900 dark:via-slate-900/95 to-transparent z-10 rounded-b-3xl flex items-end justify-center h-32 pointer-events-none">
                        <div className={`w-full py-2.5 rounded-xl font-bold transition-all duration-300 text-center text-sm shadow-sm hover:shadow-lg relative z-10 pointer-events-auto ${
                            isOwner 
                                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/10' 
                                : (listing.type === 'job' 
                                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-blue-500/10' 
                                    : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-emerald-500/10')
                        } active:scale-[0.98]`}>
                            {isOwner 
                                ? (hasApps ? 'View Applications' : 'View Listing') 
                                : (listing.type === 'job' ? 'View & Apply' : 'View & Message')}
                        </div>
                    </div>
                )}
            </div>
        </CardWrapper>
    );
}
