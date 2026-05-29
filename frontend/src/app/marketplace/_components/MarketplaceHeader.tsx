"use client";
import Link from 'next/link';
import { PlusCircle, Bookmark } from 'lucide-react';
import { MARKETPLACE_REGISTRY } from './marketplace-registry';
import { MarketplaceSearch } from './MarketplaceSearch';
import { MarketplaceLocation } from './MarketplaceLocation';
import { cn } from '../../../components/ui/cn';
import type { MarketplaceCategory } from '../../../types';

interface Props {
    category: MarketplaceCategory | null;
    totalCount: number | undefined;
    query: string;
    location: string;
    onQueryChange: (v: string) => void;
    onLocationChange: (v: string) => void;
    bookmarkCount: number;
    onOpenSaved: () => void;
}

export function MarketplaceHeader({
    category, totalCount, query, location,
    onQueryChange, onLocationChange, bookmarkCount, onOpenSaved,
}: Props) {
    const reg = category ? MARKETPLACE_REGISTRY[category] : null;
    const title = reg ? reg.pluralLabel : 'Marketplace';
    const subtitle = reg
        ? `Community ${reg.pluralLabel.toLowerCase()} — verified and local.`
        : 'Jobs, rooms, items, vehicles, services & events.';
    const accentGradient = reg ? reg.accent.gradient : 'from-indigo-600 via-violet-600 to-fuchsia-600';

    return (
        // z-30 lifts the whole header (and the search/location dropdowns inside it) above
        // the page content below — the backdrop-blur creates a stacking context, so without
        // this the dropdowns get painted over by later siblings.
        <header className="relative z-30 rounded-2xl border border-gray-200/60 dark:border-slate-800/60 bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl">
            {/* Slim accent gradient bar on top (rounded; no overflow-hidden so the dropdowns can escape). */}
            <div className={cn('absolute top-0 left-2 right-2 h-1 rounded-b bg-gradient-to-r', accentGradient)} />

            <div className="flex flex-col lg:flex-row lg:items-center gap-4 p-4 md:p-5">
                {/* Title block */}
                <div className="flex items-center gap-3 min-w-0 lg:max-w-[34%]">
                    <div className={cn(
                        'shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-md bg-gradient-to-br',
                        accentGradient,
                    )}>
                        {reg ? <reg.icon className="w-5 h-5" /> : <SettleLogo />}
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 leading-tight truncate">
                            {title}
                        </h1>
                        <p className="text-[11px] md:text-xs text-gray-500 dark:text-slate-400 font-medium leading-snug truncate">
                            {typeof totalCount === 'number' && (
                                <span className="tabular-nums font-bold text-gray-700 dark:text-slate-300">
                                    {totalCount.toLocaleString()} active
                                </span>
                            )}
                            {typeof totalCount === 'number' && <span aria-hidden> · </span>}
                            <span>{subtitle}</span>
                        </p>
                    </div>
                </div>

                {/* Search (typeahead) + location (combobox) — sized larger for prominence */}
                <div className="flex-1 flex flex-col sm:flex-row gap-2">
                    <MarketplaceSearch
                        value={query}
                        onCommit={onQueryChange}
                        category={category}
                        placeholder={reg ? `Search ${reg.pluralLabel.toLowerCase()}…` : 'Search jobs, rooms, items, vehicles…'}
                    />
                    <MarketplaceLocation value={location} onChange={onLocationChange} />
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={onOpenSaved}
                        className={cn(
                            'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all',
                            'bg-gray-100 dark:bg-slate-800/60 text-gray-700 dark:text-slate-200',
                            'hover:bg-gray-200 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                        )}
                        aria-label={`Saved listings (${bookmarkCount})`}
                    >
                        <Bookmark className={cn('w-4 h-4', bookmarkCount > 0 && 'fill-current text-indigo-600 dark:text-indigo-300')} />
                        <span className="hidden sm:inline">Saved</span>
                        {bookmarkCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-extrabold tabular-nums bg-indigo-600 text-white">
                                {bookmarkCount}
                            </span>
                        )}
                    </button>
                    <Link
                        href="/post"
                        className={cn(
                            'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs md:text-sm font-black text-white shadow-md transition-all',
                            'bg-gradient-to-r hover:opacity-95 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                            accentGradient,
                        )}
                    >
                        <PlusCircle className="w-4 h-4" />
                        <span className="hidden sm:inline">Post a listing</span>
                        <span className="sm:hidden">Post</span>
                    </Link>
                </div>
            </div>
        </header>
    );
}

function SettleLogo() {
    return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M3 7l9-4 9 4-9 4-9-4z" />
            <path d="M3 12l9 4 9-4M3 17l9 4 9-4" />
        </svg>
    );
}
