"use client";
import Link from 'next/link';
import { History, X } from 'lucide-react';
import { MARKETPLACE_REGISTRY, formatPrice, timeAgo } from './marketplace-registry';
import { useRecentlyViewed } from '../_hooks/useRecentlyViewed';
import { cn } from '../../../components/ui/cn';
import { ListingCover } from '../../../components/ListingCover';

export function RecentlyViewedStrip() {
    const { items, clear } = useRecentlyViewed();
    if (items.length === 0) return null;

    return (
        <section
            aria-label="Recently viewed"
            className="bg-white dark:bg-slate-900/80 border border-gray-200/60 dark:border-slate-800/60 rounded-2xl p-3 md:p-4"
        >
            <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300">
                        <History className="w-3.5 h-3.5" />
                    </span>
                    <h3 className="text-xs md:text-sm font-black text-gray-900 dark:text-slate-100 uppercase tracking-wider">
                        Recently viewed
                    </h3>
                </div>
                <button
                    type="button"
                    onClick={clear}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold text-gray-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                    <X className="w-3 h-3" />
                    Clear
                </button>
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
                {items.map((it) => {
                    const reg = MARKETPLACE_REGISTRY[it.category];
                    if (!reg) return null;
                    const href = reg.detailHref(it.slug || it.id);
                    return (
                        <Link
                            key={`${it.category}-${it.id}`}
                            href={href}
                            className={cn(
                                'group shrink-0 w-44 rounded-xl border bg-white dark:bg-slate-950/60 overflow-hidden',
                                'hover:shadow-md hover:-translate-y-0.5 transition-all',
                                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                                reg.accent.border,
                            )}
                        >
                            <div className="relative aspect-[16/10] overflow-hidden">
                                <ListingCover
                                    images={it.cover_image ? [it.cover_image] : []}
                                    title={it.title}
                                    category={it.category}
                                    compact
                                    sizes="176px"
                                />
                            </div>
                            <div className="p-2">
                                <h4 className="text-xs font-bold text-gray-900 dark:text-slate-100 line-clamp-1 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                                    {it.title}
                                </h4>
                                <p className="text-[10px] text-gray-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                                    {it.price != null ? formatPrice(Number(it.price)) : ''} · {timeAgo(it.viewedAt)}
                                </p>
                            </div>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
