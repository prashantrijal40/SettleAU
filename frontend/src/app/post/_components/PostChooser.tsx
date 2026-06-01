"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    ChevronLeft, ChevronRight, Pencil, Trash2, FilePlus2,
} from 'lucide-react';
import { useConfirm } from '../../../context/ConfirmContext';
import {
    MARKETPLACE_REGISTRY, MARKETPLACE_CATEGORY_ORDER,
} from '../../marketplace/_components/marketplace-registry';
import { readDrafts, writeDrafts, type UnifiedDraft } from './UnifiedPostForm';
import { cn } from '../../../components/ui/cn';
import { safeBack } from '../../../components/BackNavigation';
import type { MarketplaceCategory } from '../../../types';

interface Props {
    onPick: (category: MarketplaceCategory) => void;
}

const CATEGORY_BLURBS: Record<MarketplaceCategory, string> = {
    jobs: 'Hire workers, contractors or casual staff in your area.',
    rooms: 'List a room, studio or shared space available for rent.',
    items: 'Sell or give away furniture, electronics, household goods.',
    vehicles: 'Sell a car, bike, scooter — community newcomers welcome.',
    services: 'Offer tutoring, photography, beauty, repairs — anything you do well.',
    events: 'Host a meetup, language exchange, sports day or community gathering.',
};

export function PostChooser({ onPick }: Props) {
    const router = useRouter();
    const { showConfirm } = useConfirm();
    const [drafts, setDrafts] = useState<UnifiedDraft[]>([]);

    useEffect(() => {
        const sorted = readDrafts().sort((a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDrafts(sorted);
    }, []);

    const handleDeleteDraft = async (id: string) => {
        const ok = await showConfirm({
            title: 'Delete this draft?',
            message: 'You won’t be able to recover its contents.',
            confirmText: 'Delete',
            type: 'danger',
        });
        if (!ok) return;
        const next = drafts.filter(d => d.id !== id);
        setDrafts(next);
        writeDrafts(next);
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-slate-950 dark:to-slate-900 py-6 md:py-12 px-4 text-gray-900 dark:text-slate-100">
            <div className="max-w-5xl mx-auto">
                {/* Top bar */}
                <div className="flex items-center justify-between mb-6">
                    <button
                        type="button"
                        onClick={() => safeBack(router, '/')}
                        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                    >
                        <ChevronLeft className="w-4 h-4" /> Back
                    </button>
                    <Link
                        href="/"
                        className="text-xs font-bold text-gray-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-300"
                    >
                        Cancel
                    </Link>
                </div>

                {/* Hero */}
                <div className="text-center mb-8 md:mb-12">
                    <h1 className="text-2xl md:text-4xl font-black text-indigo-900 dark:text-indigo-300 mb-3 md:mb-4 tracking-tight">
                        What would you like to post?
                    </h1>
                    <p className="text-gray-500 dark:text-slate-400 text-sm md:text-lg max-w-2xl mx-auto">
                        Pick a category to start a new listing — or resume a draft below.
                    </p>
                </div>

                {/* Category grid: 6 cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5 mb-10 md:mb-14">
                    {MARKETPLACE_CATEGORY_ORDER.map((cat) => {
                        const reg = MARKETPLACE_REGISTRY[cat];
                        const Icon = reg.icon;
                        return (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => onPick(cat)}
                                className={cn(
                                    'group relative overflow-hidden bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800',
                                    'p-5 md:p-7 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 text-left',
                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                                )}
                            >
                                <div className={cn(
                                    'absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl pointer-events-none group-hover:scale-110 transition-transform duration-500',
                                    reg.accent.tint,
                                )} />
                                <div className="relative">
                                    <div className={cn(
                                        'w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center mb-4 md:mb-5 shadow-md text-white bg-gradient-to-br',
                                        reg.accent.gradient,
                                    )}>
                                        <Icon className="w-6 h-6 md:w-7 md:h-7" />
                                    </div>
                                    <h2 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mb-1.5">
                                        Post a {reg.label.toLowerCase()}
                                    </h2>
                                    <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium mb-4 leading-relaxed">
                                        {CATEGORY_BLURBS[cat]}
                                    </p>
                                    <span className={cn(
                                        'inline-flex items-center gap-1 text-xs md:text-sm font-black',
                                        reg.accent.text,
                                    )}>
                                        Get started <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* Drafts */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-5 md:p-7 shadow-sm">
                    <div className="flex items-center gap-3 mb-4 md:mb-5">
                        <span className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300 flex items-center justify-center">
                            <FilePlus2 className="w-5 h-5" />
                        </span>
                        <div>
                            <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100">Drafts</h3>
                            <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">
                                Continue a listing you started earlier.
                            </p>
                        </div>
                    </div>

                    {drafts.length === 0 ? (
                        <div className="py-8 md:py-10 text-center text-gray-400 dark:text-slate-500 text-sm font-medium">
                            No drafts yet. Anything you start will be auto-saved here if you back out.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-2.5">
                            {drafts.map((d) => {
                                const reg = MARKETPLACE_REGISTRY[d.category];
                                if (!reg) return null;
                                const Icon = reg.icon;
                                return (
                                    <div
                                        key={d.id}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 md:p-4 rounded-2xl border border-gray-100 dark:border-slate-800 hover:shadow-md transition-all bg-gray-50/70 dark:bg-slate-950/40"
                                    >
                                        <div className="flex items-center gap-3 md:gap-4 min-w-0 flex-1">
                                            <span className={cn(
                                                'w-10 h-10 md:w-11 md:h-11 rounded-xl flex items-center justify-center shrink-0 text-white shadow-md bg-gradient-to-br',
                                                reg.accent.gradient,
                                            )}>
                                                <Icon className="w-5 h-5" />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2 mb-0.5 min-w-0 flex-wrap">
                                                    <span className={cn(
                                                        'text-[9px] md:text-[10px] uppercase tracking-widest font-black px-1.5 py-0.5 rounded-md shrink-0',
                                                        reg.accent.tint, reg.accent.text,
                                                    )}>
                                                        {reg.label}
                                                    </span>
                                                    <h4 className="text-sm md:text-base font-black text-gray-900 dark:text-slate-100 truncate">
                                                        {d.title || <span className="italic text-gray-400 dark:text-slate-500 font-bold">Untitled draft</span>}
                                                    </h4>
                                                </div>
                                                <p className="text-[11px] md:text-xs text-gray-500 dark:text-slate-400 font-medium">
                                                    Last edited {new Date(d.updatedAt).toLocaleString()}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-end gap-2 shrink-0 sm:w-auto w-full border-t border-gray-100 dark:border-slate-800/60 pt-3 sm:pt-0 sm:border-t-0">
                                            <Link
                                                href={`/post?type=${d.category}&draft=${d.id}`}
                                                className={cn(
                                                    'inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-white shadow-sm transition-all hover:opacity-90 active:scale-95 bg-gradient-to-r',
                                                    reg.accent.gradient,
                                                )}
                                            >
                                                <Pencil className="w-3.5 h-3.5" /> Resume
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteDraft(d.id)}
                                                title="Delete draft"
                                                aria-label="Delete draft"
                                                className="inline-flex items-center justify-center p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
