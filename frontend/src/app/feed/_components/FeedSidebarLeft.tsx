"use client";
import Link from 'next/link';
import {
    Compass, User, Bookmark, Store, HelpCircle, ChevronRight, ShieldCheck,
} from 'lucide-react';
import { Avatar } from '../../../components/ui/Avatar';
import { Badge } from '../../../components/ui/Badge';
import { CATEGORY_META, CATEGORY_ORDER } from './feed-helpers';
import type { FeedCategory, UserProfile, FeedCategoryCounts, FeedView } from '../../../types';
import { cn } from '../../../components/ui/cn';

interface Props {
    me: UserProfile | null;
    view: FeedView;
    category: FeedCategory | null;
    counts: FeedCategoryCounts | null;
    onSelectView: (view: FeedView, category: FeedCategory | null) => void;
}

export function FeedSidebarLeft({ me, view, category, counts, onSelectView }: Props) {
    const isAllActive = view === '' && !category;
    return (
        <aside className="space-y-6">
            {/* Identity card */}
            <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-white/5 rounded-3xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
                {me ? (
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <Avatar name={me.display_name || me.first_name} size="xl" />
                            <div className="min-w-0">
                                <h3 className="text-sm font-black text-gray-900 dark:text-slate-100 truncate">
                                    {me.display_name || `${me.first_name || ''} ${me.last_name || ''}`.trim() || 'You'}
                                </h3>
                                <p className="text-xs text-gray-500 dark:text-slate-400 truncate">{me.email}</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {me.is_staff && (
                                    <Badge tone="admin" icon={<ShieldCheck className="w-3 h-3" />}>Admin</Badge>
                                )}
                                {me.is_verified && (
                                    <Badge tone="verified">Verified</Badge>
                                )}
                                {!me.is_staff && !me.is_verified && (
                                    <Badge tone="newcomer">Member</Badge>
                                )}
                                {me.location && (
                                    <Badge tone="location">{me.location}</Badge>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-2">
                        <p className="text-sm text-gray-500 dark:text-slate-400 font-bold mb-3">
                            Sign in to participate in the community feed.
                        </p>
                        <Link
                            href="/login?redirect=/feed"
                            className="inline-flex items-center justify-center w-full px-4 py-2 rounded-full text-xs font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 transition-colors"
                        >
                            Log in
                        </Link>
                    </div>
                )}
            </div>

            {/* Filters */}
            <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-white/5 rounded-3xl p-3 shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
                <nav className="space-y-1" aria-label="Feed filters">
                    <NavRow
                        active={isAllActive}
                        onClick={() => onSelectView('', null)}
                        icon={<Compass className="w-4 h-4" />}
                        label="All posts"
                        count={counts?._total}
                    />
                    {me && (
                        <>
                            <NavRow
                                active={view === 'mine'}
                                onClick={() => onSelectView('mine', null)}
                                icon={<User className="w-4 h-4" />}
                                label="My posts"
                                count={counts?._mine}
                            />
                            <NavRow
                                active={view === 'saved'}
                                onClick={() => onSelectView('saved', null)}
                                icon={<Bookmark className="w-4 h-4" />}
                                label="Saved"
                                count={counts?._saved}
                            />
                        </>
                    )}
                    <div className="my-2 border-t border-gray-100 dark:border-slate-800/60" />
                    <p className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-gray-400 dark:text-slate-500">
                        Categories
                    </p>
                    {CATEGORY_ORDER.map(c => {
                        const meta = CATEGORY_META[c];
                        const Icon = meta.icon;
                        const active = view === '' && category === c;
                        return (
                            <NavRow
                                key={c}
                                active={active}
                                onClick={() => onSelectView('', c)}
                                icon={<Icon className="w-4 h-4" />}
                                label={meta.label}
                                count={counts ? counts[c] : undefined}
                            />
                        );
                    })}
                    <div className="my-2 border-t border-gray-100 dark:border-slate-800/60" />
                    <Link
                        href="/marketplace"
                        className="flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs md:text-sm font-bold text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <div className="flex items-center gap-2.5"><Store className="w-4 h-4" /><span>Marketplace</span></div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </Link>
                    <Link
                        href="/contact"
                        className="flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs md:text-sm font-bold text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <div className="flex items-center gap-2.5"><HelpCircle className="w-4 h-4" /><span>Support</span></div>
                        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </Link>
                </nav>
            </div>
        </aside>
    );
}

function NavRow({ active, onClick, icon, label, count }: {
    active: boolean; onClick: () => void; icon: React.ReactNode; label: string; count?: number;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                'w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs md:text-sm font-bold transition-all duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                active
                    ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100',
            )}
        >
            <div className="flex items-center gap-2.5">{icon}<span>{label}</span></div>
            {typeof count === 'number' && count > 0 && (
                <span className={cn(
                    'inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-extrabold tabular-nums',
                    active
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400',
                )}>
                    {count > 999 ? '999+' : count}
                </span>
            )}
        </button>
    );
}
