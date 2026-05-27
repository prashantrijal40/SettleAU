"use client";
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import {
    Send, Heart, MessageCircle, MoreHorizontal, Trash2, ImagePlus, X, Loader2, BadgeCheck, Newspaper,
    Pencil, EyeOff, Flag, Globe, User, Compass, Store, TrendingUp, HelpCircle, FileText, ChevronRight,
    ChevronLeft, ArrowUp, Check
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
    my_reaction?: 'like' | 'love' | 'insightful' | 'celebrate' | 'support' | null;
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


type ImageCarouselProps = {
    images: string[];
};

function ImageCarousel({ images }: ImageCarouselProps) {
    const [currentIndex, setCurrentIndex] = useState(0);

    if (!images || images.length === 0) return null;
    if (images.length === 1) {
        return (
            <div className="group relative w-full bg-gray-100 dark:bg-slate-950 rounded-2xl overflow-hidden border border-gray-100 dark:border-slate-800/60 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={images[0]} alt="Post image" className="w-full max-h-[500px] object-cover transition-all duration-500 group-hover:scale-[1.025]" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 dark:group-hover:bg-black/10 transition-colors duration-300 pointer-events-none" />
            </div>
        );
    }

    const prevSlide = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    };

    const nextSlide = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    };

    const setSlide = (index: number, e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentIndex(index);
    };

    return (
        <div className="group relative w-full bg-gray-100 dark:bg-slate-950 rounded-2xl overflow-hidden border border-gray-100 dark:border-slate-800/60 shadow-sm">
            {/* Slide Container */}
            <div className="relative w-full max-h-[500px] aspect-[4/3] overflow-hidden">
                <div
                    className="flex w-full h-full transition-transform duration-500 ease-in-out"
                    style={{ transform: `translateX(-${currentIndex * 100}%)` }}
                >
                    {images.map((img, i) => (
                        <div key={i} className="min-w-full h-full relative shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={img} alt={`Post image ${i + 1}`} className="w-full h-full object-cover transition-all duration-500 group-hover:scale-[1.015]" />
                        </div>
                    ))}
                </div>
            </div>

            {/* Navigation Arrows */}
            <button
                type="button"
                onClick={prevSlide}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 dark:bg-slate-900/80 text-gray-800 dark:text-slate-200 hover:bg-white shadow-md active:scale-90 transition-all opacity-0 group-hover:opacity-100 z-10 cursor-pointer border-none"
                aria-label="Previous image"
            >
                <ChevronLeft className="w-4 h-4" />
            </button>
            <button
                type="button"
                onClick={nextSlide}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 dark:bg-slate-900/80 text-gray-800 dark:text-slate-200 hover:bg-white shadow-md active:scale-90 transition-all opacity-0 group-hover:opacity-100 z-10 cursor-pointer border-none"
                aria-label="Next image"
            >
                <ChevronRight className="w-4 h-4" />
            </button>

            {/* Pagination Indicator Dots */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
                {images.map((_, i) => (
                    <button
                        key={i}
                        type="button"
                        onClick={(e) => setSlide(i, e)}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer border-none ${
                            currentIndex === i ? 'w-4 bg-indigo-600' : 'w-1.5 bg-white/60 dark:bg-slate-700/60 hover:bg-white'
                        }`}
                        aria-label={`Go to slide ${i + 1}`}
                    />
                ))}
            </div>
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 dark:group-hover:bg-black/10 transition-colors duration-300 pointer-events-none" />
        </div>
    );
}


const REACTION_TYPES = [
    { type: 'like', emoji: '👍', label: 'Like' },
    { type: 'love', emoji: '❤️', label: 'Love' },
    { type: 'insightful', emoji: '💡', label: 'Insightful' },
    { type: 'celebrate', emoji: '👏', label: 'Celebrate' },
    { type: 'support', emoji: '🤝', label: 'Support' }
] as const;


export default function FeedPage() {
    const { showConfirm } = useConfirm();
    const { profile: me, profileLoading } = useProfile();
    const { posts: swrPosts, total: swrTotal, feedLoading, mutateFeed } = useFeed();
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

    // Draft, Infinite scroll, & WebSocket states
    const [totalCount, setTotalCount] = useState(0);
    const [loadingMore, setLoadingMore] = useState(false);
    const [newPostsCount, setNewPostsCount] = useState(0);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const feedSocketRef = useRef<WebSocket | null>(null);

    // Reaction hover states and timeouts
    const [hoveredPostId, setHoveredPostId] = useState<number | null>(null);
    const hoverTimeoutRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

    useEffect(() => {
        return () => {
            Object.values(hoverTimeoutRef.current).forEach(clearTimeout);
        };
    }, []);

    // Auto-Save Draft: retrieve draft on mount
    useEffect(() => {
        const savedDraft = localStorage.getItem('settle_feed_draft');
        if (savedDraft) {
            setComposer(savedDraft);
        }
    }, []);

    // Auto-Save Draft: save draft on composer change
    useEffect(() => {
        if (mounted) {
            localStorage.setItem('settle_feed_draft', composer);
        }
    }, [composer, mounted]);
    
    // Sidebar Filters
    const [filterMode, setFilterMode] = useState<'all' | 'mine'>('all');
    const [selectedTag, setSelectedTag] = useState<string | null>(null);

    // Settle Checklist state
    const [checklist, setChecklist] = useState<Record<number, boolean>>({});

    // Load checklist from localStorage
    useEffect(() => {
        const saved = localStorage.getItem('settle_checklist');
        if (saved) {
            try {
                setChecklist(JSON.parse(saved));
            } catch (e) {
                console.error(e);
            }
        }
    }, []);

    const toggleChecklistItem = (idx: number) => {
        const updated = { ...checklist, [idx]: !checklist[idx] };
        setChecklist(updated);
        localStorage.setItem('settle_checklist', JSON.stringify(updated));
    };

    const renderPostContent = (content: string) => {
        if (!content) return null;
        const parts = content.split(/(#[a-zA-Z0-9_]+)/g);
        return parts.map((part, idx) => {
            if (part.startsWith('#')) {
                const tag = part.substring(1);
                return (
                    <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                        className="text-indigo-650 dark:text-indigo-400 font-bold hover:underline cursor-pointer focus:outline-none bg-transparent border-none p-0 inline"
                    >
                        {part}
                    </button>
                );
            }
            return part;
        });
    };

    // Sync SWR feed data to local state (local state enables optimistic updates)
    useEffect(() => {
        if (swrPosts) {
            setPosts(swrPosts);
        }
    }, [swrPosts]);

    // Sync SWR total count
    useEffect(() => {
        if (swrTotal !== undefined) {
            setTotalCount(swrTotal);
        }
    }, [swrTotal]);

    // Infinite Scroll fetcher
    const loadMorePosts = async () => {
        if (loadingMore || feedLoading || posts.length >= totalCount) return;
        setLoadingMore(true);
        try {
            const offset = posts.length;
            const res = await axios.get(`${API}/api/feed/?offset=${offset}&limit=20`, {
                headers: authHeaders(),
            });
            setPosts(prev => {
                const existingIds = new Set(prev.map(p => p.id));
                const newPosts = (res.data.results || []).filter((p: Post) => !existingIds.has(p.id));
                return [...prev, ...newPosts];
            });
            if (res.data.total !== undefined) {
                setTotalCount(res.data.total);
            }
        } catch (err) {
            console.error("Failed to fetch more feed posts:", err);
        } finally {
            setLoadingMore(false);
        }
    };

    // Infinite Scroll Intersection Observer
    useEffect(() => {
        if (!mounted) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && posts.length < totalCount && !loadingMore && !feedLoading) {
                    loadMorePosts();
                }
            },
            { threshold: 0.1, rootMargin: '100px' }
        );
        const currentSentinel = sentinelRef.current;
        if (currentSentinel) {
            observer.observe(currentSentinel);
        }
        return () => {
            if (currentSentinel) {
                observer.unobserve(currentSentinel);
            }
        };
    }, [posts, totalCount, loadingMore, feedLoading, mounted]);

    // WebSocket Live Updates Connection
    useEffect(() => {
        if (!mounted) return;

        let wsBase = process.env.NEXT_PUBLIC_WS_URL;
        if (!wsBase && typeof window !== 'undefined') {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            wsBase = `${protocol}//${window.location.host}`;
        } else if (wsBase && wsBase.startsWith('http')) {
            wsBase = wsBase.replace(/^http/, 'ws');
        }

        const wsUrl = `${wsBase}/ws/feed/`;
        console.log(`Connecting to Feed WebSocket: ${wsUrl}`);

        let socket: WebSocket;
        let reconnectTimeout: ReturnType<typeof setTimeout>;

        const connect = () => {
            socket = new WebSocket(wsUrl);
            feedSocketRef.current = socket;

            socket.onopen = () => {
                console.log("Feed WebSocket Connected");
            };

            socket.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.type === 'feed_post_created') {
                        // Check if the author is not the current user
                        const isMeAuthor = me && (
                            data.author_id === me.id ||
                            data.author_name === me.display_name ||
                            data.author_name === `${me.first_name} ${me.last_name}`
                        );
                        if (!isMeAuthor) {
                            setNewPostsCount(prev => prev + 1);
                        }
                    }
                } catch (err) {
                    console.error("Error parsing Feed WebSocket event:", err);
                }
            };

            socket.onclose = (e) => {
                console.log("Feed WebSocket Closed. Reconnecting in 5s...", e.reason);
                if (feedSocketRef.current === socket) {
                    reconnectTimeout = setTimeout(connect, 5000);
                }
            };

            socket.onerror = (err) => {
                console.error("Feed WebSocket error:", err);
            };
        };

        connect();

        return () => {
            if (feedSocketRef.current) {
                const s = feedSocketRef.current;
                feedSocketRef.current = null;
                s.onclose = null;
                s.onerror = null;
                s.close();
            }
            clearTimeout(reconnectTimeout);
        };
    }, [mounted, me]);

    const handleRefreshFeed = () => {
        setNewPostsCount(0);
        mutateFeed();
    };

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
            localStorage.removeItem('settle_feed_draft');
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

    const toggleLike = async (post: Post, reactionType: 'like' | 'love' | 'insightful' | 'celebrate' | 'support' = 'like') => {
        if (!me) {
            showToast('Please log in to react to posts.', 'warning');
            return;
        }
        const isTogglingOff = post.liked_by_me && post.my_reaction === reactionType;
        const newReaction = isTogglingOff ? null : reactionType;
        const newLikedByMe = !isTogglingOff;
        let countDiff = 0;
        if (isTogglingOff) {
            countDiff = -1;
        } else if (!post.liked_by_me) {
            countDiff = 1;
        }

        // Optimistic
        setPosts(prev => prev.map(p => p.id === post.id ? {
            ...p,
            liked_by_me: newLikedByMe,
            my_reaction: newReaction,
            likes_count: p.likes_count + countDiff,
        } : p));

        try {
            const res = await axios.post(`${API}/api/feed/${post.id}/like/`, {
                reaction_type: reactionType
            }, { headers: authHeaders() });
            setPosts(prev => prev.map(p => p.id === post.id ? {
                ...p,
                liked_by_me: res.data.liked,
                my_reaction: res.data.my_reaction,
                likes_count: res.data.likes_count,
            } : p));
        } catch (err) {
            // Revert on failure
            setPosts(prev => prev.map(p => p.id === post.id ? {
                ...p,
                liked_by_me: post.liked_by_me,
                my_reaction: post.my_reaction,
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
                        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/20 dark:border-slate-800/60 rounded-3xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)]">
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
                        <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/20 dark:border-slate-800/60 rounded-3xl p-4 shadow-[0_8px_30px_rgb(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)]">
                            <nav className="space-y-1">
                                <button
                                    onClick={() => {
                                        setFilterMode('all');
                                        setSelectedTag(null);
                                    }}
                                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs md:text-sm font-bold transition-all duration-150 cursor-pointer ${
                                        filterMode === 'all' && !selectedTag
                                            ? 'bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                                            : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100'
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
                                                : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100'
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
                                    className="flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs md:text-sm font-bold text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100 transition-all duration-150"
                                >
                                    <div className="flex items-center gap-2">
                                        <Store className="w-4 h-4" />
                                        <span>Marketplace Ads</span>
                                    </div>
                                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                                </Link>

                                <Link
                                    href="/contact"
                                    className="flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs md:text-sm font-bold text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100 transition-all duration-150"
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
                                    className="ml-auto text-xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 underline cursor-pointer"
                                >
                                    Clear
                                </button>
                            </div>
                        )}

                {/* Composer */}
                {me ? (
                    <form onSubmit={submitPost} className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/20 dark:border-slate-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] p-4 md:p-5 mb-5 focus-within:border-indigo-500/40 dark:focus-within:border-indigo-500/30 transition-all duration-300">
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
                                            <div key={idx} className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-slate-800 shadow-sm">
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

                {/* Real-time New Posts Banner */}
                {newPostsCount > 0 && (
                    <button
                        type="button"
                        onClick={handleRefreshFeed}
                        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-indigo-650 to-violet-650 hover:from-indigo-700 hover:to-violet-750 text-white rounded-2xl font-black text-xs md:text-sm shadow-md transition-all duration-300 transform hover:scale-[1.005] hover:shadow-lg active:scale-[0.995] cursor-pointer mb-4 animate-in slide-in-from-top-4 duration-300 border-none"
                    >
                        <ArrowUp className="w-4 h-4 animate-bounce" />
                        <span>{newPostsCount} new {newPostsCount === 1 ? 'post' : 'posts'} available. Click to view</span>
                    </button>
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
                        <Newspaper className="w-14 h-14 text-indigo-200 dark:text-indigo-500/30 mx-auto mb-3" />
                        <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 mb-1">No posts found</h3>
                        <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Try clearing your filters or selected hashtags.</p>
                        <button
                            onClick={() => {
                                setFilterMode('all');
                                setSelectedTag(null);
                            }}
                            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-slate-800/40 hover:bg-indigo-100/80 dark:hover:bg-slate-800/80 border border-indigo-100/20 dark:border-slate-800/40 transition-all active:scale-95 cursor-pointer"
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
                                <article key={post.id} className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/20 dark:border-slate-800/60 shadow-[0_8px_30px_rgb(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] overflow-hidden transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(0,0,0,0.4)]">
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
                                        <p className="px-4 md:px-5 pb-3 text-sm md:text-base text-gray-800 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                                            {renderPostContent(post.content)}
                                        </p>
                                    )}
                                    {post.images && post.images.length > 0 && (
                                        <div className="px-4 md:px-5 pb-3">
                                            <ImageCarousel images={post.images} />
                                        </div>
                                    )}

                                    {/* Action Row */}
                                    <div className="flex items-center gap-3 px-4 md:px-5 py-3 border-t border-gray-100 dark:border-slate-800/80 mt-1">
                                        <div
                                            className="relative"
                                            onMouseEnter={() => {
                                                if (hoverTimeoutRef.current[post.id]) {
                                                    clearTimeout(hoverTimeoutRef.current[post.id]);
                                                }
                                                setHoveredPostId(post.id);
                                            }}
                                            onMouseLeave={() => {
                                                hoverTimeoutRef.current[post.id] = setTimeout(() => {
                                                    setHoveredPostId(prev => prev === post.id ? null : prev);
                                                }, 350);
                                            }}
                                        >
                                            <button
                                                onClick={() => toggleLike(post, post.my_reaction || 'like')}
                                                className={`group/btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs md:text-sm font-bold transition-all duration-300 ${
                                                    post.liked_by_me
                                                        ? post.my_reaction === 'love'
                                                            ? 'text-rose-650 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30'
                                                            : post.my_reaction === 'like'
                                                            ? 'text-blue-650 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
                                                            : post.my_reaction === 'insightful'
                                                            ? 'text-amber-650 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/20'
                                                            : post.my_reaction === 'celebrate'
                                                            ? 'text-emerald-650 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20'
                                                            : 'text-violet-650 dark:text-violet-400 bg-violet-50/50 dark:bg-violet-950/20'
                                                        : 'text-gray-650 dark:text-slate-300 bg-gray-50 hover:bg-gray-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 active:scale-[0.96]'
                                                }`}
                                            >
                                                {post.liked_by_me && post.my_reaction ? (
                                                    post.my_reaction === 'love' ? <span className="scale-110">❤️</span> :
                                                    post.my_reaction === 'like' ? <span className="scale-110">👍</span> :
                                                    post.my_reaction === 'insightful' ? <span className="scale-110">💡</span> :
                                                    post.my_reaction === 'celebrate' ? <span className="scale-110">👏</span> :
                                                    <span className="scale-110">🤝</span>
                                                ) : (
                                                    <Heart className="w-4 h-4 text-gray-400 dark:text-slate-500 group-hover/btn:scale-110 transition-transform" />
                                                )}
                                                <span className="tabular-nums">{post.likes_count}</span>
                                            </button>

                                            {/* Hover reaction panel */}
                                            {hoveredPostId === post.id && (
                                                <div 
                                                    className="absolute bottom-full left-0 mb-2.5 flex items-center gap-2 px-2 py-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-gray-200/80 dark:border-slate-800/80 rounded-2xl shadow-xl z-30 animate-in fade-in slide-in-from-bottom-2 duration-200"
                                                    onMouseEnter={() => {
                                                        if (hoverTimeoutRef.current[post.id]) {
                                                            clearTimeout(hoverTimeoutRef.current[post.id]);
                                                        }
                                                        setHoveredPostId(post.id);
                                                    }}
                                                >
                                                    {REACTION_TYPES.map(r => (
                                                        <button
                                                            key={r.type}
                                                            type="button"
                                                            onClick={() => toggleLike(post, r.type)}
                                                            className="text-lg md:text-xl transform hover:scale-130 active:scale-95 transition-transform duration-150 cursor-pointer p-1 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 border-none bg-transparent"
                                                            title={r.label}
                                                        >
                                                            {r.emoji}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => toggleComments(post.id)}
                                            className={`group flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs md:text-sm font-bold transition-all duration-300 ${
                                                open
                                                    ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30'
                                                    : 'text-gray-600 dark:text-slate-300 bg-gray-50 hover:bg-gray-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 active:scale-[0.96]'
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
                                                            className="flex-1 min-w-0 px-4 py-2 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-full text-xs md:text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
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

                        {/* Sentinel for Infinite Scroll */}
                        <div ref={sentinelRef} className="py-6 flex justify-center text-gray-400 dark:text-slate-500">
                            {loadingMore ? (
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                                    <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                                    <span>Loading older posts...</span>
                                </div>
                            ) : posts.length < totalCount ? (
                                <span className="text-xs font-bold text-gray-405 dark:text-slate-500 uppercase tracking-wider">Scroll down to load more</span>
                            ) : (
                                <span className="text-xs font-bold text-gray-300 dark:text-slate-600 uppercase tracking-wider">You've reached the end of the feed</span>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Right Sidebar - hidden on mobile/tablet */}
            <div className="hidden lg:block lg:col-span-1 space-y-6">
                {/* Trending Topics Card */}
                <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800/85 rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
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
                                            ? 'bg-indigo-600 text-white dark:bg-indigo-600'
                                            : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-indigo-50/55 dark:hover:bg-indigo-950/20 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-100 dark:border-slate-800'
                                    }`}
                                >
                                    #{tag}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Settling Resource Checklist Card */}
                <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/20 dark:border-slate-800/60 rounded-3xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)]">
                    <div className="flex items-center gap-2 mb-3">
                        <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <h3 className="text-xs font-black text-gray-900 dark:text-slate-100 uppercase tracking-wider text-[11px]">Settling Checklist</h3>
                    </div>

                    {/* Checklist progress bar */}
                    {(() => {
                        const checkedCount = Object.values(checklist).filter(Boolean).length;
                        const progressPct = Math.round((checkedCount / 5) * 100);
                        return (
                            <div className="mb-4">
                                <div className="flex justify-between items-center text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                                    <span>Progress</span>
                                    <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">{progressPct}%</span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shadow-inner">
                                    <div
                                        className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-500"
                                        style={{ width: `${progressPct}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })()}

                    <div className="space-y-3.5">
                        {[
                            { text: 'Apply for Tax File Number (TFN)', link: 'https://www.ato.gov.au/individuals-and-families/tax-file-number' },
                            { text: 'Set up Medicare & Health Cover', link: 'https://www.servicesaustralia.gov.au/medicare' },
                            { text: 'Compare Local Bank Accounts', link: 'https://www.finder.com.au/bank-accounts' },
                            { text: 'Get a Transport Card (Opal/Myki)', link: 'https://www.transportnsw.info' },
                            { text: 'Find Temporary Accommodation', link: '/marketplace?category=rooms' },
                        ].map((item, idx) => (
                            <div
                                key={idx}
                                className="group flex items-start gap-2.5 text-xs font-bold text-gray-600 dark:text-slate-350"
                            >
                                <button
                                    onClick={() => toggleChecklistItem(idx)}
                                    type="button"
                                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 border border-transparent transition-all cursor-pointer focus:outline-none bg-transparent p-0"
                                >
                                    {checklist[idx] ? (
                                        <div className="w-5 h-5 rounded-full bg-emerald-50 text-white flex items-center justify-center shadow-sm">
                                            <Check className="w-3 h-3 stroke-[3]" />
                                        </div>
                                    ) : (
                                        <div className="w-5 h-5 rounded-full bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800/80 flex items-center justify-center text-[10px] font-extrabold group-hover:border-indigo-500 group-hover:text-indigo-500 transition-colors">
                                            {idx + 1}
                                        </div>
                                    )}
                                </button>
                                <a
                                    href={item.link}
                                    target={item.link.startsWith('http') ? '_blank' : '_self'}
                                    rel="noopener noreferrer"
                                    className={`leading-tight pt-0.5 transition-all hover:text-indigo-600 dark:hover:text-indigo-400 ${
                                        checklist[idx]
                                            ? 'text-gray-400 dark:text-slate-600 line-through font-medium'
                                            : 'text-gray-600 dark:text-slate-300'
                                    }`}
                                >
                                    {item.text}
                                </a>
                            </div>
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
