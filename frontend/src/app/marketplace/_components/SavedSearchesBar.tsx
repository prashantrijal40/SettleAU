"use client";
import { Bookmark, BookmarkPlus, X } from 'lucide-react';
import { cn } from '../../../components/ui/cn';
import type { SavedSearch, SavedSearchInput } from '../_hooks/useSavedSearches';

interface Props {
    items: SavedSearch[];
    canSave: boolean;
    onSaveCurrent: () => void;
    onApply: (s: SavedSearch) => void;
    onRemove: (id: string) => void;
    currentSummary: SavedSearchInput;
}

export function SavedSearchesBar({ items, canSave, onSaveCurrent, onApply, onRemove, currentSummary }: Props) {
    if (items.length === 0 && !canSave) return null;

    const hasAny = items.length > 0;

    return (
        <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mr-1">
                Searches
            </span>
            {items.map((s) => {
                const isCurrent = isSameAsCurrent(s, currentSummary);
                return (
                    <span
                        key={s.id}
                        className={cn(
                            'inline-flex items-center gap-1 pl-2 pr-1 py-1 rounded-full text-[11px] font-bold border transition-all',
                            isCurrent
                                ? 'bg-indigo-600 text-white border-transparent'
                                : 'bg-white/70 dark:bg-slate-900/60 text-gray-700 dark:text-slate-300 border-gray-200/60 dark:border-slate-800/60 hover:bg-white dark:hover:bg-slate-800/80',
                        )}
                    >
                        <button
                            type="button"
                            onClick={() => onApply(s)}
                            className="inline-flex items-center gap-1 max-w-[180px] focus:outline-none"
                            title={s.name}
                        >
                            <Bookmark className={cn('w-3 h-3 shrink-0', isCurrent && 'fill-current')} />
                            <span className="truncate">{s.name}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onRemove(s.id)}
                            aria-label={`Remove ${s.name}`}
                            className={cn(
                                'p-0.5 rounded-full transition-colors',
                                isCurrent ? 'hover:bg-white/20' : 'text-gray-400 hover:text-rose-600 dark:hover:text-rose-400',
                            )}
                        >
                            <X className="w-3 h-3" />
                        </button>
                    </span>
                );
            })}
            {canSave && (
                <button
                    type="button"
                    onClick={onSaveCurrent}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-500/30 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                    <BookmarkPlus className="w-3 h-3" />
                    {hasAny ? 'Save current' : 'Save this search'}
                </button>
            )}
        </div>
    );
}

function isSameAsCurrent(s: SavedSearch, c: SavedSearchInput): boolean {
    return (
        s.category === c.category &&
        s.query === c.query &&
        s.location === c.location &&
        s.subcategory === c.subcategory &&
        s.priceMin === c.priceMin &&
        s.priceMax === c.priceMax &&
        s.sort === c.sort &&
        s.quickFilters.length === c.quickFilters.length &&
        s.quickFilters.every((k) => c.quickFilters.includes(k))
    );
}
