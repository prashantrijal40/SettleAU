"use client";
import useSWR from 'swr';
import { useEffect, useState } from 'react';
import { TrendingUp, FileText, Check, ShieldAlert, Flame } from 'lucide-react';
import type { FeedHashtag } from '../../../types';
import { Skeleton } from '../../../components/ui/Skeleton';

interface Props {
    selectedTag: string | null;
    onSelectTag: (slug: string | null) => void;
}

const CHECKLIST_KEY = 'settle_checklist';
const CHECKLIST = [
    { text: 'Apply for Tax File Number (TFN)', link: 'https://www.ato.gov.au/individuals-and-families/tax-file-number' },
    { text: 'Set up Medicare & Health Cover', link: 'https://www.servicesaustralia.gov.au/medicare' },
    { text: 'Compare Local Bank Accounts', link: 'https://www.finder.com.au/bank-accounts' },
    { text: 'Get a Transport Card (Opal/Myki)', link: 'https://www.transportnsw.info' },
    { text: 'Find Temporary Accommodation', link: '/marketplace?category=rooms' },
];

export function FeedSidebarRight({ selectedTag, onSelectTag }: Props) {
    const { data: trending, isLoading } = useSWR<FeedHashtag[]>('/api/feed/hashtags/trending/?days=7&limit=10', {
        revalidateOnFocus: false,
        dedupingInterval: 60000,
    });

    return (
        <aside className="space-y-6">
            {/* Trending hashtags */}
            <div className="bg-white dark:bg-slate-900/80 border border-gray-100 dark:border-slate-800/85 rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <h3 className="text-[11px] font-black text-gray-900 dark:text-slate-100 uppercase tracking-wider">
                        Trending Topics
                    </h3>
                </div>
                {isLoading ? (
                    <div className="flex flex-wrap gap-2">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <Skeleton key={i} className="h-7 w-20" rounded="full" />
                        ))}
                    </div>
                ) : !trending || trending.length === 0 ? (
                    <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">
                        No trending tags yet. Use <span className="font-bold text-indigo-600 dark:text-indigo-400">#hashtags</span> in your posts to surface topics here.
                    </p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {trending.map(tag => {
                            const isSelected = selectedTag?.toLowerCase() === tag.slug;
                            return (
                                <button
                                    key={tag.slug}
                                    type="button"
                                    onClick={() => onSelectTag(isSelected ? null : tag.slug)}
                                    aria-pressed={isSelected}
                                    title={`${tag.count ?? 0} posts in last 7 days`}
                                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                                        isSelected
                                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                                            : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-100 dark:border-slate-800'
                                    }`}
                                >
                                    <span>#{tag.name}</span>
                                    {tag.count ? (
                                        <span className={`text-[10px] tabular-nums ${isSelected ? 'opacity-80' : 'text-gray-400 dark:text-slate-500'}`}>
                                            <Flame className="w-2.5 h-2.5 inline -mt-0.5 mr-0.5" />{tag.count}
                                        </span>
                                    ) : null}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            <SettlingChecklist />

            <div className="bg-gradient-to-br from-indigo-50/80 to-violet-50/40 dark:from-indigo-500/10 dark:to-violet-500/5 border border-indigo-200/60 dark:border-indigo-500/20 rounded-3xl p-5">
                <div className="flex items-center gap-2 mb-2">
                    <ShieldAlert className="w-4 h-4 text-indigo-600 dark:text-indigo-300" />
                    <h3 className="text-[11px] font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        Community Guidelines
                    </h3>
                </div>
                <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">
                    Be helpful and respectful. No spam, scams, or personal attacks. Use the report button on any post that needs a moderator.
                </p>
            </div>
        </aside>
    );
}

function SettlingChecklist() {
    const [checked, setChecked] = useState<Record<number, boolean>>({});

    // One-shot read of persisted checklist progress on mount.
    useEffect(() => {
        if (typeof window === 'undefined') return;
        try {
            const raw = localStorage.getItem(CHECKLIST_KEY);
            // eslint-disable-next-line react-hooks/set-state-in-effect
            if (raw) setChecked(JSON.parse(raw));
        } catch {
            // ignore
        }
    }, []);

    const toggle = (idx: number) => {
        const next = { ...checked, [idx]: !checked[idx] };
        setChecked(next);
        if (typeof window !== 'undefined') {
            localStorage.setItem(CHECKLIST_KEY, JSON.stringify(next));
        }
    };

    const done = Object.values(checked).filter(Boolean).length;
    const pct = Math.round((done / CHECKLIST.length) * 100);

    return (
        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-white/5 rounded-3xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
            <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-[11px] font-black uppercase tracking-wider text-gray-900 dark:text-slate-100">
                    Settling Checklist
                </h3>
            </div>
            <div className="mb-4">
                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-1.5">
                    <span>Progress</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">{pct}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                    />
                </div>
            </div>
            <ul className="space-y-3">
                {CHECKLIST.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs font-bold text-gray-600 dark:text-slate-300">
                        <button
                            type="button"
                            onClick={() => toggle(idx)}
                            aria-pressed={!!checked[idx]}
                            aria-label={`${checked[idx] ? 'Unmark' : 'Mark'} ${item.text} as done`}
                            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-full"
                        >
                            {checked[idx] ? (
                                <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm">
                                    <Check className="w-3 h-3 stroke-[3]" />
                                </div>
                            ) : (
                                <div className="w-5 h-5 rounded-full bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-[10px] font-extrabold hover:border-indigo-500 hover:text-indigo-500 transition-colors">
                                    {idx + 1}
                                </div>
                            )}
                        </button>
                        <a
                            href={item.link}
                            target={item.link.startsWith('http') ? '_blank' : '_self'}
                            rel="noopener noreferrer"
                            className={`leading-snug pt-0.5 transition-colors hover:text-indigo-600 dark:hover:text-indigo-400 focus-visible:outline-none focus-visible:underline ${
                                checked[idx] ? 'text-gray-400 dark:text-slate-500 line-through font-medium' : ''
                            }`}
                        >
                            {item.text}
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
}
