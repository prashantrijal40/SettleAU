"use client";
import { useState } from 'react';
import Link from 'next/link';
import { Send, Trash2, BadgeCheck } from 'lucide-react';
import { Avatar } from '../../../components/ui/Avatar';
import { timeAgo } from './feed-helpers';
import type { FeedComment } from '../../../types';
import type { UserProfile } from '../../../types';

interface Props {
    comments: FeedComment[];
    me: UserProfile | null;
    onSubmit: (content: string) => Promise<boolean>;
    onDelete: (commentId: number) => void;
}

export function CommentSection({ comments, me, onSubmit, onDelete }: Props) {
    const [input, setInput] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const content = input.trim();
        if (!content) return;
        setSubmitting(true);
        const ok = await onSubmit(content);
        if (ok) setInput('');
        setSubmitting(false);
    };

    return (
        <div className="border-t border-gray-100 dark:border-slate-800 bg-gray-50/60 dark:bg-slate-950/40 p-4 md:p-5 space-y-4 rounded-b-2xl md:rounded-b-3xl">
            {comments.length > 0 ? (
                <ul className="space-y-3 max-h-[320px] overflow-y-auto pr-1 no-scrollbar">
                    {comments.map(c => (
                        <li key={c.id} className="flex items-start gap-2.5 group/comment">
                            <Avatar name={c.author_name} size="sm" />
                            <div className="flex-1 min-w-0">
                                <div className="relative bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800/80 rounded-2xl px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            <span className="font-bold text-xs text-gray-900 dark:text-slate-100 truncate">
                                                {c.author_name}
                                            </span>
                                            {c.author_is_verified && (
                                                <BadgeCheck className="w-3 h-3 text-blue-500 dark:text-blue-400 shrink-0" />
                                            )}
                                            <span className="text-[10px] text-gray-400 dark:text-slate-500 font-medium tabular-nums">
                                                · {timeAgo(c.created_at)}
                                            </span>
                                        </div>
                                        {(c.is_mine || me?.is_staff) && (
                                            <button
                                                type="button"
                                                onClick={() => onDelete(c.id)}
                                                aria-label="Delete comment"
                                                title="Delete comment"
                                                className="text-gray-400 hover:text-rose-500 dark:hover:text-rose-400 opacity-0 group-hover/comment:opacity-100 transition-all shrink-0 p-0.5 rounded focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-xs md:text-sm text-gray-800 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                                        {c.content}
                                    </p>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-xs text-gray-400 dark:text-slate-500 text-center font-medium py-2">
                    No comments yet. Be the first to reply.
                </p>
            )}

            {me ? (
                <form onSubmit={handleSubmit} className="flex items-start gap-2.5 pt-2 border-t border-gray-100 dark:border-slate-800/50">
                    <Avatar name={me.display_name || me.first_name} size="sm" />
                    <div className="flex-1 flex items-center gap-2 min-w-0">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Write a comment…"
                            maxLength={1000}
                            aria-label="Comment text"
                            className="flex-1 min-w-0 px-4 py-2 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-full text-xs md:text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || submitting}
                            aria-label="Send comment"
                            className="p-2 rounded-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors shrink-0 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                        >
                            <Send className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </form>
            ) : (
                <p className="text-xs text-gray-500 dark:text-slate-400 italic pt-2 text-center">
                    <Link href="/login?redirect=/feed" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Log in</Link> to comment.
                </p>
            )}
        </div>
    );
}
