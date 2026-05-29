"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import useSWR from 'swr';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, PlusCircle, ShoppingBag, Bookmark } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useProfile } from '../../hooks/useProfile';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn } from '../../components/ui/cn';
import { CategoryStrip } from './_components/CategoryStrip';
import { MarketplaceHeader } from './_components/MarketplaceHeader';
import { setLocationAutoApplyOptOut } from './_components/MarketplaceLocation';
import { MarketplaceFilters } from './_components/MarketplaceFilters';
import { MarketplaceCard } from './_components/MarketplaceCard';
import { InquiryModal } from './_components/InquiryModal';
import { SortTabs } from './_components/SortTabs';
import { QuickFilters, type QuickFilterKey } from './_components/QuickFilters';
import { ViewToggle, type ViewMode } from './_components/ViewToggle';
import { SpotlightStrip } from './_components/SpotlightStrip';
import { RecentlyViewedStrip } from './_components/RecentlyViewedStrip';
import { SavedSearchesBar } from './_components/SavedSearchesBar';
import { MARKETPLACE_CATEGORY_ORDER } from './_components/marketplace-registry';
import { useBookmarks } from './_hooks/useBookmarks';
import { useSavedSearches, type SavedSearchInput } from './_hooks/useSavedSearches';
import type {
    MarketplaceCategory, MarketplaceSort, MarketplaceBrowseResponse,
    MarketplaceCategoryCounts, AnyMarketplaceListing,
} from '../../types';

const API = process.env.NEXT_PUBLIC_API_URL;
const PAGE_SIZE = 24;

function isValidCategory(v: string | null): v is MarketplaceCategory {
    return !!v && MARKETPLACE_CATEGORY_ORDER.includes(v as MarketplaceCategory);
}

function parseQuickFilters(raw: string | null): QuickFilterKey[] {
    if (!raw) return [];
    const allowed: QuickFilterKey[] = ['free', 'verified', 'has_photo', 'today', 'this_week'];
    return raw.split(',').map((s) => s.trim()).filter((v): v is QuickFilterKey => (allowed as string[]).includes(v));
}

export default function MarketplacePage() {
    return (
        <Suspense fallback={<MarketplacePageFallback />}>
            <MarketplacePageInner />
        </Suspense>
    );
}

function MarketplacePageFallback() {
    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
        </div>
    );
}

