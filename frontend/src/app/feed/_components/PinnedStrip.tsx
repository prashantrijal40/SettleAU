"use client";
import { Pin } from 'lucide-react';
import { Avatar } from '../../../components/ui/Avatar';
import { CATEGORY_META, timeAgo } from './feed-helpers';
import type { FeedPost } from '../../../types';

interface Props {
    posts: FeedPost[];
    onSelectPost: (postId: number) => void;
}

export function PinnedStrip({ posts, onSelectPost }: Props) {
    if (!posts || posts.length === 0) return null;
    return (
        <section
            aria-label="Pinned posts"
            className="rounded-2xl md:rounded-3xl bg-gradient-to-br from-amber-50/80 to-rose-50/40 dark:from-amber-500/10 dark:to-rose-500/5 border border-amber-200/60 dark:border-amber-500/20 p-3 md:p-4"
        >
            <div className="flex items-center gap-2 mb-3 px-1">
                <Pin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <h2 className="text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Pinned by moderators
                </h2>
            </div>
            <ul className="space-y-2">
                {posts.slice(0, 3).map(p => {
                    const meta = CATEGORY_META[p.category] || CATEGORY_META.discussion;
                    const Icon = meta.icon;
                    return (
                        <li key={p.id}>
                            <button
                                type="button"
                                onClick={() => onSelectPost(p.id)}
                                className="w-full text-left flex items-start gap-3 p-3 rounded-2xl bg-white/70 dark:bg-slate-900/60 hover:bg-white dark:hover:bg-slate-900/80 border border-white/60 dark:border-white/5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                            >
                                <Avatar name={p.author_name} size="sm" />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${meta.tint} ${meta.tone}`}>
                                            <Icon className="w-3 h-3" />
                                            {meta.label}
                                        </span>
                                        <span className="text-[11px] font-bold text-gray-700 dark:text-slate-200 truncate">
                                            {p.author_name}
                                        </span>
                                        <span className="text-[10px] text-gray-400 dark:text-slate-500 tabular-nums">· {timeAgo(p.created_at)}</span>
                                    </div>
                                    <p className="text-xs text-gray-700 dark:text-slate-300 line-clamp-2 leading-snug">
                                        {p.content || (p.images.length ? `[${p.images.length} image${p.images.length > 1 ? 's' : ''}]` : '')}
                                    </p>
                                </div>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
