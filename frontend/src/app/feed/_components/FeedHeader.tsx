"use client";
import { useEffect, useState } from 'react';
import { Newspaper, Clock, Flame, HelpCircle, Search, X } from 'lucide-react';
import { Tabs } from '../../../components/ui/Tabs';
import type { FeedSort } from '../../../types';

interface Props {
    sort: FeedSort;
    onSortChange: (s: FeedSort) => void;
    query: string;
    onQueryChange: (q: string) => void;
    unansweredCount?: number;
}

export function FeedHeader({ sort, onSortChange, query, onQueryChange, unansweredCount }: Props) {
    const [draft, setDraft] = useState(query);

    // debounce search input — parent owns `query`, local `draft` is the input value
    useEffect(() => {
        const t = setTimeout(() => {
            if (draft !== query) onQueryChange(draft);
        }, 250);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [draft]);

    return (
        <div className="flex flex-col gap-3 mb-4">
            <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-md shrink-0">
                    <Newspaper className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                    <h1 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight leading-tight">
                        Community
                    </h1>
                    <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">
                        Ask, share, and connect with fellow newcomers settling in Australia.
                    </p>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <Tabs
                    value={sort}
                    onChange={onSortChange}
                    tabs={[
                        { value: 'latest', label: 'Latest', icon: <Clock className="w-3.5 h-3.5" /> },
                        { value: 'trending', label: 'Trending', icon: <Flame className="w-3.5 h-3.5" /> },
                        {
                            value: 'unanswered',
                            label: 'Unanswered',
                            icon: <HelpCircle className="w-3.5 h-3.5" />,
                            count: unansweredCount,
                        },
                    ]}
                    size="sm"
                />
                <div className="flex-1" />
                <div className="relative flex-1 sm:max-w-xs">
                    <Search className="w-4 h-4 text-gray-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden />
                    <input
                        type="search"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Search posts, tags…"
                        aria-label="Search the community feed"
                        className="w-full pl-9 pr-9 py-1.5 text-xs md:text-sm font-medium bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-gray-200/70 dark:border-slate-800/70 rounded-full text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                    />
                    {draft && (
                        <button
                            type="button"
                            onClick={() => { setDraft(''); onQueryChange(''); }}
                            aria-label="Clear search"
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
