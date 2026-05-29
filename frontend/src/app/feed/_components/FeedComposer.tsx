"use client";
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { ImagePlus, X, Send, Globe, EyeOff, Sparkles } from 'lucide-react';
import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { authHeaders, CATEGORY_META, CATEGORY_ORDER } from './feed-helpers';
import type { FeedCategory, FeedPost, UserProfile } from '../../../types';

const API = process.env.NEXT_PUBLIC_API_URL;
const DRAFT_KEY = 'settle_feed_draft';
const DRAFT_CATEGORY_KEY = 'settle_feed_draft_category';

interface Props {
    me: UserProfile | null;
    onPosted: (post: FeedPost) => void;
    defaultCategory?: FeedCategory;
    showToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
    /** Increment to programmatically expand + focus the composer (e.g. from the mobile "Ask" button). */
    openSignal?: number;
    /** Profile is still loading — render a neutral placeholder instead of the "sign in" card. */
    meLoading?: boolean;
}

export function FeedComposer({ me, onPosted, defaultCategory = 'discussion', showToast, openSignal, meLoading }: Props) {
    const [expanded, setExpanded] = useState(false);
    const [content, setContent] = useState('');
    const [images, setImages] = useState<File[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);
    const [isAnonymous, setIsAnonymous] = useState(false);
    const [category, setCategory] = useState<FeedCategory>(defaultCategory);
    const [submitting, setSubmitting] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Load persisted draft on mount. Reading from localStorage is a legitimate one-shot
    // sync from an external store.
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const draft = localStorage.getItem(DRAFT_KEY);
        if (draft) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setContent(draft);
            setExpanded(true);
        }
        const draftCat = localStorage.getItem(DRAFT_CATEGORY_KEY) as FeedCategory | null;
        if (draftCat && CATEGORY_ORDER.includes(draftCat)) setCategory(draftCat);
    }, []);

    // Save draft on change
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (content) localStorage.setItem(DRAFT_KEY, content);
        else localStorage.removeItem(DRAFT_KEY);
    }, [content]);
    useEffect(() => {
        if (typeof window === 'undefined') return;
        localStorage.setItem(DRAFT_CATEGORY_KEY, category);
    }, [category]);

    useEffect(() => { return () => previews.forEach(URL.revokeObjectURL); }, [previews]);
    useEffect(() => { if (expanded) textareaRef.current?.focus(); }, [expanded]);

    // External "Ask" trigger: expand the composer and focus the textarea so the user
    // can type immediately (covers both the collapsed and already-expanded states).
    useEffect(() => {
        if (!openSignal) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setExpanded(true);
        const t = setTimeout(() => textareaRef.current?.focus(), 60);
        return () => clearTimeout(t);
    }, [openSignal]);

    const onPickImages = (files: FileList | null) => {
        if (!files) return;
        const arr = Array.from(files);
        setImages(prev => [...prev, ...arr]);
        setPreviews(prev => [...prev, ...arr.map(f => URL.createObjectURL(f))]);
    };

    const removeImage = (idx: number) => {
        setImages(prev => prev.filter((_, i) => i !== idx));
        setPreviews(prev => {
            URL.revokeObjectURL(prev[idx]);
            return prev.filter((_, i) => i !== idx);
        });
    };

    const reset = () => {
        setContent('');
        setImages([]);
        previews.forEach(URL.revokeObjectURL);
        setPreviews([]);
        setIsAnonymous(false);
        setExpanded(false);
        localStorage.removeItem(DRAFT_KEY);
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!me) { showToast('Please log in to post.', 'warning'); return; }
        if (!content.trim() && images.length === 0) return;
        setSubmitting(true);
        const fd = new FormData();
        fd.append('content', content);
        fd.append('is_anonymous', String(isAnonymous));
        fd.append('category', category);
        images.forEach(img => fd.append('images', img));
        try {
            const res = await axios.post(`${API}/api/feed/`, fd, {
                headers: { ...authHeaders(), 'Content-Type': 'multipart/form-data' },
            });
            onPosted(res.data);
            reset();
            showToast('Post published!', 'success');
        } catch (err) {
            const msg = (axios.isAxiosError(err) && err.response?.data?.error) || 'Failed to post.';
            showToast(msg, 'error');
        } finally {
            setSubmitting(false);
        }
    };

    if (!me) {
        // Profile still resolving — show a neutral placeholder rather than the sign-in
        // card, so logged-in users don't see a flash before their profile loads.
        if (meLoading) {
            return (
                <div className="flex items-center gap-3 p-4 md:p-5 bg-white/75 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/40 dark:border-white/5">
                    <div className="w-11 h-11 rounded-full bg-gray-200/70 dark:bg-slate-800 animate-pulse shrink-0" />
                    <div className="h-4 flex-1 rounded-full bg-gray-200/70 dark:bg-slate-800 animate-pulse" />
                </div>
            );
        }
        return (
            <div className="bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/40 dark:border-white/5 p-5 md:p-6 text-center">
                <p className="text-sm text-gray-600 dark:text-slate-300 font-medium mb-3">
                    Sign in to share with the community.
                </p>
                <Link
                    href="/login?redirect=/feed"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 transition-colors"
                >
                    Log in
                </Link>
            </div>
        );
    }

    if (!expanded) {
        return (
            <button
                type="button"
                onClick={() => setExpanded(true)}
                className="group w-full flex items-center gap-3 p-4 md:p-5 bg-white/75 dark:bg-slate-900/70 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/40 dark:border-white/5 text-left transition-all hover:border-indigo-300/50 dark:hover:border-indigo-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
                <Avatar name={me.display_name || me.first_name} size="lg" />
                <span className="flex-1 text-sm md:text-base font-medium text-gray-500 dark:text-slate-400 truncate">
                    Ask the community, share a tip…
                </span>
                <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-500/20 transition-colors">
                    <Sparkles className="w-3.5 h-3.5" />
                    Post
                </span>
            </button>
        );
    }

    return (
        <form
            onSubmit={submit}
            className="bg-white/80 dark:bg-slate-900/75 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/40 dark:border-white/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.35)] p-4 md:p-5 focus-within:border-indigo-300/60 dark:focus-within:border-indigo-500/40 transition-all duration-300"
            aria-label="Create a new post"
        >
            <div className="flex items-start gap-3">
                <Avatar name={me.display_name || me.first_name} size="lg" />
                <div className="flex-1 min-w-0">
                    {/* Category chips */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-3" role="radiogroup" aria-label="Post category">
                        {CATEGORY_ORDER.map(c => {
                            const meta = CATEGORY_META[c];
                            const Icon = meta.icon;
                            const active = category === c;
                            return (
                                <button
                                    key={c}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => setCategory(c)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                                        active
                                            ? `${meta.tint} ${meta.tone}`
                                            : 'bg-gray-100 dark:bg-slate-800/60 text-gray-500 dark:text-slate-400 hover:bg-gray-200 dark:hover:bg-slate-800'
                                    }`}
                                >
                                    <Icon className="w-3 h-3" />
                                    {meta.label}
                                </button>
                            );
                        })}
                    </div>

                    <textarea
                        ref={textareaRef}
                        value={content}
                        onChange={e => setContent(e.target.value)}
                        placeholder={
                            category === 'question'
                                ? 'Ask your question. Be specific and helpful.'
                                : category === 'tip'
                                ? 'Share a tip that helped you settle in.'
                                : category === 'looking_for'
                                ? 'What are you looking for? (e.g. a room, a job, advice)'
                                : "What's on your mind?"
                        }
                        rows={3}
                        maxLength={4000}
                        onKeyDown={(e) => { if (e.key === 'Escape') { setExpanded(false); } }}
                        className="w-full p-3 bg-gray-50/70 dark:bg-slate-950/60 border border-gray-200 dark:border-slate-800 rounded-xl text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all resize-y min-h-[88px]"
                    />

                    {previews.length > 0 && (
                        <div className={`grid gap-2 mt-3 ${previews.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                            {previews.map((p, i) => (
                                <div key={i} className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-slate-800">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={p} alt={`Preview ${i + 1}`} className="w-full max-h-80 object-cover" />
                                    <button
                                        type="button"
                                        onClick={() => removeImage(i)}
                                        aria-label={`Remove image ${i + 1}`}
                                        className="absolute top-2 right-2 p-1.5 rounded-full bg-white/95 dark:bg-slate-900/90 text-gray-700 dark:text-slate-200 hover:bg-white shadow-md active:scale-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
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
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs md:text-sm font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200/80 dark:hover:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <ImagePlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                                <span className="hidden sm:inline">Add photo</span>
                                <span className="sm:hidden">Photo</span>
                            </button>
                            <input
                                ref={fileRef}
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={e => onPickImages(e.target.files)}
                            />
                            <button
                                type="button"
                                onClick={() => setIsAnonymous(a => !a)}
                                aria-pressed={isAnonymous}
                                aria-label={isAnonymous ? 'Switch to public post' : 'Switch to anonymous post'}
                                className="flex items-center gap-2 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-full px-1"
                            >
                                <span className={`text-xs font-bold transition-colors ${
                                    isAnonymous ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500 dark:text-slate-400'
                                }`}>
                                    Anonymous
                                </span>
                                <div className={`relative w-10 h-5.5 rounded-full transition-all duration-300 ${
                                    isAnonymous ? 'bg-violet-500' : 'bg-slate-200 dark:bg-slate-800'
                                }`} style={{ height: '22px', width: '40px' }}>
                                    <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow flex items-center justify-center transition-all duration-300 ${
                                        isAnonymous ? 'translate-x-[18px]' : 'translate-x-0'
                                    }`}>
                                        {isAnonymous
                                            ? <EyeOff className="w-2.5 h-2.5 text-violet-500" />
                                            : <Globe className="w-2.5 h-2.5 text-slate-400" />}
                                    </div>
                                </div>
                            </button>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={reset}
                                className="px-3 py-2 rounded-full text-xs font-bold text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                Cancel
                            </button>
                            <Button
                                type="submit"
                                size="md"
                                loading={submitting}
                                disabled={!content.trim() && images.length === 0}
                                leftIcon={!submitting ? <Send className="w-4 h-4" /> : undefined}
                            >
                                {submitting ? 'Posting…' : 'Post'}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </form>
    );
}

