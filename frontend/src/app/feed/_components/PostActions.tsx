"use client";
import { MessageCircle, Bookmark, Share2 } from 'lucide-react';
import { ReactionPicker } from './ReactionPicker';
import type { FeedPost, FeedReaction } from '../../../types';

interface Props {
    post: FeedPost;
    commentsOpen: boolean;
    onReact: (reaction: FeedReaction) => void;
    onToggleComments: () => void;
    onToggleBookmark: () => void;
    onShare: () => void;
    canBookmark: boolean;
}

export function PostActions({
    post, commentsOpen, onReact, onToggleComments, onToggleBookmark, onShare, canBookmark,
}: Props) {
    const flatBtn = (active: boolean) =>
        `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs md:text-sm font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            active
                ? 'text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15'
                : 'text-gray-600 dark:text-slate-300 bg-gray-50 hover:bg-gray-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/80'
        }`;
    const bookmarkActive = post.bookmarked_by_me;
    return (
        <div className="flex items-center gap-2 px-4 md:px-5 py-3 border-t border-gray-100 dark:border-slate-800/80 mt-1">
            <ReactionPicker post={post} onReact={onReact} />
            <button
                type="button"
                onClick={onToggleComments}
                aria-expanded={commentsOpen}
                aria-label={commentsOpen ? 'Hide comments' : 'Show comments'}
                className={flatBtn(commentsOpen)}
            >
                <MessageCircle className="w-4 h-4" />
                <span className="tabular-nums">{post.comments_count}</span>
            </button>

            <div className="ml-auto flex items-center gap-1">
                {canBookmark && (
                    <button
                        type="button"
                        onClick={onToggleBookmark}
                        aria-label={bookmarkActive ? 'Remove from saved' : 'Save post'}
                        aria-pressed={bookmarkActive}
                        className={`p-2 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                            bookmarkActive
                                ? 'text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15'
                                : 'text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800/60'
                        }`}
                        title={bookmarkActive ? 'Remove from saved' : 'Save for later'}
                    >
                        <Bookmark className={`w-4 h-4 ${bookmarkActive ? 'fill-current' : ''}`} />
                    </button>
                )}
                <button
                    type="button"
                    onClick={onShare}
                    aria-label="Share post"
                    title="Copy link"
                    className="p-2 rounded-full text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                    <Share2 className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}
