"use client";
import { useState } from 'react';
import { PostHeader } from './PostHeader';
import { PostBody } from './PostBody';
import { PostActions } from './PostActions';
import { CommentSection } from './Comments';
import { cn } from '../../../components/ui/cn';
import type { FeedPost, FeedComment, FeedReaction, UserProfile } from '../../../types';

interface Props {
    post: FeedPost;
    me: UserProfile | null;
    isStaff: boolean;
    commentsOpen: boolean;
    comments: FeedComment[];
    pinned?: boolean;
    onReact: (reaction: FeedReaction) => void;
    onToggleComments: () => void;
    onSubmitComment: (content: string) => Promise<boolean>;
    onDeleteComment: (commentId: number) => void;
    onToggleBookmark: () => void;
    onShare: () => void;
    onEdit: () => void;
    onDelete: () => void;
    onHide: () => void;
    onReport: () => void;
    onTogglePin: () => void;
    onToggleAnswered: () => void;
    onOpenAdminNote: () => void;
    onTagClick?: (slug: string) => void;
}

export function PostCard({
    post, me, isStaff, commentsOpen, comments, pinned,
    onReact, onToggleComments, onSubmitComment, onDeleteComment,
    onToggleBookmark, onShare, onEdit, onDelete, onHide, onReport,
    onTogglePin, onToggleAnswered, onOpenAdminNote, onTagClick,
}: Props) {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <article
            role="article"
            aria-label={`Post by ${post.author_name}`}
            className={cn(
                'bg-white/75 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border overflow-visible transition-all duration-300 relative',
                'shadow-[0_8px_30px_rgb(0,0,0,0.03)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.30)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.05)] dark:hover:shadow-[0_12px_40px_rgb(0,0,0,0.45)]',
                pinned
                    ? 'border-amber-300/50 dark:border-amber-500/30 ring-1 ring-amber-300/30 dark:ring-amber-500/20'
                    : 'border-white/50 dark:border-white/5',
                menuOpen ? 'z-30' : 'z-0',
            )}
        >
            <PostHeader
                post={post}
                isMine={post.is_mine}
                isStaff={isStaff}
                onEdit={onEdit}
                onDelete={onDelete}
                onHide={onHide}
                onReport={onReport}
                onTogglePin={onTogglePin}
                onToggleAnswered={onToggleAnswered}
                onOpenAdminNote={onOpenAdminNote}
                open={menuOpen}
                setOpen={setMenuOpen}
            />

            <PostBody post={post} onTagClick={onTagClick} adminNote={isStaff ? post.admin_note : null} />

            <PostActions
                post={post}
                commentsOpen={commentsOpen}
                onReact={onReact}
                onToggleComments={onToggleComments}
                onToggleBookmark={onToggleBookmark}
                onShare={onShare}
                canBookmark={!!me}
            />

            {commentsOpen && (
                <CommentSection
                    comments={comments}
                    me={me}
                    onSubmit={onSubmitComment}
                    onDelete={onDeleteComment}
                />
            )}
        </article>
    );
}

