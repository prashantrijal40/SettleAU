"use client";
import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../../components/ui/cn';

interface Props {
    title: string;
    /** Subtitle / result summary shown under the title. */
    subtitle?: React.ReactNode;
    searchValue: string;
    onSearch: (v: string) => void;
    searchPlaceholder?: string;
    /** Filter controls rendered in the top-right corner (status/type chips, etc.). */
    filter?: React.ReactNode;
    /** Optional actions next to the title (e.g. a primary button). */
    actions?: React.ReactNode;
}

export function SectionToolbar({
    title, subtitle, searchValue, onSearch,
    searchPlaceholder = 'Search…', filter, actions,
}: Props) {
    // Debounce the search so typing doesn't thrash the filtered list.
    const [draft, setDraft] = useState(searchValue);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { setDraft(searchValue); }, [searchValue]);
    useEffect(() => {
        const t = setTimeout(() => { if (draft !== searchValue) onSearch(draft); }, 220);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [draft]);

    return (
        <div className="mb-4 md:mb-5">
            <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                    <h1 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight truncate">
                        {title}
                    </h1>
                    {subtitle && (
                        <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium mt-0.5">
                            {subtitle}
                        </p>
                    )}
                </div>
                {actions && <div className="shrink-0">{actions}</div>}
            </div>

            {/* Toolbar: search left, filter top-right */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <label className={cn(
                    'flex-1 inline-flex items-center gap-2 px-3 py-2.5 rounded-xl',
                    'bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800',
                    'focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all',
                )}>
                    <Search className="w-4 h-4 text-gray-400 dark:text-slate-500 shrink-0" />
                    <input
                        type="search"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={searchPlaceholder}
                        aria-label={searchPlaceholder}
                        className="w-full bg-transparent text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none"
                    />
                    {draft && (
                        <button
                            type="button"
                            onClick={() => { setDraft(''); onSearch(''); }}
                            aria-label="Clear search"
                            className="p-0.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </label>
                {filter && (
                    <div className="sm:ml-auto shrink-0 overflow-x-auto no-scrollbar -mx-1 px-1">
                        {filter}
                    </div>
                )}
            </div>
        </div>
    );
}

/** Shared pill-group used as the top-right filter control across sections. */
export function FilterChips<T extends string>({ value, onChange, options }: {
    value: T;
    onChange: (v: T) => void;
    options: { id: T; label: string; icon?: React.ComponentType<{ className?: string }>; count?: number; activeBg?: string }[];
}) {
    return (
        <div className="inline-flex items-stretch gap-1 bg-white dark:bg-slate-900 p-1 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
            {options.map(({ id, label, icon: Icon, count, activeBg }) => {
                const active = value === id;
                return (
                    <button
                        key={id}
                        type="button"
                        onClick={() => onChange(id)}
                        aria-pressed={active}
                        title={label}
                        className={cn(
                            'inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap',
                            active
                                ? `${activeBg || 'bg-indigo-600'} text-white shadow-sm`
                                : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100',
                        )}
                    >
                        {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                        <span className="hidden sm:inline">{label}</span>
                        {typeof count === 'number' && (
                            <span className={cn(
                                'text-[9px] px-1 rounded-md font-black tabular-nums',
                                active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400',
                            )}>
                                {count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
