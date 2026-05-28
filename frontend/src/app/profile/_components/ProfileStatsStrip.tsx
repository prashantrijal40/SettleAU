"use client";
import { Layers, Inbox, MessageSquare, Bookmark, type LucideIcon } from 'lucide-react';
import { cn } from '../../../components/ui/cn';

export interface ProfileStat {
    id: 'listings' | 'received' | 'inquiries' | 'saved';
    label: string;
    value: number;
    /** When > 0, shown as a small urgency dot/badge on the tile. */
    urgent?: number;
    onClick: () => void;
}

const TILE_META: Record<ProfileStat['id'], { Icon: LucideIcon; accent: string; ring: string; iconBg: string }> = {
    listings:  { Icon: Layers,        accent: 'text-indigo-700 dark:text-indigo-300', ring: 'hover:ring-indigo-500/40', iconBg: 'bg-indigo-100 dark:bg-indigo-500/15' },
    received:  { Icon: Inbox,         accent: 'text-emerald-700 dark:text-emerald-300', ring: 'hover:ring-emerald-500/40', iconBg: 'bg-emerald-100 dark:bg-emerald-500/15' },
    inquiries: { Icon: MessageSquare, accent: 'text-amber-700 dark:text-amber-300', ring: 'hover:ring-amber-500/40', iconBg: 'bg-amber-100 dark:bg-amber-500/15' },
    saved:     { Icon: Bookmark,      accent: 'text-rose-700 dark:text-rose-300', ring: 'hover:ring-rose-500/40', iconBg: 'bg-rose-100 dark:bg-rose-500/15' },
};

interface Props {
    stats: ProfileStat[];
}

export function ProfileStatsStrip({ stats }: Props) {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {stats.map((s) => {
                const meta = TILE_META[s.id];
                const Icon = meta.Icon;
                return (
                    <button
                        key={s.id}
                        type="button"
                        onClick={s.onClick}
                        className={cn(
                            'group relative flex items-center gap-3 p-3 md:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 shadow-sm',
                            'transition-all hover:shadow-md hover:-translate-y-0.5 ring-1 ring-transparent',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                            meta.ring,
                        )}
                    >
                        <span className={cn('shrink-0 inline-flex items-center justify-center w-10 h-10 md:w-11 md:h-11 rounded-xl', meta.iconBg, meta.accent)}>
                            <Icon className="w-5 h-5" />
                        </span>
                        <div className="min-w-0 text-left flex-1">
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 tabular-nums leading-none">
                                    {s.value.toLocaleString()}
                                </span>
                                {!!s.urgent && s.urgent > 0 && (
                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider bg-amber-500 text-white">
                                        {s.urgent} new
                                    </span>
                                )}
                            </div>
                            <p className="text-[10px] md:text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mt-0.5 truncate">
                                {s.label}
                            </p>
                        </div>
                    </button>
                );
            })}
        </div>
    );
}
