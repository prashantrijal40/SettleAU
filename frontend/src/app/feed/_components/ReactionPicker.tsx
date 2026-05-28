"use client";
import { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { REACTION_TYPES, REACTION_EMOJI } from './feed-helpers';
import type { FeedReaction, FeedPost } from '../../../types';

interface Props {
    post: FeedPost;
    onReact: (reaction: FeedReaction) => void;
}

const REACTION_COLOR: Record<FeedReaction, string> = {
    like: 'text-blue-600 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-500/10',
    love: 'text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-500/10',
    insightful: 'text-amber-600 dark:text-amber-400 bg-amber-50/70 dark:bg-amber-500/10',
    celebrate: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-500/10',
    support: 'text-violet-600 dark:text-violet-400 bg-violet-50/70 dark:bg-violet-500/10',
};

export function ReactionPicker({ post, onReact }: Props) {
    const [open, setOpen] = useState(false);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const wrapRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        const onClick = (e: MouseEvent) => {
            if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('mousedown', onClick);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('mousedown', onClick);
        };
    }, [open]);

    const cancelClose = () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
    const scheduleClose = () => {
        cancelClose();
        timeoutRef.current = setTimeout(() => setOpen(false), 250);
    };

    const myColor = post.my_reaction ? REACTION_COLOR[post.my_reaction] : '';
    const baseClass =
        'group/btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs md:text-sm font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';
    const inactive =
        'text-gray-600 dark:text-slate-300 bg-gray-50 hover:bg-gray-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/80';

    return (
        <div
            ref={wrapRef}
            className="relative"
            onMouseEnter={() => { cancelClose(); setOpen(true); }}
            onMouseLeave={scheduleClose}
        >
            <button
                type="button"
                onClick={() => onReact(post.my_reaction || 'like')}
                onFocus={() => setOpen(true)}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={post.liked_by_me ? `Remove ${post.my_reaction} reaction` : 'React to post'}
                className={`${baseClass} ${post.liked_by_me && post.my_reaction ? myColor : inactive}`}
            >
                {post.liked_by_me && post.my_reaction ? (
                    <span className="text-base leading-none">{REACTION_EMOJI[post.my_reaction]}</span>
                ) : (
                    <Heart className="w-4 h-4 text-gray-400 dark:text-slate-500 group-hover/btn:scale-110 transition-transform" />
                )}
                <span className="tabular-nums">{post.likes_count}</span>
            </button>

            {open && (
                <div
                    role="menu"
                    onMouseEnter={cancelClose}
                    onMouseLeave={scheduleClose}
                    className="absolute bottom-full left-0 mb-2.5 flex items-center gap-1 px-2 py-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-gray-200/80 dark:border-slate-700/80 rounded-full shadow-xl z-20 animate-in fade-in slide-in-from-bottom-2 duration-150"
                >
                    {REACTION_TYPES.map(r => (
                        <button
                            key={r.type}
                            type="button"
                            role="menuitem"
                            onClick={() => { onReact(r.type); setOpen(false); }}
                            title={r.label}
                            aria-label={`React: ${r.label}`}
                            className={`text-xl md:text-2xl leading-none transform transition-transform duration-150 hover:scale-130 active:scale-95 p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${post.my_reaction === r.type ? 'bg-indigo-50 dark:bg-indigo-500/15' : ''}`}
                        >
                            {r.emoji}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
