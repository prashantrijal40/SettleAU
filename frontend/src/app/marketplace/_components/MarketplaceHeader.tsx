"use client";
import Link from 'next/link';
import { PlusCircle, Search, X, MapPin, Bookmark } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MARKETPLACE_REGISTRY } from './marketplace-registry';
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

    // Debounced inputs
    const [draftQuery, setDraftQuery] = useState(query);
    const [draftLocation, setDraftLocation] = useState(location);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDraftQuery(query);
    }, [query]);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDraftLocation(location);
    }, [location]);
    useEffect(() => {
        const t = setTimeout(() => {
            if (draftQuery !== query) onQueryChange(draftQuery);
        }, 280);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [draftQuery]);
    useEffect(() => {
        const t = setTimeout(() => {
            if (draftLocation !== location) onLocationChange(draftLocation);
        }, 280);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [draftLocation]);

    return (
        <header className="relative overflow-hidden rounded-2xl border border-gray-200/60 dark:border-slate-800/60 bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl">
            {/* Slim accent gradient bar on top */}
            <div className={cn('absolute top-0 left-0 right-0 h-1 bg-gradient-to-r', accentGradient)} />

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

                {/* Inline search + location */}
                <div className="flex-1 flex flex-col sm:flex-row gap-2">
                    <Field icon={<Search className="w-4 h-4" />} className="flex-1">
                        <input
                            type="search"
                            value={draftQuery}
                            onChange={(e) => setDraftQuery(e.target.value)}
                            placeholder={reg ? `Search ${reg.pluralLabel.toLowerCase()}…` : 'Search jobs, rooms, items, vehicles…'}
                            aria-label="Search marketplace"
                            className="w-full bg-transparent text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none"
                        />
                        {draftQuery && (
                            <Clear onClick={() => { setDraftQuery(''); onQueryChange(''); }} label="Clear search" />
                        )}
                    </Field>
                    <Field icon={<MapPin className="w-4 h-4" />} className="sm:w-44">
                        <input
                            type="text"
                            value={draftLocation}
                            onChange={(e) => setDraftLocation(e.target.value)}
                            placeholder="Location"
                            aria-label="Filter by location"
                            className="w-full bg-transparent text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none"
                        />
                        {draftLocation && (
                            <Clear onClick={() => { setDraftLocation(''); onLocationChange(''); }} label="Clear location" />
                        )}
                    </Field>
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

function Field({ icon, children, className }: { icon: React.ReactNode; children: React.ReactNode; className?: string }) {
    return (
        <label className={cn(
            'inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-50/80 dark:bg-slate-950/60 border border-gray-200 dark:border-slate-800 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all',
            className,
        )}>
            <span className="text-gray-400 dark:text-slate-500 shrink-0">{icon}</span>
            {children}
        </label>
    );
}

function Clear({ onClick, label }: { onClick: () => void; label: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className="p-0.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
            <X className="w-3.5 h-3.5" />
        </button>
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
