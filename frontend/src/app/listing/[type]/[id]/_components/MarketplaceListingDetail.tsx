"use client";
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    ArrowLeft, MapPin, ChevronLeft, ChevronRight, Send, Share2, Bookmark, BadgeCheck,
    Calendar, Ticket, Users as UsersIcon, Hash, Loader2, DollarSign, Pencil,
} from 'lucide-react';
import { useToast } from '../../../../../context/ToastContext';
import { useProfile } from '../../../../../hooks/useProfile';
import { Button } from '../../../../../components/ui/Button';
import { safeBack } from '../../../../../components/BackNavigation';
import { Avatar } from '../../../../../components/ui/Avatar';
import { Badge } from '../../../../../components/ui/Badge';
import { Skeleton } from '../../../../../components/ui/Skeleton';
import { EmptyState } from '../../../../../components/ui/EmptyState';
import { InquiryModal } from '../../../../marketplace/_components/InquiryModal';
import {
    MARKETPLACE_REGISTRY, listingPrimaryPrice, listingSubcategoryLabel, shortDateTime, timeAgo,
} from '../../../../marketplace/_components/marketplace-registry';
import { cn } from '../../../../../components/ui/cn';
import type {
    AnyMarketplaceListing, MarketplaceCategory, ItemListing, VehicleListing,
    ServiceListing, EventListing,
} from '../../../../../types';

const API = process.env.NEXT_PUBLIC_API_URL;

interface Props {
    /** URL slug for category — singular: 'item' | 'vehicle' | 'service' | 'event' */
    type: 'item' | 'vehicle' | 'service' | 'event';
    /** Slug or numeric id from the URL */
    idOrSlug: string;
}

const URL_TO_CATEGORY: Record<Props['type'], MarketplaceCategory> = {
    item: 'items',
    vehicle: 'vehicles',
    service: 'services',
    event: 'events',
};

