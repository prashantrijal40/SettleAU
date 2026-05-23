"use client";
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import {
    Send, Heart, MessageCircle, MoreHorizontal, Trash2, ImagePlus, X, Loader2, BadgeCheck, Newspaper,
    Pencil, EyeOff, Flag, Globe, User, Compass, Store, TrendingUp, HelpCircle, FileText, ChevronRight
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useProfile } from '../../hooks/useProfile';
import { useFeed } from '../../hooks/useFeed';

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

const avatarGradientFor = (name?: string) => {
    if (!name || name === 'Anonymous') {
        return 'from-slate-400 to-slate-500 text-white';
    }
    const colors = [
        'from-indigo-500 to-purple-600',
        'from-emerald-500 to-teal-600',
        'from-amber-500 to-orange-600',
        'from-rose-500 to-pink-600',
        'from-sky-500 to-blue-600',
        'from-violet-500 to-fuchsia-600',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index] + ' text-white';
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
    const { showConfirm } = useConfirm();
    const { profile: me, profileLoading } = useProfile();
    const { posts: swrPosts, feedLoading, mutateFeed } = useFeed();
    const [posts, setPosts] = useState<Post[]>([]);
    const loading = feedLoading;
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    const accessChecked = !profileLoading;
    const [composer, setComposer] = useState('');
    const [composerImages, setComposerImages] = useState<File[]>([]);
    const [composerPreviews, setComposerPreviews] = useState<string[]>([]);
    const [isAnonymous, setIsAnonymous] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    
    // Sidebar Filters
    const [filterMode, setFilterMode] = useState<'all' | 'mine'>('all');
    const [selectedTag, setSelectedTag] = useState<string | null>(null);

    // Sync SWR feed data to local state (local state enables optimistic updates)
    useEffect(() => {
        if (swrPosts) {
            setPosts(swrPosts);
        }
    }, [swrPosts]);

    // Calculated Feed Posts
    const filteredPosts = posts.filter(post => {
        if (filterMode === 'mine' && !post.is_mine) {
            return false;
        }
        if (selectedTag) {
            return post.content.toLowerCase().includes(selectedTag.toLowerCase());
        }
        return true;
    });
    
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
        if (!(await showConfirm({
            title: 'Delete Post',
            message: 'Delete this post? This cannot be undone.',
            confirmText: 'Delete',
            type: 'danger'
        }))) return;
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
        if (!(await showConfirm({
            title: 'Hide Post',
            message: 'Hide this post from the community feed?',
            confirmText: 'Hide',
            type: 'warning'
        }))) return;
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

    if (!mounted || !accessChecked) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center text-gray-400 dark:text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Left Sidebar - hidden on mobile/tablet */}
                    <div className="hidden lg:block lg:col-span-1 space-y-6">
                        {/* Profile Card */}
                        <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800/85 rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                            {me ? (
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${avatarGradientFor(me.display_name || me.first_name)} text-white flex items-center justify-center font-black text-sm shadow-sm shrink-0`}>
                                            {initialsFor(me.display_name || me.first_name)}
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-sm font-black text-gray-900 dark:text-slate-100 truncate">{me.display_name || `${me.first_name} ${me.last_name}`}</h3>
                                            <p className="text-xs text-gray-500 dark:text-slate-400 truncate">{me.email}</p>
                                        </div>
                                    </div>
                                    <div className="pt-3 border-t border-gray-100 dark:border-slate-800/60 flex items-center justify-between text-xs text-gray-500 dark:text-slate-400">
                                        <span className="font-bold">Role</span>
                                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-extrabold text-[10px] uppercase tracking-wider">{me.is_staff ? 'Admin' : 'Member'}</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-2">
                                    <p className="text-sm text-gray-500 dark:text-slate-400 font-bold mb-3">Sign in to participate in the community feed!</p>
                                    <Link href="/login?redirect=/feed" className="inline-flex items-center justify-center w-full px-4 py-2 rounded-xl text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-sm">
                                        Log in
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Navigation Card */}
                        <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800/85 rounded-3xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                            <nav className="space-y-1">
                                <button
                                    onClick={() => {
                                        setFilterMode('all');
                                        setSelectedTag(null);
                                    }}
                                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs md:text-sm font-bold transition-all duration-150 cursor-pointer ${
                                        filterMode === 'all' && !selectedTag
                                            ? 'bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                                            : 'text-gray-600 dark:text-slate-450 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100'
                                    }`}
                                >
                                    <div className="flex items-center gap-2">
                                        <Compass className="w-4 h-4" />
                                        <span>All Feed Posts</span>
                                    </div>
                                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                                </button>

                                {me && (
                                    <button
                                        onClick={() => {
                                            setFilterMode('mine');
                                            setSelectedTag(null);
                                        }}
                                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs md:text-sm font-bold transition-all duration-150 cursor-pointer ${
                                            filterMode === 'mine' && !selectedTag
                                                ? 'bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                                                : 'text-gray-600 dark:text-slate-450 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <User className="w-4 h-4" />
                                            <span>My Posts Only</span>
                                        </div>
                                        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                                    </button>
                                )}

                                <div className="my-2 border-t border-gray-100 dark:border-slate-800/50" />

                                <Link
                                    href="/marketplace"
                                    className="flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs md:text-sm font-bold text-gray-600 dark:text-slate-450 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100 transition-all duration-150"
                                >
                                    <div className="flex items-center gap-2">
                                        <Store className="w-4 h-4" />
                                        <span>Marketplace Ads</span>
                                    </div>
                                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                                </Link>

                                <Link
                                    href="/contact"
                                    className="flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs md:text-sm font-bold text-gray-600 dark:text-slate-450 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100 transition-all duration-150"
                                >
                                    <div className="flex items-center gap-2">
                                        <HelpCircle className="w-4 h-4" />
                                        <span>Contact Support</span>
                                    </div>
                                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                                </Link>
                            </nav>
                        </div>
                    </div>

                    {/* Center Column - Feed & Composer */}
                    <div className="col-span-1 lg:col-span-2 space-y-5">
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

                        {/* Active filter display */}
                        {(filterMode !== 'all' || selectedTag) && (
                            <div className="flex items-center gap-2 mb-4 bg-indigo-50/50 dark:bg-indigo-950/15 border border-indigo-100/30 dark:border-indigo-950/40 px-3.5 py-2 rounded-2xl">
                                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                                    Active Filter: {filterMode === 'mine' ? 'My Posts' : ''} {selectedTag ? `#${selectedTag}` : ''}
                                </span>
                                <button
                                    onClick={() => {
                                        setFilterMode('all');
                                        setSelectedTag(null);
                                    }}
                                    className="ml-auto text-xs font-extrabold text-indigo-650 dark:text-indigo-400 hover:text-indigo-850 dark:hover:text-indigo-300 underline cursor-pointer"
                                >
                                    Clear
                                </button>
                            </div>
                        )}

                {/* Composer */}
                {me ? (
                    <form onSubmit={submitPost} className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] dark:shadow-none border border-gray-150 dark:border-slate-800/85 p-4 md:p-5 mb-5 focus-within:shadow-[0_4px_22px_-4px_rgba(99,102,241,0.08)] dark:focus-within:border-indigo-500/30 transition-all duration-300">
                        <div className="flex items-start gap-3">
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatarGradientFor(me.display_name || me.first_name)} flex items-center justify-center font-black text-xs shadow-sm shrink-0`}>
                                {initialsFor(me.display_name || me.first_name)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <textarea
                                    value={composer}
                                    onChange={e => setComposer(e.target.value)}
                                    placeholder="What's on your mind?"
                                    rows={3}
                                    maxLength={4000}
                                    className="w-full p-3 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-y min-h-[80px]"
                                />

                                {composerPreviews.length > 0 && (
                                    <div className={`grid gap-2 mt-3 px-1 ${composerPreviews.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                                        {composerPreviews.map((preview, idx) => (
                                            <div key={idx} className="relative rounded-xl overflow-hidden border border-gray-250 dark:border-slate-850 shadow-sm">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={preview} alt="Preview" className="w-full max-h-80 object-cover hover:scale-[1.01] transition-transform duration-300" />
                                                <button
                                                    type="button"
                                                    onClick={() => removeComposerImage(idx)}
                                                    className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-gray-700 dark:text-slate-200 hover:bg-white shadow-md active:scale-90 transition-all"
                                                    aria-label="Remove image"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
                                     <div className="flex flex-wrap items-center gap-2 md:gap-3">
                                         <button
                                             type="button"
                                             onClick={() => fileRef.current?.click()}
                                             className="group inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs md:text-sm font-bold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800/80 transition-all duration-200 active:scale-95 shadow-sm cursor-pointer shrink-0"
                                         >
                                             <ImagePlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400 transition-transform duration-200 group-hover:scale-110" />
                                             <span className="hidden sm:inline">Add Photo</span>
                                             <span className="sm:hidden">Photo</span>
                                         </button>
                                         <input
                                             ref={fileRef}
                                             type="file"
                                             accept="image/*"
                                             multiple
                                             className="hidden"
                                             onChange={e => onComposerImages(e.target.files)}
                                         />
                                         
                                         {/* Privacy Toggle */}
                                         <button
                                             type="button"
                                             onClick={() => setIsAnonymous(a => !a)}
                                             className="group flex items-center gap-1.5 sm:gap-2.5 cursor-pointer select-none shrink-0"
                                             aria-pressed={isAnonymous}
                                             aria-label={isAnonymous ? 'Switch to Public post' : 'Switch to Anonymous post'}
                                         >
                                             {/* Label */}
                                             <span className={`text-xs font-bold transition-colors duration-200 ${
                                                 isAnonymous
                                                     ? 'text-violet-600 dark:text-violet-400'
                                                     : 'text-slate-500 dark:text-slate-400'
                                             }`}>
                                                 Anonymous
                                             </span>
                                             {/* Track */}
                                             <div className={`relative w-11 h-6 rounded-full transition-all duration-300 shadow-inner ${
                                                 isAnonymous
                                                     ? 'bg-violet-500 dark:bg-violet-600'
                                                     : 'bg-slate-200 dark:bg-slate-800'
                                             }`}>
                                                 {/* Thumb */}
                                                 <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md flex items-center justify-center transition-all duration-300 ${
                                                     isAnonymous ? 'translate-x-5' : 'translate-x-0'
                                                 }`}>
                                                     {isAnonymous
                                                         ? <EyeOff className="w-2.5 h-2.5 text-violet-500" />
                                                         : <Globe className="w-2.5 h-2.5 text-slate-400 dark:text-slate-500" />}
                                                 </div>
                                             </div>
                                         </button>
                                     </div>
                                     <button
                                         type="submit"
                                         disabled={submitting || (!composer.trim() && composerImages.length === 0)}
                                         className="group inline-flex items-center gap-1.5 sm:gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-indigo-500/10 hover:shadow-lg hover:shadow-indigo-500/20 active:scale-[0.96] cursor-pointer disabled:pointer-events-none shrink-0"
                                     >
                                         {submitting ? (
                                             <Loader2 className="w-4 h-4 animate-spin" />
                                         ) : (
                                             <Send className={`w-4 h-4 transition-transform duration-200 ${(!composer.trim() && composerImages.length === 0) || submitting ? '' : 'group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:rotate-6'}`} />
                                         )}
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
                ) : filteredPosts.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-10 text-center shadow-sm">
                        <Newspaper className="w-14 h-14 text-indigo-250 dark:text-indigo-500/30 mx-auto mb-3" />
                        <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 mb-1">No posts found</h3>
                        <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Try clearing your filters or selected hashtags.</p>
                        <button
                            onClick={() => {
                                setFilterMode('all');
                                setSelectedTag(null);
                            }}
                            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-indigo-650 dark:text-indigo-400 bg-indigo-50/60 dark:bg-slate-800/40 hover:bg-indigo-100/80 dark:hover:bg-slate-800/80 border border-indigo-100/20 dark:border-slate-800/40 transition-all active:scale-95 cursor-pointer"
                        >
                            Reset Filters
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredPosts.map(post => {
                            const open = openComments.has(post.id);
                            const comments = commentsByPost[post.id] || [];
                            return (
                                <article key={post.id} className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:shadow-none border border-gray-150 dark:border-slate-800/85 overflow-hidden transition-all duration-300">
                                    {/* Header */}
                                    <div className="flex items-start justify-between p-4 md:p-5 pb-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatarGradientFor(post.author_name)} flex items-center justify-center font-black text-xs shadow-sm shrink-0`}>
                                                {initialsFor(post.author_name)}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center flex-wrap gap-x-2">
                                                    <span className="font-bold text-sm md:text-base text-gray-900 dark:text-slate-100 truncate">{post.author_name}</span>
                                                    {post.author_is_verified && <BadgeCheck className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />}
                                                    <span className="text-gray-300 dark:text-slate-700 text-xs select-none">•</span>
                                                    <span className="text-xs text-gray-400 dark:text-slate-500 font-medium tabular-nums">{timeAgo(post.created_at)}</span>
                                                </div>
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
                                                    <div 
                                                        className="absolute right-0 mt-2 w-48 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-gray-200/80 dark:border-slate-800/80 rounded-2xl shadow-xl dark:shadow-none p-1.5 z-20 flex flex-col gap-0.5"
                                                        onMouseLeave={() => setOpenMenu(null)}
                                                    >
                                                        {post.is_mine && (
                                                            <button
                                                                onClick={() => { setOpenMenu(null); setEditingPost(post); setEditContent(post.content); }}
                                                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800/60 rounded-xl transition-all active:scale-[0.98]"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5 text-indigo-500" />
                                                                Edit post
                                                            </button>
                                                        )}
                                                        
                                                        {me?.is_staff && (
                                                            <button
                                                                onClick={() => { setOpenMenu(null); hidePost(post.id); }}
                                                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/20 rounded-xl transition-all active:scale-[0.98]"
                                                            >
                                                                <EyeOff className="w-3.5 h-3.5" />
                                                                Hide post
                                                            </button>
                                                        )}
                                                        
                                                        {!post.is_mine && me && (
                                                            <button
                                                                onClick={() => { setOpenMenu(null); setReportingPost(post); }}
                                                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800/60 rounded-xl transition-all active:scale-[0.98]"
                                                            >
                                                                <Flag className="w-3.5 h-3.5 text-gray-400" />
                                                                Report post
                                                            </button>
                                                        )}

                                                        {(post.is_mine || me?.is_staff) && (
                                                            <>
                                                                <div className="h-px bg-gray-100 dark:bg-slate-800/60 my-0.5" />
                                                                <button
                                                                    onClick={() => { setOpenMenu(null); deletePost(post.id); }}
                                                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-all active:scale-[0.98]"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                    Delete post
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Content */}
                                    {post.content && (
                                        <p className="px-4 md:px-5 pb-3 text-sm md:text-base text-gray-800 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">{post.content}</p>
                                    )}
                                    {post.images && post.images.length > 0 && (
                                        <div className={`grid gap-2 px-4 md:px-5 pb-3 ${post.images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                                            {post.images.map((img, i) => (
                                                <div key={i} className={`group relative w-full bg-gray-150 dark:bg-slate-950 rounded-2xl overflow-hidden border border-gray-100 dark:border-slate-800/60 shadow-sm ${post.images && post.images.length === 3 && i === 0 ? 'col-span-2' : ''}`}>
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img src={img} alt="Post image" className="w-full max-h-[500px] object-cover transition-all duration-500 group-hover:scale-[1.025]" />
                                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 dark:group-hover:bg-black/10 transition-colors duration-300 pointer-events-none" />
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Action Row */}
                                    <div className="flex items-center gap-3 px-4 md:px-5 py-3 border-t border-gray-100 dark:border-slate-800/80 mt-1">
                                        <button
                                            onClick={() => toggleLike(post)}
                                            className={`group flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs md:text-sm font-bold transition-all duration-300 ${
                                                post.liked_by_me
                                                    ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30'
                                                    : 'text-gray-600 dark:text-slate-350 bg-gray-50 hover:bg-gray-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 active:scale-[0.96]'
                                            }`}
                                        >
                                            <Heart className={`w-4 h-4 transition-transform duration-355 ${post.liked_by_me ? 'fill-current animate-heart-pop text-rose-500' : 'group-hover:scale-110 text-gray-400 dark:text-slate-500'}`} />
                                            <span className="tabular-nums">{post.likes_count}</span>
                                        </button>
                                        <button
                                            onClick={() => toggleComments(post.id)}
                                            className={`group flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs md:text-sm font-bold transition-all duration-300 ${
                                                open
                                                    ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30'
                                                    : 'text-gray-600 dark:text-slate-350 bg-gray-50 hover:bg-gray-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 active:scale-[0.96]'
                                            }`}
                                        >
                                            <MessageCircle className={`w-4 h-4 transition-transform group-hover:scale-110 ${open ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400 dark:text-slate-500'}`} />
                                            <span className="tabular-nums">{post.comments_count}</span>
                                        </button>
                                    </div>

                                    {/* Comments */}
                                    {open && (
                                        <div className="border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/40 p-4 md:p-5 space-y-4">
                                            {comments.length > 0 && (
                                                <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1 no-scrollbar">
                                                    {comments.map(c => (
                                                        <div key={c.id} className="flex items-start gap-2.5 group/comment">
                                                            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${avatarGradientFor(c.author_name)} text-white flex items-center justify-center font-black text-[10px] shrink-0 shadow-sm`}>
                                                                {initialsFor(c.author_name)}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="relative bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800/80 rounded-2xl px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                                                                    <div className="flex items-center justify-between gap-2 mb-1">
                                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                                            <span className="font-bold text-xs text-gray-900 dark:text-slate-100 truncate">{c.author_name}</span>
                                                                            {c.author_is_verified && <BadgeCheck className="w-3 h-3 text-blue-500 dark:text-blue-400 shrink-0" />}
                                                                            <span className="text-[10px] text-gray-400 dark:text-slate-500 font-medium tabular-nums">• {timeAgo(c.created_at)}</span>
                                                                        </div>
                                                                        {(c.is_mine || me?.is_staff) && (
                                                                            <button onClick={() => deleteComment(post.id, c.id)} className="text-gray-400 hover:text-rose-500 dark:hover:text-rose-400 opacity-0 group-hover/comment:opacity-100 transition-all shrink-0 p-0.5 rounded" title="Delete comment">
                                                                                <Trash2 className="w-3.5 h-3.5" />
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                    <p className="text-xs md:text-sm text-gray-800 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">{c.content}</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {me ? (
                                                <div className="flex items-start gap-2.5 pt-2 border-t border-gray-100 dark:border-slate-800/50">
                                                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${avatarGradientFor(me.display_name || me.first_name)} text-white flex items-center justify-center font-black text-[10px] shrink-0 shadow-sm`}>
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
                                                            className="flex-1 min-w-0 px-4 py-2 bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 rounded-full text-xs md:text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                                                        />
                                                        <button
                                                            type="submit"
                                                            disabled={!(commentInput[post.id] || '').trim()}
                                                            className="p-2 rounded-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors shrink-0 shadow-sm"
                                                            aria-label="Send comment"
                                                        >
                                                            <Send className="w-3.5 h-3.5" />
                                                        </button>
                                                    </form>
                                                </div>
                                            ) : (
                                                <p className="text-xs text-gray-500 dark:text-slate-400 italic pt-2 text-center">
                                                    <Link href="/login?redirect=/feed" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Log in</Link> to comment.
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

            {/* Right Sidebar - hidden on mobile/tablet */}
            <div className="hidden lg:block lg:col-span-1 space-y-6">
                {/* Trending Topics Card */}
                <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800/85 rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                    <div className="flex items-center gap-2 mb-4">
                        <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <h3 className="text-xs font-black text-gray-900 dark:text-slate-100 uppercase tracking-wider text-[11px]">Trending Topics</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {[
                            'JobsInAus', 'MedicareGuide', 'Accommodation', 
                            'TFNRegistration', 'SettleAU', 'SydneyRentals', 'TransportCard'
                        ].map((tag) => {
                            const isSelected = selectedTag?.toLowerCase() === tag.toLowerCase();
                            return (
                                <button
                                    key={tag}
                                    onClick={() => setSelectedTag(isSelected ? null : tag)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-150 cursor-pointer ${
                                        isSelected
                                            ? 'bg-indigo-650 text-white dark:bg-indigo-600'
                                            : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-350 hover:bg-indigo-50/55 dark:hover:bg-indigo-950/20 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-150 dark:border-slate-850'
                                    }`}
                                >
                                    #{tag}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Settling Resource Checklist Card */}
                <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800/85 rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                    <div className="flex items-center gap-2 mb-4">
                        <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <h3 className="text-xs font-black text-gray-900 dark:text-slate-100 uppercase tracking-wider text-[11px]">Settling Checklist</h3>
                    </div>
                    <div className="space-y-3.5">
                        {[
                            { text: 'Apply for Tax File Number (TFN)', link: 'https://www.ato.gov.au/individuals-and-families/tax-file-number' },
                            { text: 'Set up Medicare & Health Cover', link: 'https://www.servicesaustralia.gov.au/medicare' },
                            { text: 'Compare Local Bank Accounts', link: 'https://www.finder.com.au/bank-accounts' },
                            { text: 'Get a Transport Card (Opal/Myki)', link: 'https://www.transportnsw.info' },
                            { text: 'Find Temporary Accommodation', link: '/marketplace?category=rooms' },
                        ].map((item, idx) => (
                            <a
                                key={idx}
                                href={item.link}
                                target={item.link.startsWith('http') ? '_blank' : '_self'}
                                rel="noopener noreferrer"
                                className="group flex items-start gap-2.5 text-xs font-bold text-gray-600 dark:text-slate-350 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                            >
                                <span className="w-4.5 h-4.5 rounded-full bg-indigo-50 dark:bg-slate-950 text-indigo-650 dark:text-indigo-400 flex items-center justify-center text-[10px] shrink-0 font-extrabold group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-205">{idx + 1}</span>
                                <span className="leading-tight pt-0.5">{item.text}</span>
                            </a>
                        ))}
                    </div>
                </div>
            </div>

        </div> {/* End Grid */}
    </div> {/* End max-w-7xl */}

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
