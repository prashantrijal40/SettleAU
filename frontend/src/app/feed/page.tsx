"use client";
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import {
    Send, Heart, MessageCircle, MoreHorizontal, Trash2, ImagePlus, X, Loader2, BadgeCheck, Newspaper,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const API = process.env.NEXT_PUBLIC_API_URL;

const timeAgo = (iso?: string) => {
    if (!iso) return '';
    const t = new Date(iso).getTime();
    if (isNaN(t)) return '';
    const diff = Math.max(0, Date.now() - t);
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'now';
    if (min < 60) return `${min}m`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day}d`;
    return new Date(iso).toLocaleDateString();
};

const initialsFor = (name?: string) => {
    if (!name) return '?';
    return (name.match(/\b\w/g) || []).slice(0, 2).join('').toUpperCase();
};

type Post = {
    id: number;
    content: string;
    image_url: string | null;
    created_at: string;
    author_id: number;
    author_name: string;
    author_is_verified: boolean;
    likes_count: number;
    comments_count: number;
    is_mine: boolean;
    liked_by_me?: boolean;
    images?: string[];
    is_anonymous?: boolean;
    is_hidden?: boolean;
};

type Comment = {
    id: number;
    content: string;
    created_at: string;
    author_id: number;
    author_name: string;
    author_is_verified: boolean;
    is_mine: boolean;
};


export default function FeedPage() {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [me, setMe] = useState<any>(null);
    const [accessChecked, setAccessChecked] = useState(false);
    const [composer, setComposer] = useState('');
    const [composerImages, setComposerImages] = useState<File[]>([]);
    const [composerPreviews, setComposerPreviews] = useState<string[]>([]);
    const [isAnonymous, setIsAnonymous] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    
    // Edit & Report Modals
    const [editingPost, setEditingPost] = useState<Post | null>(null);
    const [editContent, setEditContent] = useState('');
    const [reportingPost, setReportingPost] = useState<Post | null>(null);
    const [reportReason, setReportReason] = useState('');

    const [openComments, setOpenComments] = useState<Set<number>>(new Set());
    const [commentsByPost, setCommentsByPost] = useState<Record<number, Comment[]>>({});
    const [commentInput, setCommentInput] = useState<Record<number, string>>({});
    const [openMenu, setOpenMenu] = useState<number | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const { showToast } = useToast();

    const authHeaders = (): Record<string, string> => {
        const t = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        return t ? { Authorization: `Bearer ${t}` } : {};
    };

    useEffect(() => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        if (!token) {
            setAccessChecked(true);
            return;
        }
        axios.get(`${API}/api/profile/`, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => {
                setMe(res.data);
                loadFeed();
            })
            .catch(() => {})
            .finally(() => setAccessChecked(true));
    }, []);

    const loadFeed = () => {
        setLoading(true);
        axios.get(`${API}/api/feed/`, { headers: authHeaders() })
            .then(res => setPosts(res.data.results || []))
            .catch(err => console.error('Feed load failed:', err))
            .finally(() => setLoading(false));
    };

    const onComposerImages = (files: FileList | null) => {
        if (!files) return;
        const newFiles = Array.from(files);
        setComposerImages(prev => [...prev, ...newFiles]);
        const newPreviews = newFiles.map(f => URL.createObjectURL(f));
        setComposerPreviews(prev => [...prev, ...newPreviews]);
    };
    
    const removeComposerImage = (index: number) => {
        setComposerImages(prev => prev.filter((_, i) => i !== index));
        setComposerPreviews(prev => {
            URL.revokeObjectURL(prev[index]);
            return prev.filter((_, i) => i !== index);
        });
    };

    const submitPost = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!composer.trim() && composerImages.length === 0) return;
        if (!me) {
            showToast('Please log in to post.', 'warning');
            return;
        }
        setSubmitting(true);
        const fd = new FormData();
        fd.append('content', composer);
        fd.append('is_anonymous', isAnonymous.toString());
        composerImages.forEach(img => fd.append('images', img));
        try {
            const res = await axios.post(`${API}/api/feed/`, fd, {
                headers: { ...authHeaders(), 'Content-Type': 'multipart/form-data' },
            });
            setPosts(prev => [res.data, ...prev]);
            setComposer('');
            setComposerImages([]);
            composerPreviews.forEach(p => URL.revokeObjectURL(p));
            setComposerPreviews([]);
            setIsAnonymous(false);
            showToast('Post published!', 'success');
        } catch (err: any) {
            console.error(err);
            showToast(err.response?.data?.error || 'Failed to post.', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const toggleLike = async (post: Post) => {
        if (!me) {
            showToast('Please log in to like posts.', 'warning');
            return;
        }
        // Optimistic
        setPosts(prev => prev.map(p => p.id === post.id ? {
            ...p,
            liked_by_me: !p.liked_by_me,
            likes_count: p.likes_count + (p.liked_by_me ? -1 : 1),
        } : p));
        try {
            const res = await axios.post(`${API}/api/feed/${post.id}/like/`, {}, { headers: authHeaders() });
            setPosts(prev => prev.map(p => p.id === post.id ? {
                ...p,
                liked_by_me: res.data.liked,
                likes_count: res.data.likes_count,
            } : p));
        } catch (err) {
            // Revert on failure
            setPosts(prev => prev.map(p => p.id === post.id ? {
                ...p,
                liked_by_me: post.liked_by_me,
                likes_count: post.likes_count,
            } : p));
        }
    };

    const toggleComments = async (postId: number) => {
        const next = new Set(openComments);
        if (next.has(postId)) {
            next.delete(postId);
        } else {
            next.add(postId);
            if (!commentsByPost[postId]) {
                try {
                    const res = await axios.get(`${API}/api/feed/${postId}/comments/`, { headers: authHeaders() });
                    setCommentsByPost(prev => ({ ...prev, [postId]: res.data }));
                } catch (err) {
                    console.error('Failed to load comments:', err);
                }
            }
        }
        setOpenComments(next);
    };

    const submitComment = async (postId: number) => {
        const content = (commentInput[postId] || '').trim();
        if (!content) return;
        if (!me) {
            showToast('Please log in to comment.', 'warning');
            return;
        }
        try {
            const res = await axios.post(
                `${API}/api/feed/${postId}/comments/`,
                { content },
                { headers: authHeaders() },
            );
            setCommentsByPost(prev => ({ ...prev, [postId]: [...(prev[postId] || []), res.data] }));
            setCommentInput(prev => ({ ...prev, [postId]: '' }));
            setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p));
        } catch (err) {
            console.error(err);
        }
    };

    const deletePost = async (postId: number) => {
        if (!confirm('Delete this post? This cannot be undone.')) return;
        try {
            await axios.delete(`${API}/api/feed/${postId}/`, { headers: authHeaders() });
            setPosts(prev => prev.filter(p => p.id !== postId));
            showToast('Post deleted.', 'success');
        } catch (err: any) {
            showToast(err.response?.data?.error || 'Failed to delete.', 'error');
        }
    };
    
    const submitEdit = async () => {
        if (!editingPost || !editContent.trim()) return;
        try {
            const res = await axios.put(`${API}/api/feed/${editingPost.id}/`, { content: editContent }, { headers: authHeaders() });
            setPosts(prev => prev.map(p => p.id === editingPost.id ? res.data : p));
            setEditingPost(null);
            showToast('Post updated.', 'success');
        } catch (err: any) {
            showToast(err.response?.data?.error || 'Failed to update.', 'error');
        }
    };
    
    const hidePost = async (postId: number) => {
        if (!confirm('Hide this post from the community feed?')) return;
        try {
            await axios.patch(`${API}/api/feed/${postId}/`, { is_hidden: true }, { headers: authHeaders() });
            setPosts(prev => prev.filter(p => p.id !== postId));
            showToast('Post hidden.', 'success');
        } catch (err: any) {
            showToast(err.response?.data?.error || 'Failed to hide post.', 'error');
        }
    };
    
    const submitReport = async () => {
        if (!reportingPost || !reportReason.trim()) return;
        try {
            await axios.post(`${API}/api/feed/${reportingPost.id}/report/`, { reason: reportReason }, { headers: authHeaders() });
            setReportingPost(null);
            setReportReason('');
            showToast('Report submitted for review.', 'success');
        } catch (err: any) {
            showToast(err.response?.data?.error || 'Failed to submit report.', 'error');
        }
    };

    const deleteComment = async (postId: number, commentId: number) => {
        try {
            await axios.delete(`${API}/api/feed/comments/${commentId}/`, { headers: authHeaders() });
            setCommentsByPost(prev => ({ ...prev, [postId]: (prev[postId] || []).filter(c => c.id !== commentId) }));
            setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments_count: Math.max(0, p.comments_count - 1) } : p));
        } catch (err: any) {
            showToast(err.response?.data?.error || 'Failed to delete comment.', 'error');
        }
    };

    if (!accessChecked) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center text-gray-400 dark:text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-10 px-4">
            <div className="max-w-2xl mx-auto">
                {/* Header */}
                <div className="flex items-center gap-3 mb-5 md:mb-6">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-md">
                        <Newspaper className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h1 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight">Community Feed</h1>
                        <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Share updates, ask questions, connect with the community.</p>
                    </div>
                </div>

                {/* Composer */}
                {me ? (
                    <form onSubmit={submitPost} className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 p-4 md:p-5 mb-5">
                        <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-xs shadow-sm shrink-0">
                                {initialsFor(me.display_name || me.first_name)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <textarea
                                    value={composer}
                                    onChange={e => setComposer(e.target.value)}
                                    placeholder="What's on your mind?"
                                    rows={3}
                                    maxLength={4000}
                                    className="w-full p-3 bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800 rounded-xl text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 resize-y min-h-[80px]"
                                />

                                {composerPreviews.length > 0 && (
                                    <div className={`grid gap-1 mt-3 px-1 ${composerPreviews.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                                        {composerPreviews.map((preview, idx) => (
                                            <div key={idx} className="relative rounded-xl overflow-hidden border border-gray-100 dark:border-slate-800">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={preview} alt="Preview" className="w-full max-h-80 object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => removeComposerImage(idx)}
                                                    className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-gray-700 dark:text-slate-200 hover:bg-white shadow-md"
                                                    aria-label="Remove image"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="flex items-center justify-between gap-3 mt-3">
                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => fileRef.current?.click()}
                                            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs md:text-sm font-bold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                                        >
                                            <ImagePlus className="w-4 h-4 text-indigo-500" /> Photo
                                        </button>
                                        <input
                                            ref={fileRef}
                                            type="file"
                                            accept="image/*"
                                            multiple
                                            className="hidden"
                                            onChange={e => onComposerImages(e.target.files)}
                                        />
                                        <label className="flex items-center gap-2 cursor-pointer text-xs md:text-sm font-bold text-gray-600 dark:text-slate-300">
                                            <input 
                                                type="checkbox" 
                                                checked={isAnonymous} 
                                                onChange={(e) => setIsAnonymous(e.target.checked)} 
                                                className="w-4 h-4 rounded text-indigo-600 border-gray-300 focus:ring-indigo-500" 
                                            />
                                            Post Anonymously
                                        </label>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={submitting || (!composer.trim() && composerImages.length === 0)}
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm shadow-indigo-500/20 active:scale-[0.98]"
                                    >
                                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                        Post
                                    </button>
                                </div>
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 md:p-6 mb-5 text-center">
                        <p className="text-sm text-gray-600 dark:text-slate-300 font-medium mb-3">Sign in to share with the community.</p>
                        <Link href="/login?redirect=/feed" className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-colors">
                            Log in
                        </Link>
                    </div>
                )}

                {/* Posts */}
                {loading ? (
                    <div className="flex items-center justify-center py-16 text-gray-400 dark:text-slate-500">
                        <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading feed...
                    </div>
                ) : posts.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-10 text-center shadow-sm">
                        <Newspaper className="w-14 h-14 text-indigo-200 dark:text-indigo-500/30 mx-auto mb-3" />
                        <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 mb-1">No posts yet</h3>
                        <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Be the first to start a conversation.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {posts.map(post => {
                            const open = openComments.has(post.id);
                            const comments = commentsByPost[post.id] || [];
                            return (
                                <article key={post.id} className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
                                    {/* Header */}
                                    <div className="flex items-start justify-between p-4 md:p-5 pb-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-xs shadow-sm shrink-0">
                                                {initialsFor(post.author_name)}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-black text-sm md:text-base text-gray-900 dark:text-slate-100 truncate">{post.author_name}</span>
                                                    {post.author_is_verified && <BadgeCheck className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />}
                                                </div>
                                                <p className="text-[11px] md:text-xs text-gray-400 dark:text-slate-500 font-medium tabular-nums">{timeAgo(post.created_at)}</p>
                                            </div>
                                        </div>
                                        {(post.is_mine || me?.is_staff || me) && (
                                            <div className="relative">
                                                <button
                                                    onClick={() => setOpenMenu(openMenu === post.id ? null : post.id)}
                                                    aria-label="Post actions"
                                                    className="p-2 rounded-lg text-gray-400 dark:text-slate-500 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                                                >
                                                    <MoreHorizontal className="w-4 h-4" />
                                                </button>
                                                {openMenu === post.id && (
                                                    <div className="absolute right-0 mt-1 w-40 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-lg overflow-hidden z-10" onMouseLeave={() => setOpenMenu(null)}>
                                                        {post.is_mine && (
                                                            <button
                                                                onClick={() => { setOpenMenu(null); setEditingPost(post); setEditContent(post.content); }}
                                                                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
                                                            >
                                                                Edit post
                                                            </button>
                                                        )}
                                                        {me?.is_staff && (
                                                            <button
                                                                onClick={() => { setOpenMenu(null); hidePost(post.id); }}
                                                                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/30 transition-colors"
                                                            >
                                                                Hide post
                                                            </button>
                                                        )}
                                                        {(post.is_mine || me?.is_staff) && (
                                                            <button
                                                                onClick={() => { setOpenMenu(null); deletePost(post.id); }}
                                                                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                                            >
                                                                <Trash2 className="w-4 h-4" /> Delete post
                                                            </button>
                                                        )}
                                                        {!post.is_mine && me && (
                                                            <button
                                                                onClick={() => { setOpenMenu(null); setReportingPost(post); }}
                                                                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
                                                            >
                                                                Report post
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Content */}
                                    {post.content && (
                                        <p className="px-4 md:px-5 pb-3 text-sm md:text-base text-gray-800 dark:text-slate-100 whitespace-pre-wrap break-words leading-relaxed">{post.content}</p>
                                    )}
                                    {post.images && post.images.length > 0 && (
                                        <div className={`grid gap-1 px-1 ${post.images.length === 1 ? 'grid-cols-1' : post.images.length === 2 ? 'grid-cols-2' : 'grid-cols-2'}`}>
                                            {post.images.map((img, i) => (
                                                <div key={i} className={`relative w-full bg-gray-100 dark:bg-slate-950 rounded-xl overflow-hidden ${post.images && post.images.length === 3 && i === 0 ? 'col-span-2' : ''}`}>
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img src={img} alt="Post" className="w-full max-h-[600px] object-cover" />
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Stats */}
                                    {(post.likes_count > 0 || post.comments_count > 0) && (
                                        <div className="flex items-center justify-between px-4 md:px-5 py-2 text-[11px] md:text-xs text-gray-500 dark:text-slate-400 font-bold">
                                            <span>{post.likes_count > 0 ? `${post.likes_count} like${post.likes_count === 1 ? '' : 's'}` : ''}</span>
                                            <span>{post.comments_count > 0 ? `${post.comments_count} comment${post.comments_count === 1 ? '' : 's'}` : ''}</span>
                                        </div>
                                    )}

                                    {/* Actions */}
                                    <div className="grid grid-cols-2 border-t border-gray-100 dark:border-slate-800">
                                        <button
                                            onClick={() => toggleLike(post)}
                                            className={`flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-black transition-colors ${
                                                post.liked_by_me
                                                    ? 'text-rose-600 dark:text-rose-400 bg-rose-50/40 dark:bg-rose-950/20'
                                                    : 'text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800'
                                            }`}
                                        >
                                            <Heart className={`w-4 h-4 ${post.liked_by_me ? 'fill-current' : ''}`} /> Like
                                        </button>
                                        <button
                                            onClick={() => toggleComments(post.id)}
                                            className="flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-black text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors border-l border-gray-100 dark:border-slate-800"
                                        >
                                            <MessageCircle className="w-4 h-4" /> Comment
                                        </button>
                                    </div>

                                    {/* Comments */}
                                    {open && (
                                        <div className="border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/40 p-4 md:p-5 space-y-3">
                                            {comments.map(c => (
                                                <div key={c.id} className="flex items-start gap-3">
                                                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-[10px] shrink-0 shadow-sm">
                                                        {initialsFor(c.author_name)}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl px-3 py-2">
                                                            <div className="flex items-center justify-between gap-2 mb-0.5">
                                                                <div className="flex items-center gap-1 min-w-0">
                                                                    <span className="font-black text-xs text-gray-900 dark:text-slate-100 truncate">{c.author_name}</span>
                                                                    {c.author_is_verified && <BadgeCheck className="w-3 h-3 text-blue-500 dark:text-blue-400 shrink-0" />}
                                                                </div>
                                                                {(c.is_mine || me?.is_staff) && (
                                                                    <button onClick={() => deleteComment(post.id, c.id)} className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-300 shrink-0" title="Delete comment">
                                                                        <Trash2 className="w-3 h-3" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                            <p className="text-xs md:text-sm text-gray-800 dark:text-slate-100 whitespace-pre-wrap break-words">{c.content}</p>
                                                        </div>
                                                        <p className="text-[10px] text-gray-400 dark:text-slate-500 font-medium mt-1 px-1 tabular-nums">{timeAgo(c.created_at)}</p>
                                                    </div>
                                                </div>
                                            ))}

                                            {me ? (
                                                <div className="flex items-start gap-3 pt-1">
                                                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-[10px] shrink-0 shadow-sm">
                                                        {initialsFor(me.display_name || me.first_name)}
                                                    </div>
                                                    <form
                                                        onSubmit={(e) => { e.preventDefault(); submitComment(post.id); }}
                                                        className="flex-1 flex items-center gap-2 min-w-0"
                                                    >
                                                        <input
                                                            type="text"
                                                            value={commentInput[post.id] || ''}
                                                            onChange={e => setCommentInput(prev => ({ ...prev, [post.id]: e.target.value }))}
                                                            placeholder="Write a comment..."
                                                            maxLength={1000}
                                                            className="flex-1 min-w-0 px-3 py-2 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-full text-xs md:text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                                                        />
                                                        <button
                                                            type="submit"
                                                            disabled={!(commentInput[post.id] || '').trim()}
                                                            className="p-2 rounded-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors shrink-0"
                                                            aria-label="Send comment"
                                                        >
                                                            <Send className="w-4 h-4" />
                                                        </button>
                                                    </form>
                                                </div>
                                            ) : (
                                                <p className="text-xs text-gray-400 dark:text-slate-500 italic pt-1">
                                                    <Link href="/login?redirect=/feed" className="text-indigo-600 dark:text-indigo-300 font-bold hover:underline">Log in</Link> to comment.
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Edit Post Modal */}
            {editingPost && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[99999]">
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 w-full max-w-lg shadow-xl">
                        <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-4">Edit Post</h3>
                        <textarea
                            value={editContent}
                            onChange={e => setEditContent(e.target.value)}
                            rows={4}
                            className="w-full p-4 bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800 rounded-xl text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                        <div className="flex justify-end gap-3 mt-6">
                            <button onClick={() => setEditingPost(null)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800">Cancel</button>
                            <button onClick={submitEdit} disabled={!editContent.trim()} className="px-5 py-2.5 rounded-xl text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50">Save changes</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Report Post Modal */}
            {reportingPost && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[99999]">
                    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 w-full max-w-lg shadow-xl">
                        <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-4">Report Post</h3>
                        <p className="text-sm text-gray-600 dark:text-slate-300 mb-4">Please let us know why this post is inappropriate.</p>
                        <textarea
                            value={reportReason}
                            onChange={e => setReportReason(e.target.value)}
                            rows={3}
                            placeholder="Reason for reporting..."
                            className="w-full p-4 bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800 rounded-xl text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                        />
                        <div className="flex justify-end gap-3 mt-6">
                            <button onClick={() => setReportingPost(null)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800">Cancel</button>
                            <button onClick={submitReport} disabled={!reportReason.trim()} className="px-5 py-2.5 rounded-xl text-sm font-black text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50">Submit Report</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