export function MarketplaceListingDetail({ type, idOrSlug }: Props) {
    const router = useRouter();
    const { profile: me } = useProfile();
    const { showToast } = useToast();
    const cat = URL_TO_CATEGORY[type];
    const reg = MARKETPLACE_REGISTRY[cat];

    const [listing, setListing] = useState<AnyMarketplaceListing | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showInquiry, setShowInquiry] = useState(false);
    const [imgIndex, setImgIndex] = useState(0);

    useEffect(() => {
        let cancelled = false;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoading(true);
        setError(null);
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const slugPlural = reg.listEndpoint; // e.g. '/api/items/'
        axios.get(`${API}${slugPlural}${idOrSlug}/`, { headers })
            .then((res) => {
                if (cancelled) return;
                setListing({ ...res.data, category: cat });
            })
            .catch((err) => {
                if (cancelled) return;
                if (axios.isAxiosError(err) && err.response?.status === 404) {
                    setError('not_found');
                } else {
                    setError('error');
                }
            })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [cat, idOrSlug, reg.listEndpoint]);

    const images = useMemo(() => {
        if (!listing) return [] as string[];
        const all: string[] = [];
        if (listing.cover_image) all.push(listing.cover_image);
        if (listing.gallery) {
            for (const g of listing.gallery) if (!all.includes(g)) all.push(g);
        }
        return all;
    }, [listing]);

    const isMine = me && listing && me.id === listing.owner;

    const onShare = async () => {
        if (typeof window === 'undefined') return;
        try {
            await navigator.clipboard.writeText(window.location.href);
            showToast('Link copied to clipboard.', 'success');
        } catch {
            showToast('Could not copy link.', 'error');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-10 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto space-y-6">
                    <Skeleton className="h-9 w-32" rounded="full" />
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-4">
                            <Skeleton className="aspect-[16/10] w-full" rounded="lg" />
                            <Skeleton className="h-8 w-2/3" />
                            <Skeleton className="h-4 w-1/3" />
                            <Skeleton className="h-32 w-full" rounded="md" />
                        </div>
                        <div className="space-y-4">
                            <Skeleton className="h-40 w-full" rounded="lg" />
                            <Skeleton className="h-32 w-full" rounded="lg" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (error === 'not_found' || !listing) {
        return (
            <div className="min-h-[70vh] bg-gray-50 dark:bg-slate-950 flex items-center justify-center px-4">
                <EmptyState
                    icon={<reg.icon className="w-7 h-7" />}
                    title="Listing not found"
                    description="This listing may have been removed or never existed."
                    action={
                        <Button onClick={() => router.push(reg.browseHref())}>
                            Browse {reg.pluralLabel}
                        </Button>
                    }
                />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-[70vh] bg-gray-50 dark:bg-slate-950 flex items-center justify-center px-4">
                <EmptyState
                    icon={<reg.icon className="w-7 h-7" />}
                    title="We couldn't load this listing"
                    description="Please check your connection and try again."
                    action={<Button onClick={() => router.refresh()}>Retry</Button>}
                />
            </div>
        );
    }

    const price = listingPrimaryPrice(listing);
    const subLabel = listingSubcategoryLabel(listing);
    const owner = listing.owner_details;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-6xl mx-auto space-y-5">
                {/* Breadcrumb / back */}
                <div className="flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={() => safeBack(router, '/marketplace')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Back
                    </button>
                    <Link
                        href={reg.browseHref()}
                        className={cn(
                            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all',
                            reg.accent.tint, reg.accent.text, 'hover:opacity-80',
                        )}
                    >
                        <reg.icon className="w-3.5 h-3.5" />
                        Browse {reg.pluralLabel}
                    </Link>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* ── Main column ───────────────────────────────────── */}
                    <main className="lg:col-span-2 space-y-5">
                        {/* Gallery */}
                        <div className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800/80 overflow-hidden">
                            <Gallery images={images} reg={reg} idx={imgIndex} setIdx={setImgIndex} />
                        </div>

                        {/* Title + price + meta */}
                        <div className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800/80 p-5 md:p-6 space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className={cn(
                                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider',
                                    reg.accent.tint, reg.accent.text,
                                )}>
                                    <reg.icon className="w-3 h-3" />
                                    {reg.label}
                                </span>
                                {subLabel && <Badge tone="neutral">{subLabel}</Badge>}
                                <span className="text-[11px] text-gray-400 dark:text-slate-500 font-medium tabular-nums">
                                    Posted {timeAgo(listing.created_at)}
                                </span>
                            </div>

                            <h1 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-slate-100 leading-tight tracking-tight">
                                {listing.title}
                            </h1>

                            <div className="flex items-center justify-between gap-3 flex-wrap">
                                <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-slate-400">
                                    <MapPin className="w-4 h-4" />
                                    <span>{listing.location || '—'}</span>
                                </div>
                                <span className={cn(
                                    'font-black text-xl md:text-2xl',
                                    price === 'Free' ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-900 dark:text-slate-100',
                                )}>
                                    {price}
                                </span>
                            </div>
                        </div>

                        {/* Category-specific details */}
                        <CategoryDetails listing={listing} cat={cat} />

                        {/* Description */}
                        <div className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800/80 p-5 md:p-6">
                            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-3">
                                Description
                            </h2>
                            <p className="text-sm md:text-base text-gray-800 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                                {listing.description || 'No description provided.'}
                            </p>
                        </div>
                    </main>

                    {/* ── Sidebar ──────────────────────────────────────── */}
                    <aside className="space-y-5">
                        {/* Contact card */}
                        <div className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800/80 p-5 md:p-6 lg:sticky lg:top-24">
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-3">
                                Listed by
                            </p>
                            <div className="flex items-center gap-3">
                                <Avatar name={owner?.display_name || owner?.email} size="lg" />
                                <div className="min-w-0">
                                    <p className="font-bold text-sm text-gray-900 dark:text-slate-100 truncate flex items-center gap-1">
                                        {owner?.display_name || owner?.email?.split('@')[0] || 'Seller'}
                                        {owner?.is_verified && <BadgeCheck className="w-3.5 h-3.5 text-blue-500" />}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                                        Member of SettleAU
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 space-y-2">
                                {isMine ? (
                                    <>
                                        <div className="rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-bold p-3 text-center">
                                            This is your listing.
                                        </div>
                                        <Button
                                            variant="primary"
                                            fullWidth
                                            leftIcon={<Pencil className="w-4 h-4" />}
                                            onClick={() => router.push(`/post?edit=${listing.id}&type=${cat}`)}
                                        >
                                            Edit listing
                                        </Button>
                                    </>
                                ) : (
                                    <Button
                                        variant="primary"
                                        fullWidth
                                        leftIcon={<Send className="w-4 h-4" />}
                                        onClick={() => setShowInquiry(true)}
                                    >
                                        Contact {reg.label.toLowerCase()} owner
                                    </Button>
                                )}
                                <Button
                                    variant="secondary"
                                    fullWidth
                                    leftIcon={<Share2 className="w-4 h-4" />}
                                    onClick={onShare}
                                >
                                    Copy link
                                </Button>
                                {me && !isMine && (
                                    <Button
                                        variant="ghost"
                                        fullWidth
                                        leftIcon={<Bookmark className="w-4 h-4" />}
                                        onClick={() => showToast('Save coming soon — bookmarks already work for posts. Wiring listings next.', 'info')}
                                    >
                                        Save for later
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Listing meta */}
                        <div className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800/80 p-5">
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-3">
                                Listing details
                            </p>
                            <dl className="text-xs space-y-2">
                                <div className="flex justify-between gap-3">
                                    <dt className="text-gray-500 dark:text-slate-400 font-medium">Category</dt>
                                    <dd className="font-bold text-gray-900 dark:text-slate-100">{reg.label}</dd>
                                </div>
                                {subLabel && (
                                    <div className="flex justify-between gap-3">
                                        <dt className="text-gray-500 dark:text-slate-400 font-medium">Type</dt>
                                        <dd className="font-bold text-gray-900 dark:text-slate-100">{subLabel}</dd>
                                    </div>
                                )}
                                <div className="flex justify-between gap-3">
                                    <dt className="text-gray-500 dark:text-slate-400 font-medium">Posted</dt>
                                    <dd className="font-bold text-gray-900 dark:text-slate-100">{timeAgo(listing.created_at)}</dd>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <dt className="text-gray-500 dark:text-slate-400 font-medium">Reference</dt>
                                    <dd className="font-mono text-gray-700 dark:text-slate-300 text-[11px]">#{listing.id}</dd>
                                </div>
                            </dl>
                        </div>
                    </aside>
                </div>
            </div>

            {showInquiry && (
                <InquiryModal
                    listing={listing}
                    me={me ?? null}
                    onClose={() => setShowInquiry(false)}
                    onSent={() => {}}
                    showToast={showToast}
                />
            )}
        </div>
    );
}


function Gallery({ images, reg, idx, setIdx }: {
    images: string[];
    reg: typeof MARKETPLACE_REGISTRY['items'];
    idx: number;
    setIdx: (n: number) => void;
}) {
    if (images.length === 0) {
        const Icon = reg.icon;
        return (
            <div className={cn(
                'relative aspect-[16/9] w-full flex items-center justify-center bg-gradient-to-br',
                reg.accent.gradient,
            )}>
                <Icon className="w-20 h-20 text-white/80" />
            </div>
        );
    }
    return (
        <div className="relative aspect-[16/9] w-full bg-gray-100 dark:bg-slate-950 group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={images[idx]}
                alt={`Listing image ${idx + 1}`}
                className="w-full h-full object-cover transition-opacity duration-300"
                loading="eager"
            />
            {images.length > 1 && (
                <>
                    <button
                        type="button"
                        onClick={() => setIdx(idx === 0 ? images.length - 1 : idx - 1)}
                        aria-label="Previous image"
                        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 text-gray-800 dark:text-slate-100 shadow-md opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setIdx(idx === images.length - 1 ? 0 : idx + 1)}
                        aria-label="Next image"
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 text-gray-800 dark:text-slate-100 shadow-md opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                        {images.map((_, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => setIdx(i)}
                                aria-label={`Show image ${i + 1}`}
                                className={cn(
                                    'h-1.5 rounded-full transition-all',
                                    i === idx ? 'w-6 bg-white' : 'w-1.5 bg-white/60 hover:bg-white/80',
                                )}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}


function CategoryDetails({ listing, cat }: { listing: AnyMarketplaceListing; cat: MarketplaceCategory }) {
    if (cat === 'items') {
        const i = listing as ItemListing;
        return (
            <DetailCard title="Item details">
                <DetailRow icon={<Hash className="w-3.5 h-3.5" />} label="Condition" value={i.condition_display || i.condition} />
                <DetailRow icon={<DollarSign className="w-3.5 h-3.5" />} label="Negotiable" value={i.is_negotiable ? 'Yes' : 'No'} />
                {i.is_free && <DetailRow icon={<DollarSign className="w-3.5 h-3.5" />} label="Price" value="Free" />}
            </DetailCard>
        );
    }
    if (cat === 'vehicles') {
        const v = listing as VehicleListing;
        return (
            <DetailCard title="Vehicle details">
                {v.make && <DetailRow icon={<Hash className="w-3.5 h-3.5" />} label="Make" value={v.make} />}
                {v.model && <DetailRow icon={<Hash className="w-3.5 h-3.5" />} label="Model" value={v.model} />}
                {v.year && <DetailRow icon={<Calendar className="w-3.5 h-3.5" />} label="Year" value={String(v.year)} />}
                {v.kms != null && <DetailRow icon={<Hash className="w-3.5 h-3.5" />} label="Odometer" value={`${v.kms.toLocaleString()} km`} />}
                <DetailRow icon={<Hash className="w-3.5 h-3.5" />} label="Transmission" value={v.transmission_display || v.transmission} />
                <DetailRow icon={<Hash className="w-3.5 h-3.5" />} label="Fuel" value={v.fuel_display || v.fuel} />
                <DetailRow icon={<Hash className="w-3.5 h-3.5" />} label="Condition" value={v.condition_display || v.condition} />
                {v.rego_expiry && <DetailRow icon={<Calendar className="w-3.5 h-3.5" />} label="Rego expiry" value={v.rego_expiry} />}
            </DetailCard>
        );
    }
    if (cat === 'services') {
        const s = listing as ServiceListing;
        return (
            <DetailCard title="Service details">
                <DetailRow icon={<DollarSign className="w-3.5 h-3.5" />} label="Pricing" value={s.rate_type_display || s.rate_type} />
                {s.availability && <DetailRow icon={<Calendar className="w-3.5 h-3.5" />} label="Availability" value={s.availability} />}
                {s.service_area && <DetailRow icon={<MapPin className="w-3.5 h-3.5" />} label="Service area" value={s.service_area} />}
            </DetailCard>
        );
    }
    if (cat === 'events') {
        const e = listing as EventListing;
        return (
            <DetailCard title="Event details">
                <DetailRow icon={<Calendar className="w-3.5 h-3.5" />} label="Starts" value={shortDateTime(e.starts_at)} />
                {e.ends_at && <DetailRow icon={<Calendar className="w-3.5 h-3.5" />} label="Ends" value={shortDateTime(e.ends_at)} />}
                {e.capacity != null && <DetailRow icon={<UsersIcon className="w-3.5 h-3.5" />} label="Capacity" value={`${e.capacity} spots`} />}
                {e.rsvp_url && (
                    <DetailRow
                        icon={<Ticket className="w-3.5 h-3.5" />}
                        label="RSVP"
                        value={(
                            <a
                                href={e.rsvp_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-indigo-600 dark:text-indigo-400 hover:underline focus-visible:outline-none focus-visible:underline"
                            >
                                {e.rsvp_url}
                            </a>
                        )}
                    />
                )}
            </DetailCard>
        );
    }
    return null;
}


function DetailCard({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800/80 p-5 md:p-6">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-3">
                {title}
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs md:text-sm">
                {children}
            </dl>
        </div>
    );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-3 py-1 border-b border-gray-100/70 dark:border-slate-800/60 last:border-b-0">
            <dt className="inline-flex items-center gap-1.5 text-gray-500 dark:text-slate-400 font-medium">
                <span className="text-gray-400 dark:text-slate-500">{icon}</span>
                <span>{label}</span>
            </dt>
            <dd className="font-bold text-gray-900 dark:text-slate-100 text-right">{value}</dd>
        </div>
    );
}

// Silence unused warning for Loader2 (kept for future use)
void Loader2;
