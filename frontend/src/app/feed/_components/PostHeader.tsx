"use client";
import { useEffect, useRef, useState } from 'react';
import {
    MoreHorizontal, Pencil, EyeOff, Flag, Trash2, Pin, PinOff, CheckCircle2, StickyNote,
} from 'lucide-react';
import { Avatar } from '../../../components/ui/Avatar';
import { Badge } from '../../../components/ui/Badge';
import { CATEGORY_META, timeAgo } from './feed-helpers';
import type { FeedPost } from '../../../types';

interface Props {
    post: FeedPost;
    isMine: boolean;
    isStaff: boolean;
    onEdit: () => void;
    onDelete: () => void;
    onHide: () => void;
    onReport: () => void;
    onTogglePin: () => void;
    onToggleAnswered: () => void;
    onOpenAdminNote: () => void;
    open: boolean;
    setOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
}

export function PostHeader({
    post, isMine, isStaff, onEdit, onDelete, onHide, onReport,
    onTogglePin, onToggleAnswered, onOpenAdminNote, open, setOpen,
}: Props) {
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onClick = (e: MouseEvent) => {
            if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const meta = CATEGORY_META[post.category] || CATEGORY_META.discussion;
    const CategoryIcon = meta.icon;
    const isAnswered = post.category === 'question' && post.answered_at;
    const showMenu = isMine || isStaff || true; // anyone authenticated can report

    return (
        <div className="flex items-start justify-between gap-3 px-4 md:px-5 pt-4 md:pt-5">
            <div className="flex items-center gap-3 min-w-0 flex-1">
                <Avatar name={post.author_name} size="lg" />
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-x-2 gap-y-1 flex-wrap">
                        <span className="font-bold text-sm md:text-[15px] text-gray-900 dark:text-slate-100 truncate">
                            {post.author_name}
                        </span>
                        {post.author_is_verified && (
                            <Badge tone="verified" className="!px-1.5 !py-0">
                                <CheckCircle2 className="w-3 h-3" /> Verified
                            </Badge>
                        )}
                        {post.is_anonymous && (
                            <Badge tone="neutral" className="!px-1.5 !py-0">Anonymous</Badge>
                        )}
                    </div>
                    <div className="flex items-center gap-x-2 mt-0.5 text-[11px] text-gray-500 dark:text-slate-500 font-medium">
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${meta.tint} ${meta.tone}`}>
                            <CategoryIcon className="w-3 h-3" />
                            {meta.label}
                        </span>
                        <span aria-hidden className="select-none text-gray-300 dark:text-slate-700">•</span>
                        <span className="tabular-nums">{timeAgo(post.created_at)}</span>
                        {isAnswered && (
                            <>
                                <span aria-hidden className="select-none text-gray-300 dark:text-slate-700">•</span>
                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                                    <CheckCircle2 className="w-3 h-3" /> Answered
                                </span>
                            </>
                        )}
                        {post.is_pinned && (
                            <>
                                <span aria-hidden className="select-none text-gray-300 dark:text-slate-700">•</span>
                                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                                    <Pin className="w-3 h-3" /> Pinned
                                </span>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {showMenu && (
                <div className="relative" ref={menuRef}>
                    <button
                        type="button"
                        onClick={() => setOpen(v => !v)}
                        aria-label="Post actions"
                        aria-haspopup="menu"
                        aria-expanded={open}
                        className="p-2 rounded-lg text-gray-400 dark:text-slate-500 hover:bg-gray-100 dark:hover:bg-slate-800/60 hover:text-gray-700 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <MoreHorizontal className="w-4 h-4" />
                    </button>
                    {open && (
                        <div
                            role="menu"
                            className="absolute right-0 mt-2 w-56 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-gray-200/80 dark:border-slate-700/80 rounded-2xl shadow-xl p-1.5 z-30 flex flex-col gap-0.5"
                        >
                            {isMine && (
                                <MenuItem icon={<Pencil className="w-3.5 h-3.5 text-indigo-500" />} onClick={() => { setOpen(false); onEdit(); }}>
                                    Edit post
                                </MenuItem>
                            )}
                            {isStaff && (
                                <>
                                    <MenuItem icon={post.is_pinned
                                        ? <PinOff className="w-3.5 h-3.5 text-amber-500" />
                                        : <Pin className="w-3.5 h-3.5 text-amber-500" />
                                    } onClick={() => { setOpen(false); onTogglePin(); }}>
                                        {post.is_pinned ? 'Unpin post' : 'Pin to top'}
                                    </MenuItem>
                                    {post.category === 'question' && (
                                        <MenuItem icon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />} onClick={() => { setOpen(false); onToggleAnswered(); }}>
                                            {isAnswered ? 'Mark unanswered' : 'Mark as answered'}
                                        </MenuItem>
                                    )}
                                    <MenuItem icon={<StickyNote className="w-3.5 h-3.5 text-slate-500" />} onClick={() => { setOpen(false); onOpenAdminNote(); }}>
                                        Admin note
                                    </MenuItem>
                                    <MenuItem icon={<EyeOff className="w-3.5 h-3.5 text-amber-500" />} tone="warning" onClick={() => { setOpen(false); onHide(); }}>
                                        Hide post
                                    </MenuItem>
                                </>
                            )}
                            {!isMine && (
                                <MenuItem icon={<Flag className="w-3.5 h-3.5 text-gray-400" />} onClick={() => { setOpen(false); onReport(); }}>
                                    Report post
                                </MenuItem>
                            )}
                            {(isMine || isStaff) && (
                                <>
                                    <div className="h-px bg-gray-100 dark:bg-slate-800/60 my-1" />
                                    <MenuItem icon={<Trash2 className="w-3.5 h-3.5" />} tone="danger" onClick={() => { setOpen(false); onDelete(); }}>
                                        Delete post
                                    </MenuItem>
                                </>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function MenuItem({ icon, children, onClick, tone = 'neutral' }: {
    icon: React.ReactNode; children: React.ReactNode; onClick: () => void;
    tone?: 'neutral' | 'danger' | 'warning';
}) {
    const toneClass = tone === 'danger'
        ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10'
        : tone === 'warning'
        ? 'text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10'
        : 'text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800/60';
    return (
        <button
            role="menuitem"
            type="button"
            onClick={onClick}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-xl transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${toneClass}`}
        >
            {icon}
            <span>{children}</span>
        </button>
    );
}
