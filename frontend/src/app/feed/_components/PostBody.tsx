"use client";
import { Fragment } from 'react';
import { ImageCarousel } from './ImageCarousel';
import type { FeedPost } from '../../../types';

interface Props {
    post: FeedPost;
    onTagClick?: (slug: string) => void;
    adminNote?: string | null;
}

export function PostBody({ post, onTagClick, adminNote }: Props) {
    return (
        <div>
            {post.content && (
                <p className="px-4 md:px-5 pb-3 pt-1 text-sm md:text-[15px] text-gray-800 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                    {renderContent(post.content, onTagClick)}
                </p>
            )}
            {post.images && post.images.length > 0 && (
                <div className="px-4 md:px-5 pb-3">
                    <ImageCarousel images={post.images} />
                </div>
            )}
            {adminNote && (
                <div className="mx-4 md:mx-5 mb-3 rounded-xl px-3 py-2 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/60 dark:border-amber-500/20">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">
                        Internal note (admins only)
                    </p>
                    <p className="text-xs text-amber-800 dark:text-amber-200 whitespace-pre-wrap break-words leading-relaxed">
                        {adminNote}
                    </p>
                </div>
            )}
        </div>
    );
}

function renderContent(content: string, onTagClick?: (slug: string) => void) {
    if (!content) return null;
    // Match hashtag patterns
    const parts = content.split(/(#[A-Za-z][\w-]{1,30})/g);
    return parts.map((part, idx) => {
        if (part.startsWith('#')) {
            const tag = part.substring(1);
            const slug = tag.toLowerCase();
            return (
                <button
                    key={idx}
                    type="button"
                    onClick={() => onTagClick?.(slug)}
                    className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-sm bg-transparent border-none p-0 inline"
                >
                    {part}
                </button>
            );
        }
        return <Fragment key={idx}>{part}</Fragment>;
    });
}
