"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import useSWR from 'swr';
import { ArrowUp, Loader2, Sparkles, PenSquare } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useProfile } from '../../hooks/useProfile';
import { useFeed } from '../../hooks/useFeed';
import { FeedHeader } from './_components/FeedHeader';
import { FeedComposer } from './_components/FeedComposer';
import { FeedSidebarLeft } from './_components/FeedSidebarLeft';
import { FeedSidebarRight } from './_components/FeedSidebarRight';
import { PinnedStrip } from './_components/PinnedStrip';
import { PostCard } from './_components/PostCard';
import {
    FeedSkeletonList, FeedEmpty, FeedFilteredEmpty, FeedError,
} from './_components/FeedStates';
import { EditPostModal, ReportPostModal, AdminNoteModal } from './_components/Modals';
import { usePostMutations } from './_components/usePostMutations';
import { authHeaders } from './_components/feed-helpers';
import type {
    FeedPost, FeedComment, FeedSort, FeedView, FeedCategory, FeedReaction, FeedCategoryCounts,
} from '../../types';

const API = process.env.NEXT_PUBLIC_API_URL;

export default function FeedPage() {
    const { profile: me, profileLoading } = useProfile();
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);
    const { showToast } = useToast();
    const { showConfirm } = useConfirm();
    const mutations = usePostMutations();

    // Filter state
    const [sort, setSort] = useState<FeedSort>('latest');
    const [view, setView] = useState<FeedView>('');
    const [category, setCategory] = useState<FeedCategory | null>(null);
    const [tag, setTag] = useState<string | null>(null);
    const [search, setSearch] = useState('');

    // Feed data
    const { posts: serverPosts, total, feedLoading, feedError, mutateFeed } =
        useFeed({ sort, view, category, tag });

    // Local post state for optimistic updates. Server posts are synced via effect below.
    const [posts, setPosts] = useState<FeedPost[]>([]);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { setPosts(serverPosts); }, [serverPosts]);

    // Pinned posts (separate fetch, independent of the active filter so they always show)
    const { data: pinnedData } = useSWR<{ results: FeedPost[] } | FeedPost[]>(
        '/api/feed/?pinned=1&limit=3',
        { revalidateOnFocus: false, dedupingInterval: 30000 },
    );
    const pinnedPosts: FeedPost[] = Array.isArray(pinnedData)
        ? pinnedData
        : (pinnedData?.results ?? []);

    // Category counts
    const { data: counts } = useSWR<FeedCategoryCounts>(
        '/api/feed/categories/counts/',
        { revalidateOnFocus: false, dedupingInterval: 60000 },
    );

    // Infinite scroll
    const [loadingMore, setLoadingMore] = useState(false);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const loadMore = useCallback(async () => {
        if (loadingMore || feedLoading || posts.length >= total) return;
        setLoadingMore(true);
        try {
            const qs = new URLSearchParams({
                offset: String(posts.length),
                limit: '20',
            });
            if (sort !== 'latest') qs.set('sort', sort);
            if (view) qs.set('view', view);
            if (category) qs.set('category', category);
            if (tag) qs.set('tag', tag);
            const res = await axios.get(`${API}/api/feed/?${qs.toString()}`, { headers: authHeaders() });
            setPosts(prev => {
                const seen = new Set(prev.map(p => p.id));
                const next = (res.data.results || []).filter((p: FeedPost) => !seen.has(p.id));
                return [...prev, ...next];
            });
        } catch {
            // swallow; sentinel re-tries on next intersection
        } finally {
            setLoadingMore(false);
        }
    }, [loadingMore, feedLoading, posts.length, total, sort, view, category, tag]);

    useEffect(() => {
        const node = sentinelRef.current;
        if (!node) return;
        const obs = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && posts.length < total && !loadingMore && !feedLoading) {
                loadMore();
            }
        }, { threshold: 0.1, rootMargin: '160px' });
        obs.observe(node);
        return () => obs.unobserve(node);
    }, [loadMore, posts.length, total, loadingMore, feedLoading]);

    // WebSocket live new-posts pill
    const [newPostsCount, setNewPostsCount] = useState(0);
    const socketRef = useRef<WebSocket | null>(null);
    useEffect(() => {
        if (typeof window === 'undefined') return;
        let wsBase = process.env.NEXT_PUBLIC_WS_URL;
        if (!wsBase) {
            const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            wsBase = `${proto}//${window.location.host}`;
        } else if (wsBase.startsWith('http')) {
            wsBase = wsBase.replace(/^http/, 'ws');
        }
        const url = `${wsBase}/ws/feed/`;
        let socket: WebSocket | null = null;
        let reconnect: ReturnType<typeof setTimeout> | null = null;
        const connect = () => {
            socket = new WebSocket(url);
            socketRef.current = socket;
            socket.onmessage = (evt) => {
                try {
                    const data = JSON.parse(evt.data);
                    if (data?.type === 'feed_post_created') {
                        const mine = me && (
                            data.author_id === me.id ||
                            data.author_name === me.display_name ||
                            data.author_name === `${me.first_name} ${me.last_name}`
                        );
                        if (!mine) setNewPostsCount(n => n + 1);
                    }
                } catch {
                    // ignore
                }
            };
            socket.onclose = () => {
                if (socketRef.current === socket) {
                    reconnect = setTimeout(connect, 5000);
                }
            };
        };
        connect();
        return () => {
            if (socketRef.current) {
                const s = socketRef.current;
                socketRef.current = null;
                s.onclose = null;
                s.close();
            }
            if (reconnect) clearTimeout(reconnect);
        };
    }, [me]);

    const refreshFeed = () => { setNewPostsCount(0); mutateFeed(); };

    // Comments cache
    const [openComments, setOpenComments] = useState<Set<number>>(new Set());
    const [commentsByPost, setCommentsByPost] = useState<Record<number, FeedComment[]>>({});

    const toggleComments = async (postId: number) => {
        const next = new Set(openComments);
        if (next.has(postId)) {
            next.delete(postId);
        } else {
            next.add(postId);
            if (!commentsByPost[postId]) {
                const c = await mutations.loadComments(postId);
                setCommentsByPost(prev => ({ ...prev, [postId]: c }));
            }
        }
        setOpenComments(next);
    };

    // Modals
    const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
    const [reportingPost, setReportingPost] = useState<FeedPost | null>(null);
    const [adminNotePost, setAdminNotePost] = useState<FeedPost | null>(null);

    // Mutations wired to optimistic local state
    const onReact = async (post: FeedPost, reaction: FeedReaction) => {
        if (!me) { showToast('Please log in to react to posts.', 'warning'); return; }
        const toggleOff = post.liked_by_me && post.my_reaction === reaction;
        const optimisticReaction = toggleOff ? null : reaction;
        const liked = !toggleOff;
        const countDiff = toggleOff ? -1 : (post.liked_by_me ? 0 : 1);
        setPosts(prev => prev.map(p => p.id === post.id ? {
            ...p,
            liked_by_me: liked,
            my_reaction: optimisticReaction,
            likes_count: p.likes_count + countDiff,
        } : p));
        const res = await mutations.toggleReaction(post, reaction);
        if (res) {
            setPosts(prev => prev.map(p => p.id === post.id ? {
                ...p,
                liked_by_me: res.liked,
                my_reaction: res.my_reaction,
                likes_count: res.likes_count,
            } : p));
        } else {
            setPosts(prev => prev.map(p => p.id === post.id ? post : p));
        }
    };

    const onSubmitComment = async (postId: number, content: string) => {
        if (!me) { showToast('Please log in to comment.', 'warning'); return false; }
        const c = await mutations.submitComment(postId, content);
        if (!c) { showToast('Failed to post comment.', 'error'); return false; }
        setCommentsByPost(prev => ({ ...prev, [postId]: [...(prev[postId] || []), c] }));
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p));
        return true;
    };

    const onDeleteComment = async (postId: number, commentId: number) => {
        const ok = await mutations.deleteComment(commentId);
        if (!ok) { showToast('Failed to delete comment.', 'error'); return; }
        setCommentsByPost(prev => ({ ...prev, [postId]: (prev[postId] || []).filter(c => c.id !== commentId) }));
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments_count: Math.max(0, p.comments_count - 1) } : p));
    };

    const onDeletePost = async (postId: number) => {
        const yes = await showConfirm({
            title: 'Delete post',
            message: 'Delete this post? This cannot be undone.',
            confirmText: 'Delete',
            type: 'danger',
        });
        if (!yes) return;
        const ok = await mutations.deletePost(postId);
        if (!ok) { showToast('Failed to delete post.', 'error'); return; }
        setPosts(prev => prev.filter(p => p.id !== postId));
        showToast('Post deleted.', 'success');
    };

    const onHidePost = async (postId: number) => {
        const yes = await showConfirm({
            title: 'Hide post',
            message: 'Hide this post from the community feed?',
            confirmText: 'Hide',
            type: 'warning',
        });
        if (!yes) return;
        const ok = await mutations.hidePost(postId);
        if (!ok) { showToast('Failed to hide post.', 'error'); return; }
        setPosts(prev => prev.filter(p => p.id !== postId));
        showToast('Post hidden.', 'success');
    };

    const onTogglePin = async (postId: number) => {
        const res = await mutations.togglePin(postId);
        if (!res) { showToast('Failed to update pin.', 'error'); return; }
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, is_pinned: res.is_pinned } : p));
        showToast(res.is_pinned ? 'Post pinned.' : 'Post unpinned.', 'success');
        mutateFeed();
    };

    const onToggleAnswered = async (post: FeedPost) => {
        const answered = !post.answered_at;
        const updated = await mutations.toggleAnswered(post.id, answered);
        if (!updated) { showToast('Failed to update.', 'error'); return; }
        setPosts(prev => prev.map(p => p.id === post.id ? updated : p));
        showToast(answered ? 'Marked as answered.' : 'Re-opened.', 'success');
    };

    const onEditSave = async (content: string) => {
        if (!editingPost) return false;
        const updated = await mutations.editPost(editingPost.id, content);
        if (!updated) { showToast('Failed to update post.', 'error'); return false; }
        setPosts(prev => prev.map(p => p.id === editingPost.id ? updated : p));
        showToast('Post updated.', 'success');
        return true;
    };

    const onAdminNoteSave = async (note: string) => {
        if (!adminNotePost) return false;
        const updated = await mutations.saveAdminNote(adminNotePost.id, note);
        if (!updated) { showToast('Failed to save note.', 'error'); return false; }
        setPosts(prev => prev.map(p => p.id === adminNotePost.id ? updated : p));
        showToast('Note saved.', 'success');
        return true;
    };

    const onReportSubmit = async (reason: string) => {
        if (!reportingPost) return false;
        const ok = await mutations.reportPost(reportingPost.id, reason);
        if (!ok) { showToast('Failed to submit report.', 'error'); return false; }
        showToast('Report submitted for review.', 'success');
        return true;
    };

    const onToggleBookmark = async (post: FeedPost) => {
        if (!me) { showToast('Please log in to save posts.', 'warning'); return; }
        const next = !post.bookmarked_by_me;
        setPosts(prev => prev.map(p => p.id === post.id ? { ...p, bookmarked_by_me: next } : p));
        const result = await mutations.toggleBookmark(post.id, post.bookmarked_by_me);
        if (result !== next) {
            setPosts(prev => prev.map(p => p.id === post.id ? { ...p, bookmarked_by_me: result } : p));
            showToast('Failed to update saved posts.', 'error');
        } else {
            showToast(next ? 'Saved post.' : 'Removed from saved.', 'success');
        }
    };

    const onShare = async (post: FeedPost) => {
        const url = typeof window !== 'undefined'
            ? `${window.location.origin}/feed#post-${post.id}`
            : `/feed#post-${post.id}`;
        try {
            if (navigator.share) {
                await navigator.share({ title: 'SettleAU Community Post', url });
            } else {
                await navigator.clipboard.writeText(url);
                showToast('Link copied to clipboard.', 'success');
            }
        } catch {
            // user cancelled or unsupported
        }
    };

    const onTagClick = (slug: string) => {
        setTag(curr => curr === slug ? null : slug);
        setView('');
        setCategory(null);
    };

    // Client-side text filter (in addition to server-side filters)
    const visiblePosts = useMemo(() => {
        if (!search.trim()) return posts;
        const q = search.toLowerCase();
        return posts.filter(p =>
            p.content.toLowerCase().includes(q) ||
            p.author_name.toLowerCase().includes(q) ||
            p.tags?.some(t => t.slug.includes(q) || t.name.toLowerCase().includes(q))
        );
    }, [posts, search]);

    const onPosted = (post: FeedPost) => {
        setPosts(prev => [post, ...prev]);
        mutateFeed();
    };

    const composerRef = useRef<HTMLDivElement>(null);
    const [composerOpenSignal, setComposerOpenSignal] = useState(0);
    const scrollToComposer = () => {
        composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setComposerOpenSignal(n => n + 1); // expand + focus the composer to type immediately
    };

    // Only block on hydration — the community feed is public, so we never want a slow
    // or failed profile fetch to leave the whole page stuck on a spinner.
    if (!mounted) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center text-gray-400 dark:text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin" />
            </div>
        );
    }

    const hasActiveFilter = view !== '' || category !== null || tag !== null;
    const resetFilters = () => { setView(''); setCategory(null); setTag(null); setSearch(''); };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left sidebar */}
                    <div className="hidden lg:block lg:col-span-3">
                        <div className="sticky top-24">
                            <FeedSidebarLeft
                                me={me ?? null}
                                view={view}
                                category={category}
                                counts={counts ?? null}
                                onSelectView={(v, c) => { setView(v); setCategory(c); setTag(null); }}
                            />
                        </div>
                    </div>

                    {/* Center column */}
                    <main className="col-span-1 lg:col-span-6 space-y-5">
                        <FeedHeader
                            sort={sort}
                            onSortChange={setSort}
                            query={search}
                            onQueryChange={setSearch}
                            unansweredCount={counts?._unanswered}
                        />

                        {tag && (
                            <div className="flex items-center gap-2 bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/50 dark:border-indigo-500/20 px-3.5 py-2 rounded-2xl">
                                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                                    Showing posts tagged <span className="font-black">#{tag}</span>
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setTag(null)}
                                    className="ml-auto text-xs font-extrabold text-indigo-700 dark:text-indigo-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                                >
                                    Clear tag
                                </button>
                            </div>
                        )}

                        <div ref={composerRef}>
                            <FeedComposer
                                me={me ?? null}
                                onPosted={onPosted}
                                showToast={showToast}
                                defaultCategory={category || undefined}
                                openSignal={composerOpenSignal}
                                meLoading={profileLoading}
                            />
                        </div>

                        {/* Pinned strip — hide when filtering */}
                        {!hasActiveFilter && pinnedPosts.length > 0 && (
                            <PinnedStrip
                                posts={pinnedPosts}
                                onSelectPost={(id) => {
                                    if (typeof window !== 'undefined') {
                                        const el = document.getElementById(`post-${id}`);
                                        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                    }
                                }}
                            />
                        )}

                        {newPostsCount > 0 && (
                            <button
                                type="button"
                                onClick={refreshFeed}
                                aria-live="polite"
                                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-2xl font-black text-xs md:text-sm shadow-md hover:shadow-lg active:scale-[0.99] transition-all border-none animate-in slide-in-from-top-2 duration-300"
                            >
                                <ArrowUp className="w-4 h-4 animate-bounce" />
                                <span>{newPostsCount} new {newPostsCount === 1 ? 'post' : 'posts'} available — click to refresh</span>
                            </button>
                        )}

                        {feedLoading ? (
                            <FeedSkeletonList count={3} />
                        ) : feedError ? (
                            <FeedError onRetry={() => mutateFeed()} />
                        ) : visiblePosts.length === 0 ? (
                            hasActiveFilter || search ? (
                                <FeedFilteredEmpty onReset={resetFilters} />
                            ) : (
                                <FeedEmpty onCompose={scrollToComposer} />
                            )
                        ) : (
                            <div className="space-y-4">
                                {visiblePosts.map(post => (
                                    <div key={post.id} id={`post-${post.id}`}>
                                        <PostCard
                                            post={post}
                                            me={me ?? null}
                                            isStaff={!!me?.is_staff}
                                            commentsOpen={openComments.has(post.id)}
                                            comments={commentsByPost[post.id] || []}
                                            pinned={post.is_pinned}
                                            onReact={(r) => onReact(post, r)}
                                            onToggleComments={() => toggleComments(post.id)}
                                            onSubmitComment={(c) => onSubmitComment(post.id, c)}
                                            onDeleteComment={(cid) => onDeleteComment(post.id, cid)}
                                            onToggleBookmark={() => onToggleBookmark(post)}
                                            onShare={() => onShare(post)}
                                            onEdit={() => setEditingPost(post)}
                                            onDelete={() => onDeletePost(post.id)}
                                            onHide={() => onHidePost(post.id)}
                                            onReport={() => setReportingPost(post)}
                                            onTogglePin={() => onTogglePin(post.id)}
                                            onToggleAnswered={() => onToggleAnswered(post)}
                                            onOpenAdminNote={() => setAdminNotePost(post)}
                                            onTagClick={onTagClick}
                                        />
                                    </div>
                                ))}
                                <div ref={sentinelRef} className="py-6 flex justify-center text-gray-400 dark:text-slate-500">
                                    {loadingMore ? (
                                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                                            <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                                            <span>Loading more posts…</span>
                                        </div>
                                    ) : posts.length < total ? (
                                        <span className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider">
                                            Scroll for more
                                        </span>
                                    ) : (
                                        <span className="text-xs font-bold text-gray-300 dark:text-slate-600 uppercase tracking-wider">
                                            You&apos;ve reached the end of the feed
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}
                    </main>

                    {/* Right sidebar */}
                    <div className="hidden lg:block lg:col-span-3">
                        <div className="sticky top-24">
                            <FeedSidebarRight
                                selectedTag={tag}
                                onSelectTag={(s) => { setTag(s); setView(''); setCategory(null); }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile FAB */}
            {me && (
                <button
                    type="button"
                    onClick={scrollToComposer}
                    aria-label="Start a new post"
                    className="md:hidden fixed bottom-28 right-8 z-[1000] inline-flex items-center gap-2 pl-4 pr-5 py-3 rounded-full text-sm font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 shadow-xl shadow-indigo-500/30 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                    <PenSquare className="w-4 h-4" />
                    <span>Ask</span>
                </button>
            )}

            {/* Modals */}
            {editingPost && (
                <EditPostModal
                    initialContent={editingPost.content}
                    onClose={() => setEditingPost(null)}
                    onSave={onEditSave}
                />
            )}
            {reportingPost && (
                <ReportPostModal
                    onClose={() => setReportingPost(null)}
                    onSubmit={onReportSubmit}
                />
            )}
            {adminNotePost && (
                <AdminNoteModal
                    initialNote={adminNotePost.admin_note || ''}
                    onClose={() => setAdminNotePost(null)}
                    onSave={onAdminNoteSave}
                />
            )}

            {/* visual flourish for empty deep state — invisible if any post visible */}
            <Sparkles className="hidden" aria-hidden />
        </div>
    );
}