function MarketplacePageInner() {
    const searchParams = useSearchParams();
    const { profile: me } = useProfile();
    const { showToast } = useToast();

    // ── URL-synced filter state ──────────────────────────────────────
    const initialCategory = searchParams.get('category');
    const [category, setCategoryState] = useState<MarketplaceCategory | null>(
        isValidCategory(initialCategory) ? initialCategory : null,
    );
    const [query, setQuery] = useState(searchParams.get('q') ?? '');
    const [location, setLocation] = useState(searchParams.get('location') ?? '');
    const [subcategory, setSubcategory] = useState(searchParams.get('subcategory') ?? '');
    const [priceMin, setPriceMin] = useState(searchParams.get('price_min') ?? '');
    const [priceMax, setPriceMax] = useState(searchParams.get('price_max') ?? '');
    const [sort, setSort] = useState<MarketplaceSort>(
        (searchParams.get('sort') as MarketplaceSort) || 'latest',
    );
    const [quickFilters, setQuickFilters] = useState<QuickFilterKey[]>(parseQuickFilters(searchParams.get('quick')));
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);

    // Persist view mode across sessions
    useEffect(() => {
        const saved = window.localStorage.getItem('settleau:marketplace:viewMode');
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (saved === 'grid' || saved === 'list') setViewMode(saved);
    }, []);
    useEffect(() => {
        window.localStorage.setItem('settleau:marketplace:viewMode', viewMode);
    }, [viewMode]);

    const setCategory = useCallback((next: MarketplaceCategory | null) => {
        setCategoryState(next);
        setSubcategory('');
    }, []);

    const toggleQuickFilter = useCallback((k: QuickFilterKey) => {
        setQuickFilters((prev) => prev.includes(k) ? prev.filter(x => x !== k) : [...prev, k]);
    }, []);

    // Sync filter state → URL (bypassing router background navigation requests to prevent page lag)
    useEffect(() => {
        const params = new URLSearchParams();
        if (category) params.set('category', category);
        if (query) params.set('q', query);
        if (location) params.set('location', location);
        if (subcategory) params.set('subcategory', subcategory);
        if (priceMin) params.set('price_min', priceMin);
        if (priceMax) params.set('price_max', priceMax);
        if (sort && sort !== 'latest') params.set('sort', sort);
        if (quickFilters.length > 0) params.set('quick', quickFilters.join(','));
        const qs = params.toString();
        const newUrl = qs ? `/marketplace?${qs}` : '/marketplace';
        window.history.replaceState(null, '', newUrl);
    }, [category, query, location, subcategory, priceMin, priceMax, sort, quickFilters]);

    // ── Counts (drives the strip badges) ─────────────────────────────
    const { data: counts, isLoading: countsLoading } = useSWR<MarketplaceCategoryCounts>(
        '/api/marketplace/categories/counts/',
        { revalidateOnFocus: false, dedupingInterval: 30_000 },
    );

    // ── Browse fetch ──────────────────────────────────────────────────
    const browseKey = useMemo(() => {
        const p = new URLSearchParams();
        if (category) p.set('category', category);
        if (query) p.set('q', query);
        if (location) p.set('location', location);
        if (subcategory) p.set('subcategory', subcategory);
        if (priceMin) p.set('price_min', priceMin);
        if (priceMax) p.set('price_max', priceMax);
        if (sort && sort !== 'latest') p.set('sort', sort);
        p.set('limit', String(PAGE_SIZE));
        return `/api/marketplace/browse/?${p.toString()}`;
    }, [category, query, location, subcategory, priceMin, priceMax, sort]);

    const { data, error, isLoading, isValidating, mutate } = useSWR<MarketplaceBrowseResponse>(
        browseKey,
        { 
            revalidateOnFocus: false, 
            dedupingInterval: 1500,
            keepPreviousData: true
        },
    );
    const serverResults: AnyMarketplaceListing[] = useMemo(() => data?.results ?? [], [data]);
    const totalCount = data?.total ?? 0;

    // Track appended (infinite-scroll) results separately so SWR can replace serverResults on filter change.
    const [extra, setExtra] = useState<AnyMarketplaceListing[]>([]);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { setExtra([]); }, [browseKey]);
    const mergedResults = useMemo(() => {
        const seen = new Set<string>();
        const merged: AnyMarketplaceListing[] = [];
        for (const r of [...serverResults, ...extra]) {
            const key = `${r.category || ''}-${r.id}`;
            if (seen.has(key)) continue;
            seen.add(key);
            merged.push(r);
        }
        return merged;
    }, [serverResults, extra]);

    // Apply client-side quick filters.
    // Time-based filters ("today", "this_week") compare against a stable reference
    // captured when the active filter set changes — pinning "now" avoids items bouncing
    // in and out of the filter mid-tick, and keeps the memo idempotent for re-renders.
    const [nowAnchor, setNowAnchor] = useState<number>(() => Date.now());
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setNowAnchor(Date.now());
    }, [quickFilters, browseKey]);

    const results = useMemo(() => {
        if (quickFilters.length === 0) return mergedResults;
        const dayMs = 24 * 60 * 60 * 1000;
        return mergedResults.filter((l) => {
            for (const k of quickFilters) {
                if (k === 'free') {
                    const isFreeFlag = (l as { is_free?: boolean }).is_free === true;
                    const priceNum = Number((l as { price?: number | null }).price ?? NaN);
                    const isZeroPrice = Number.isFinite(priceNum) && priceNum === 0;
                    if (!isFreeFlag && !isZeroPrice) return false;
                }
                if (k === 'verified') {
                    if (!l.owner_details?.is_verified) return false;
                }
                if (k === 'has_photo') {
                    if (!l.cover_image && !(l.gallery && l.gallery[0])) return false;
                }
                if (k === 'today') {
                    if (nowAnchor - new Date(l.created_at).getTime() > dayMs) return false;
                }
                if (k === 'this_week') {
                    if (nowAnchor - new Date(l.created_at).getTime() > 7 * dayMs) return false;
                }
            }
            return true;
        });
    }, [mergedResults, quickFilters, nowAnchor]);

    // Infinite scroll
    const [loadingMore, setLoadingMore] = useState(false);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const loadMore = useCallback(async () => {
        if (loadingMore || isLoading || !category) return;
        if (mergedResults.length >= totalCount) return;
        setLoadingMore(true);
        try {
            const p = new URLSearchParams();
            p.set('category', category);
            if (query) p.set('q', query);
            if (location) p.set('location', location);
            if (subcategory) p.set('subcategory', subcategory);
            if (priceMin) p.set('price_min', priceMin);
            if (priceMax) p.set('price_max', priceMax);
            if (sort && sort !== 'latest') p.set('sort', sort);
            p.set('limit', String(PAGE_SIZE));
            p.set('offset', String(mergedResults.length));
            const res = await axios.get<MarketplaceBrowseResponse>(`${API}/api/marketplace/browse/?${p.toString()}`);
            const next = res.data.results || [];
            if (next.length > 0) {
                setExtra(prev => [...prev, ...next]);
            }
        } catch {
            // swallow; user can scroll again
        } finally {
            setLoadingMore(false);
        }
    }, [loadingMore, isLoading, category, query, location, subcategory, priceMin, priceMax, sort, mergedResults.length, totalCount]);

    useEffect(() => {
        if (!category) return;
        const node = sentinelRef.current;
        if (!node) return;
        const obs = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && mergedResults.length < totalCount && !loadingMore && !isLoading) {
                loadMore();
            }
        }, { threshold: 0.1, rootMargin: '200px' });
        obs.observe(node);
        return () => obs.unobserve(node);
    }, [loadMore, mergedResults.length, totalCount, loadingMore, isLoading, category]);

    // ── Inquiry modal ─────────────────────────────────────────────────
    const [inquiryTarget, setInquiryTarget] = useState<AnyMarketplaceListing | null>(null);

    // ── Bookmarks + saved searches ────────────────────────────────────
    const { keys: bookmarkKeys, count: bookmarkCount } = useBookmarks();
    const { items: savedSearches, save: saveSearch, remove: removeSearch } = useSavedSearches();

    const currentSearchSummary: SavedSearchInput = useMemo(() => ({
        category, query, location, subcategory, priceMin, priceMax, sort, quickFilters,
    }), [category, query, location, subcategory, priceMin, priceMax, sort, quickFilters]);

    const hasFilters = !!(query || location || subcategory || priceMin || priceMax || sort !== 'latest' || quickFilters.length > 0);

    const handleSaveCurrent = useCallback(() => {
        const entry = saveSearch(currentSearchSummary);
        showToast(`Search saved: ${entry.name}`, 'success');
    }, [saveSearch, currentSearchSummary, showToast]);

    const handleApplySaved = useCallback((s: typeof savedSearches[number]) => {
        setCategoryState(s.category);
        setQuery(s.query);
        setLocation(s.location);
        setSubcategory(s.subcategory);
        setPriceMin(s.priceMin);
        setPriceMax(s.priceMax);
        setSort(s.sort);
        setQuickFilters(s.quickFilters as QuickFilterKey[]);
    }, []);

    const resetAll = () => {
        setQuery(''); setLocation(''); setSubcategory('');
        setPriceMin(''); setPriceMax(''); setSort('latest');
        setQuickFilters([]);
        setLocationAutoApplyOptOut(true); // don't silently re-apply cached location on reload
    };

    // Saved listings drawer-view: derive from current results + recently viewed wouldn't capture all.
    // For MVP, just route the user to /marketplace?saved=1 which filters merged results to bookmark keys.
    const savedView = useMemo(() => {
        if (!savedDrawerOpen) return null;
        const bookmarked = mergedResults.filter((l) => {
            const k = `${l.category}:${l.id}`;
            return bookmarkKeys.has(k);
        });
        return bookmarked;
    }, [savedDrawerOpen, mergedResults, bookmarkKeys]);

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-4 md:py-6 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-4 md:space-y-5">
                {/* Compact header */}
                <MarketplaceHeader
                    category={category}
                    totalCount={counts?._total}
                    query={query}
                    location={location}
                    onQueryChange={setQuery}
                    onLocationChange={setLocation}
                    bookmarkCount={bookmarkCount}
                    onOpenSaved={() => setSavedDrawerOpen((v) => !v)}
                />

                {/* Category strip (with skeleton when counts loading) */}
                {countsLoading && !counts ? (
                    <CategoryStripSkeleton />
                ) : (
                    <CategoryStrip
                        selected={category}
                        counts={counts ?? null}
                        onSelect={setCategory}
                    />
                )}

                {/* Saved searches bar */}
                <SavedSearchesBar
                    items={savedSearches}
                    canSave={hasFilters}
                    onSaveCurrent={handleSaveCurrent}
                    onApply={handleApplySaved}
                    onRemove={removeSearch}
                    currentSummary={currentSearchSummary}
                />

                {/* Spotlight strip (only when no quick/text filters) */}
                {!hasFilters && results.length > 0 && (
                    <SpotlightStrip listings={results} />
                )}

                {/* Recently viewed strip */}
                <RecentlyViewedStrip />

                {/* Sort tabs + quick filters + view toggle.
                    Mobile: sort tabs scroll horizontally, view toggle anchored top-right,
                    quick filters scroll horizontally on their own row.
                    Desktop: everything on one line, justified between. */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-3">
                    <div className="flex items-center gap-2 md:gap-3 min-w-0">
                        <div className="flex-1 md:flex-none overflow-x-auto no-scrollbar -mx-1 px-1">
                            <SortTabs value={sort} onChange={setSort} disablePrice={category === 'jobs'} />
                        </div>
                        <div className="md:hidden shrink-0">
                            <ViewToggle value={viewMode} onChange={setViewMode} />
                        </div>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="flex-1 md:flex-none min-w-0 overflow-x-auto no-scrollbar -mx-1 px-1">
                            <QuickFilters active={quickFilters} onToggle={toggleQuickFilter} onClear={() => setQuickFilters([])} />
                        </div>
                        <div className="hidden md:block shrink-0">
                            <ViewToggle value={viewMode} onChange={setViewMode} />
                        </div>
                    </div>
                </div>

                {/* Type chips + price range */}
                <MarketplaceFilters
                    category={category}
                    subcategory={subcategory}
                    priceMin={priceMin}
                    priceMax={priceMax}
                    onSubcategoryChange={setSubcategory}
                    onPriceMinChange={setPriceMin}
                    onPriceMaxChange={setPriceMax}
                    onResetAll={resetAll}
                    extraActiveCount={[query, location].filter(Boolean).length + quickFilters.length + (sort !== 'latest' ? 1 : 0)}
                />

                {/* Saved drawer (inline panel) */}
                {savedDrawerOpen && savedView && (
                    <SavedDrawer
                        listings={savedView}
                        bookmarkCount={bookmarkCount}
                        onClose={() => setSavedDrawerOpen(false)}
                        onInquire={setInquiryTarget}
                    />
                )}

                {/* Results header */}
                {!isLoading && !error && (
                    <div className="flex items-center justify-between gap-3 px-1">
                        <p className="text-xs md:text-sm font-bold text-gray-500 dark:text-slate-400">
                            {results.length > 0
                                ? <>
                                    <span className="text-gray-900 dark:text-slate-100 tabular-nums">{results.length.toLocaleString()}</span>
                                    {' result'}{results.length === 1 ? '' : 's'}
                                    {quickFilters.length > 0 && mergedResults.length > results.length && (
                                        <span className="text-gray-400 dark:text-slate-500">
                                            {' '}(filtered from {mergedResults.length.toLocaleString()})
                                        </span>
                                    )}
                                    {category && totalCount > mergedResults.length && (
                                        <span className="text-gray-400 dark:text-slate-500">
                                            {' '}of {totalCount.toLocaleString()} total
                                        </span>
                                    )}
                                </>
                                : 'No matches'}
                        </p>
                    </div>
                )}

                {/* Results grid / list */}
                {isLoading ? (
                    viewMode === 'grid' ? <GridSkeleton /> : <ListSkeleton />
                ) : error ? (
                    <EmptyState
                        icon={<ShoppingBag className="w-7 h-7" />}
                        title="We couldn't load the marketplace"
                        description="Please check your connection and try again."
                        action={<Button onClick={() => mutate()}>Retry</Button>}
                    />
                ) : results.length === 0 ? (
                    <EmptyState
                        icon={<ShoppingBag className="w-7 h-7" />}
                        title={hasFilters ? 'No listings match your filters' : 'Nothing to show yet'}
                        description={
                            hasFilters
                                ? 'Try removing a filter or broadening your search.'
                                : 'Be the first to post in this category — it only takes a minute.'
                        }
                        action={
                            hasFilters ? (
                                <Button variant="secondary" onClick={resetAll}>Reset filters</Button>
                            ) : (
                                <Link
                                    href="/post"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 transition-all shadow-md"
                                >
                                    <PlusCircle className="w-4 h-4" />
                                    Post a listing
                                </Link>
                            )
                        }
                    />
                ) : (
                    <div className={cn(
                        "transition-opacity duration-200",
                        isValidating ? "opacity-60 pointer-events-none" : "opacity-100"
                    )}>
                        {viewMode === 'grid' ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
                                {results.map((listing, idx) => (
                                    <MarketplaceCard
                                        key={`${listing.category || 'x'}-${listing.id}`}
                                        listing={listing}
                                        onInquire={() => setInquiryTarget(listing)}
                                        variant="grid"
                                        index={idx}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2 md:gap-3">
                                {results.map((listing, idx) => (
                                    <MarketplaceCard
                                        key={`${listing.category || 'x'}-${listing.id}`}
                                        listing={listing}
                                        onInquire={() => setInquiryTarget(listing)}
                                        variant="list"
                                        index={idx}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Infinite-scroll sentinel */}
                {!isLoading && !error && category && mergedResults.length > 0 && mergedResults.length < totalCount && (
                    <div ref={sentinelRef} className="py-6 flex justify-center text-gray-400 dark:text-slate-500">
                        {loadingMore ? (
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                                <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                                Loading more…
                            </div>
                        ) : (
                            <span className="text-xs font-bold uppercase tracking-wider">Scroll for more</span>
                        )}
                    </div>
                )}
                {!isLoading && !error && category && mergedResults.length > 0 && mergedResults.length >= totalCount && (
                    <p className="text-center text-xs font-bold uppercase tracking-wider text-gray-300 dark:text-slate-600 py-6">
                        You&apos;ve reached the end
                    </p>
                )}
            </div>

            {inquiryTarget && (
                <InquiryModal
                    listing={inquiryTarget}
                    me={me ?? null}
                    onClose={() => setInquiryTarget(null)}
                    onSent={() => { /* nothing extra; toast handles it */ }}
                    showToast={showToast}
                />
            )}
        </div>
    );
}

function GridSkeleton() {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5" role="status" aria-label="Loading listings">
            {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-gray-200/60 dark:border-slate-800/60 rounded-2xl overflow-hidden">
                    <Skeleton className="aspect-[16/10] w-full" rounded="md" />
                    <div className="p-4 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                        <div className="flex items-center justify-between pt-2">
                            <Skeleton className="h-5 w-20" />
                            <Skeleton className="h-7 w-20" rounded="full" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

function ListSkeleton() {
    return (
        <div className="flex flex-col gap-2 md:gap-3" role="status" aria-label="Loading listings">
            {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex gap-4 p-3 md:p-4 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-gray-200/60 dark:border-slate-800/60 rounded-2xl">
                    <Skeleton className="w-28 h-28 md:w-36 md:h-36 shrink-0" rounded="md" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="h-3 w-1/3" />
                        <div className="flex items-center justify-between pt-2">
                            <Skeleton className="h-5 w-24" />
                            <Skeleton className="h-7 w-24" rounded="full" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

function CategoryStripSkeleton() {
    return (
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0" role="status" aria-label="Loading categories">
            {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-28 shrink-0" rounded="full" />
            ))}
        </div>
    );
}

function SavedDrawer({
    listings, bookmarkCount, onClose, onInquire,
}: {
    listings: AnyMarketplaceListing[];
    bookmarkCount: number;
    onClose: () => void;
    onInquire: (l: AnyMarketplaceListing) => void;
}) {
    return (
        <section
            aria-label="Saved listings"
            className="bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl border border-indigo-200/60 dark:border-indigo-500/30 rounded-2xl p-4 md:p-5"
        >
            <div className="flex items-center justify-between mb-3 md:mb-4">
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                        <Bookmark className="w-3.5 h-3.5 fill-current" />
                    </span>
                    <h2 className="text-sm md:text-base font-black text-gray-900 dark:text-slate-100">
                        Saved
                    </h2>
                    <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 tabular-nums">
                        {bookmarkCount} {bookmarkCount === 1 ? 'listing' : 'listings'} · {listings.length} visible here
                    </span>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100 px-2 py-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                    Close
                </button>
            </div>
            {bookmarkCount === 0 ? (
                <p className="text-sm text-gray-500 dark:text-slate-400 py-3">
                    Tap the bookmark icon on any listing to save it here.
                </p>
            ) : listings.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-slate-400 py-3">
                    Your saved listings aren&apos;t in the current view. Clear filters or change category to see them.
                </p>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {listings.map((listing) => (
                        <MarketplaceCard
                            key={`saved-${listing.category}-${listing.id}`}
                            listing={listing}
                            onInquire={() => onInquire(listing)}
                            variant="grid"
                        />
                    ))}
                </div>
            )}
        </section>
    );
}
