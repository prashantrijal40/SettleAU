"use client";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { Search, X, Clock, ArrowUpRight, CornerDownLeft, Loader2, TrendingUp } from 'lucide-react';
import {
    MARKETPLACE_REGISTRY, MARKETPLACE_CATEGORY_ORDER, listingPrimaryPrice,
} from './marketplace-registry';
import { cn } from '../../../components/ui/cn';
import { useRecentSearches } from '../_hooks/useRecentSearches';
import type { AnyMarketplaceListing, MarketplaceBrowseResponse, MarketplaceCategory } from '../../../types';

const API = process.env.NEXT_PUBLIC_API_URL;

interface Props {
    /** The committed search query (drives the marketplace filter). */
    value: string;
    /** Commit a free-text search (sets the marketplace `q` filter). */
    onCommit: (query: string) => void;
    /** Currently-selected category (scopes suggestions + placeholder). */
    category: MarketplaceCategory | null;
    placeholder?: string;
}

/** One selectable row in the dropdown (keyboard-navigable). */
type Row =
    | { kind: 'search'; term: string }
    | { kind: 'recent'; term: string }
    | { kind: 'listing'; listing: AnyMarketplaceListing };

export function MarketplaceSearch({ value, onCommit, category, placeholder }: Props) {
    const router = useRouter();
    const { items: recent, record, remove, clear } = useRecentSearches();

    const [draft, setDraft] = useState(value);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const [suggestions, setSuggestions] = useState<AnyMarketplaceListing[]>([]);
    const [loading, setLoading] = useState(false);

    const rootRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const listboxId = useId();

    // Keep the draft in sync if the committed value changes externally (e.g. a saved search applied).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { setDraft(value); }, [value]);

    // Debounced live suggestions (≥2 chars).
    useEffect(() => {
        const q = draft.trim();
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (q.length < 2) { setSuggestions([]); setLoading(false); return; }
        setLoading(true);
        const ctrl = new AbortController();
        const t = setTimeout(async () => {
            try {
                const p = new URLSearchParams();
                p.set('q', q);
                if (category) p.set('category', category);
                p.set('limit', '6');
                const res = await axios.get<MarketplaceBrowseResponse>(`${API}/api/marketplace/browse/?${p.toString()}`, { signal: ctrl.signal });
                setSuggestions(res.data.results || []);
            } catch {
                /* aborted or failed — leave previous suggestions */
            } finally {
                setLoading(false);
            }
        }, 220);
        return () => { clearTimeout(t); ctrl.abort(); };
    }, [draft, category]);

    // Close on outside click.
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, [open]);

    // Global shortcuts: "/" and ⌘K / Ctrl+K focus the search.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement)?.tagName;
            const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable;
            if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
                e.preventDefault();
                inputRef.current?.focus();
                setOpen(true);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const trimmed = draft.trim();

    // Build the flat, keyboard-navigable row list for the current state.
    const rows: Row[] = useMemo(() => {
        const out: Row[] = [];
        if (trimmed.length >= 1) out.push({ kind: 'search', term: trimmed });
        if (trimmed.length < 2) {
            recent.forEach(term => out.push({ kind: 'recent', term }));
        } else {
            suggestions.forEach(listing => out.push({ kind: 'listing', listing }));
        }
        return out;
    }, [trimmed, recent, suggestions]);

    // Reset highlight whenever the row set changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { setActive(-1); }, [draft, open]);

    const commitSearch = useCallback((term: string) => {
        const t = term.trim();
        record(t);
        onCommit(t);
        setOpen(false);
        inputRef.current?.blur();
    }, [onCommit, record]);

    const openListing = useCallback((listing: AnyMarketplaceListing) => {
        const cat = (listing.category || 'items') as MarketplaceCategory;
        const reg = MARKETPLACE_REGISTRY[cat];
        if (!reg) return;
        record(trimmed);
        setOpen(false);
        router.push(reg.detailHref(listing.slug || listing.id));
    }, [router, record, trimmed]);

    const selectRow = useCallback((row: Row) => {
        if (row.kind === 'listing') openListing(row.listing);
        else commitSearch(row.term);
    }, [openListing, commitSearch]);

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(i => Math.min(rows.length - 1, i + 1)); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(-1, i - 1)); return; }
        if (e.key === 'Enter') {
            e.preventDefault();
            if (active >= 0 && rows[active]) selectRow(rows[active]);
            else if (trimmed) commitSearch(trimmed);
            return;
        }
    };

    const showDropdown = open && rows.length > 0;

    return (
        <div ref={rootRef} className="relative flex-1 min-w-0">
            <div className={cn(
                'inline-flex w-full items-center gap-2.5 px-3.5 py-3 rounded-xl transition-all shadow-sm',
                'bg-white dark:bg-slate-950/70 border-2',
                open
                    ? 'border-indigo-500 ring-4 ring-indigo-500/15'
                    : 'border-gray-200 dark:border-slate-700/80 hover:border-gray-300 dark:hover:border-slate-600',
            )}>
                <Search className={cn('w-[18px] h-[18px] shrink-0', open ? 'text-indigo-500' : 'text-gray-400 dark:text-slate-500')} />
                <input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    name="marketplace-search"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    data-1p-ignore
                    data-lpignore="true"
                    aria-expanded={showDropdown}
                    aria-controls={listboxId}
                    aria-autocomplete="list"
                    aria-activedescendant={active >= 0 ? `${listboxId}-opt-${active}` : undefined}
                    value={draft}
                    onChange={(e) => { setDraft(e.target.value); setOpen(true); }}
                    onFocus={() => setOpen(true)}
                    onKeyDown={onKeyDown}
                    placeholder={placeholder || 'Search jobs, rooms, items, vehicles…'}
                    aria-label="Search marketplace"
                    className="w-full bg-transparent text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none"
                />
                {draft ? (
                    <button
                        type="button"
                        onClick={() => { setDraft(''); onCommit(''); inputRef.current?.focus(); setOpen(true); }}
                        aria-label="Clear search"
                        className="p-0.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                ) : (
                    <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 h-5 rounded-md border border-gray-200 dark:border-slate-700 text-[10px] font-bold text-gray-400 dark:text-slate-500 select-none">
                        /
                    </kbd>
                )}
            </div>

            {showDropdown && (
                <div
                    id={listboxId}
                    role="listbox"
                    className="absolute z-50 mt-2 w-full overflow-hidden rounded-2xl border border-gray-200/70 dark:border-slate-700/70 bg-white dark:bg-slate-900 shadow-[0_16px_48px_rgb(0,0,0,0.12)] dark:shadow-[0_16px_48px_rgb(0,0,0,0.5)] animate-in fade-in slide-in-from-top-1 duration-150"
                >
                    {/* Search-for action */}
                    {rows[0]?.kind === 'search' && (
                        <Option
                            id={`${listboxId}-opt-0`}
                            active={active === 0}
                            onSelect={() => selectRow(rows[0])}
                            onHover={() => setActive(0)}
                        >
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 shrink-0">
                                <Search className="w-4 h-4" />
                            </span>
                            <span className="flex-1 min-w-0 text-sm font-bold text-gray-900 dark:text-slate-100 truncate">
                                Search for “{trimmed}”
                            </span>
                            <CornerDownLeft className="w-3.5 h-3.5 text-gray-300 dark:text-slate-600 shrink-0" />
                        </Option>
                    )}

                    {/* Recent searches (empty/short query) */}
                    {trimmed.length < 2 && recent.length > 0 && (
                        <>
                            <Header label="Recent searches" action={<button type="button" onMouseDown={(e) => { e.preventDefault(); clear(); }} className="text-[11px] font-bold text-gray-400 hover:text-rose-500 dark:hover:text-rose-400">Clear</button>} />
                            {recent.map((term, i) => {
                                const idx = (rows[0]?.kind === 'search' ? 1 : 0) + i;
                                return (
                                    <Option
                                        key={term}
                                        id={`${listboxId}-opt-${idx}`}
                                        active={active === idx}
                                        onSelect={() => commitSearch(term)}
                                        onHover={() => setActive(idx)}
                                    >
                                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 shrink-0">
                                            <Clock className="w-4 h-4" />
                                        </span>
                                        <span className="flex-1 min-w-0 text-sm font-medium text-gray-700 dark:text-slate-200 truncate">{term}</span>
                                        <button
                                            type="button"
                                            onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); remove(term); }}
                                            aria-label={`Remove ${term}`}
                                            className="p-1 rounded-md text-gray-300 hover:text-rose-500 dark:text-slate-600 dark:hover:text-rose-400 shrink-0"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </Option>
                                );
                            })}
                        </>
                    )}

                    {/* Live listing suggestions */}
                    {trimmed.length >= 2 && (
                        <>
                            <Header label={loading ? 'Searching…' : suggestions.length ? 'Matching listings' : 'No matching listings'} action={loading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" /> : undefined} />
                            {suggestions.map((listing, i) => {
                                const idx = (rows[0]?.kind === 'search' ? 1 : 0) + i;
                                const cat = (listing.category || 'items') as MarketplaceCategory;
                                const reg = MARKETPLACE_REGISTRY[cat];
                                if (!reg) return null;
                                const Icon = reg.icon;
                                const price = listingPrimaryPrice({ ...listing, category: cat });
                                return (
                                    <Option
                                        key={`${cat}-${listing.id}`}
                                        id={`${listboxId}-opt-${idx}`}
                                        active={active === idx}
                                        onSelect={() => openListing(listing)}
                                        onHover={() => setActive(idx)}
                                    >
                                        <span className={cn('inline-flex items-center justify-center w-8 h-8 rounded-lg shrink-0', reg.accent.tint, reg.accent.text)}>
                                            <Icon className="w-4 h-4" />
                                        </span>
                                        <span className="flex-1 min-w-0">
                                            <span className="block text-sm font-bold text-gray-900 dark:text-slate-100 truncate">{listing.title}</span>
                                            <span className="block text-[11px] text-gray-500 dark:text-slate-400 truncate">
                                                {reg.label}{listing.location ? ` · ${listing.location}` : ''}{price && price !== '—' ? ` · ${price}` : ''}
                                            </span>
                                        </span>
                                        <ArrowUpRight className="w-4 h-4 text-gray-300 dark:text-slate-600 shrink-0" />
                                    </Option>
                                );
                            })}
                        </>
                    )}

                    {/* Browse-by-category quick links (empty query, no recents) */}
                    {trimmed.length < 2 && recent.length === 0 && (
                        <>
                            <Header label="Browse by category" />
                            <div className="flex flex-wrap gap-1.5 p-2.5">
                                {MARKETPLACE_CATEGORY_ORDER.map((slug) => {
                                    const reg = MARKETPLACE_REGISTRY[slug];
                                    const Icon = reg.icon;
                                    return (
                                        <button
                                            key={slug}
                                            type="button"
                                            onMouseDown={(e) => { e.preventDefault(); setOpen(false); router.push(reg.browseHref()); }}
                                            className={cn('inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors',
                                                'bg-gray-50 dark:bg-slate-800/60 border-gray-200/60 dark:border-slate-700/60 hover:bg-gray-100 dark:hover:bg-slate-800', reg.accent.text)}
                                        >
                                            <Icon className="w-3.5 h-3.5" /> {reg.pluralLabel}
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    )}

                    {/* Footer hint */}
                    <div className="flex items-center justify-end gap-3 px-3 py-2 border-t border-gray-100 dark:border-slate-800 text-[10px] font-semibold text-gray-400 dark:text-slate-500">
                        <span className="inline-flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Live results</span>
                        <span className="inline-flex items-center gap-1"><kbd className="px-1 rounded border border-gray-200 dark:border-slate-700">↑</kbd><kbd className="px-1 rounded border border-gray-200 dark:border-slate-700">↓</kbd> navigate</span>
                        <span className="inline-flex items-center gap-1"><kbd className="px-1 rounded border border-gray-200 dark:border-slate-700">↵</kbd> select</span>
                    </div>
                </div>
            )}
        </div>
    );
}

function Option({ id, active, onSelect, onHover, children }: {
    id: string;
    active: boolean;
    onSelect: () => void;
    onHover: () => void;
    children: React.ReactNode;
}) {
    return (
        <div
            id={id}
            role="option"
            aria-selected={active}
            onMouseEnter={onHover}
            onMouseDown={(e) => { e.preventDefault(); onSelect(); }}
            className={cn(
                'flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors',
                active ? 'bg-indigo-50 dark:bg-indigo-500/10' : 'hover:bg-gray-50 dark:hover:bg-slate-800/50',
            )}
        >
            {children}
        </div>
    );
}

function Header({ label, action }: { label: string; action?: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 dark:text-slate-500">{label}</span>
            {action}
        </div>
    );
}
