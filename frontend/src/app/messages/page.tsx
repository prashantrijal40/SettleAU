"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { useProfile } from '../../hooks/useProfile';
import { useChats } from '../../hooks/useChats';
import {
    MessageCircle, Briefcase, Home, Layers, Search, X,
    CheckCheck, Clock, Inbox, Lock, ArrowRight
} from 'lucide-react';

// ─── Skeleton Card ────────────────────────────────────────────────────────────
function SkeletonCard() {
    return (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 flex items-center gap-4 animate-pulse">
            <div className="w-12 h-12 rounded-xl bg-gray-200 dark:bg-slate-800 shrink-0" />
            <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-4">
                    <div className="h-3.5 w-20 rounded-full bg-gray-200 dark:bg-slate-800" />
                    <div className="h-3 w-12 rounded-full bg-gray-100 dark:bg-slate-800/60" />
                </div>
                <div className="h-4 w-3/4 rounded-full bg-gray-200 dark:bg-slate-800" />
                <div className="h-3 w-1/2 rounded-full bg-gray-100 dark:bg-slate-700/60" />
            </div>
        </div>
    );
}

// ─── Avatar with gradient initials ───────────────────────────────────────────
function ChatAvatar({ title, isJob, unread }: { title: string; isJob: boolean; unread: boolean }) {
    const initials = (title.match(/\b\w/g) || []).slice(0, 2).join('').toUpperCase();
    const jobGradients = ['from-indigo-500 to-violet-600', 'from-blue-500 to-indigo-600', 'from-sky-500 to-blue-600'];
    const roomGradients = ['from-emerald-500 to-teal-600', 'from-green-500 to-emerald-600', 'from-teal-500 to-cyan-600'];
    let hash = 0;
    for (let i = 0; i < title.length; i++) hash = title.charCodeAt(i) + ((hash << 5) - hash);
    const gradients = isJob ? jobGradients : roomGradients;
    const gradient = gradients[Math.abs(hash) % gradients.length];

    return (
        <div className={`relative w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-105`}>
            <span className="text-white font-black text-sm">{initials || (isJob ? '💼' : '🏠')}</span>
            {unread && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 rounded-full ring-2 ring-white dark:ring-slate-900 shadow-sm" aria-label="Unread" />
            )}
        </div>
    );
}

// ─── Format time nicely ───────────────────────────────────────────────────────
function formatTime(iso?: string) {
    if (!iso) return '';
    const t = new Date(iso);
    if (isNaN(t.getTime())) return '';
    const now = new Date();
    const diff = now.getTime() - t.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) {
        return `today at ${t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    const days = Math.floor(hrs / 24);
    if (days === 1) return `yesterday at ${t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    if (days < 7) return t.toLocaleDateString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    return t.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export default function MessagesPage() {
    const router = useRouter();
    const { profile, profileLoading, isLoggedIn } = useProfile();
    const { chats, chatsLoading, mutateChats } = useChats();
    const [chatSearch, setChatSearch] = useState('');
    const [chatFilter, setChatFilter] = useState<'all' | 'job' | 'room'>('all');
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Refresh chat list instantly when a notification arrives via WebSocket
    // (the 'notification-received' event is dispatched by AuthNav's notification socket).
    useEffect(() => {
        const onNotification = () => { mutateChats(); };
        window.addEventListener('notification-received', onNotification);
        return () => window.removeEventListener('notification-received', onNotification);
    }, [mutateChats]);

    const loading = !mounted || profileLoading || chatsLoading;

    const slugify = (text: string) =>
        text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/[-\s]+/g, '-').trim();

    const matchesText = (q: string, ...fields: any[]) => {
        const needle = q.trim().toLowerCase();
        if (!needle) return true;
        return fields.some(f => typeof f === 'string' && f.toLowerCase().includes(needle));
    };

    // A conversation is unread if the backend reports any unread messages in it.
    // (Server-authoritative via read receipts, so it stays in sync with the nav badge.)
    const isChatUnread = (chat: any) => (Number(chat?.unread_count) || 0) > 0;

    useEffect(() => {
        const style = document.createElement('style');
        style.id = 'hide-footer-mobile';
        style.innerHTML = `
            @media (max-w: 768px) {
                #global-footer {
                    display: none !important;
                }
            }
        `;
        document.head.appendChild(style);
        return () => {
            const el = document.getElementById('hide-footer-mobile');
            if (el) el.remove();
        };
    }, []);

    const markAllRead = async () => {
        // Optimistically clear unread counts so the UI (and nav badge) updates instantly.
        mutateChats(
            (current: any) => Array.isArray(current)
                ? current.map((c: any) => ({ ...c, unread_count: 0 }))
                : current,
            { revalidate: false },
        );
        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
            await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/api/chat/mark-all-read/`,
                {},
                { headers: token ? { Authorization: `Bearer ${token}` } : {} },
            );
        } catch {
            // ignore — the revalidation below reconciles with the server
        }
        mutateChats();
    };

    const chatCounts = {
        all: chats.length,
        job: chats.filter(c => c.room_name?.startsWith('job_')).length,
        room: chats.filter(c => c.room_name?.startsWith('room_')).length,
    };
    const chatUnreadCounts = {
        all: chats.filter(isChatUnread).length,
        job: chats.filter(c => c.room_name?.startsWith('job_') && isChatUnread(c)).length,
        room: chats.filter(c => c.room_name?.startsWith('room_') && isChatUnread(c)).length,
    };

    const filteredChats = chats
        .filter(c => (chatFilter === 'all' || c.room_name?.startsWith(`${chatFilter}_`)) && matchesText(chatSearch, c.title, c.last_message))
        .sort((a, b) => new Date(b.last_message_time || 0).getTime() - new Date(a.last_message_time || 0).getTime());

    const totalUnread = chatUnreadCounts.all;

    // ── Skeleton loading ──────────────────────────────────────────────────────
    if (loading) {
        return (
            <div className="min-h-full bg-gray-50/50 dark:bg-slate-950 py-6 md:py-12 px-4 font-sans flex justify-center">
                <div className="w-full max-w-3xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-md md:rounded-3xl border border-gray-100/80 dark:border-slate-800/80 shadow-2xl p-5 md:p-8 space-y-6">
                    <div className="flex items-center gap-4 animate-pulse">
                        <div className="w-12 h-12 rounded-2xl bg-gray-200 dark:bg-slate-800" />
                        <div className="space-y-2">
                            <div className="h-6 w-32 rounded-full bg-gray-200 dark:bg-slate-800" />
                            <div className="h-3.5 w-48 rounded-full bg-gray-100 dark:bg-slate-800/60" />
                        </div>
                    </div>
                    <div className="space-y-3">
                        {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
                    </div>
                </div>
            </div>
        );
    }

    if (!isLoggedIn && !profileLoading) {
        return (
            <div className="min-h-full bg-gray-50/50 dark:bg-slate-950 py-12 md:py-20 px-4 font-sans flex justify-center items-center">
                <div className="w-full max-w-md bg-white/95 dark:bg-slate-900/90 backdrop-blur-md rounded-3xl border border-gray-100/80 dark:border-slate-800/80 shadow-2xl p-8 text-center space-y-6 flex flex-col items-center">
                    
                    {/* Animated visual badge */}
                    <div className="relative w-20 h-20 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-3xl bg-indigo-100 dark:bg-indigo-500/15 animate-pulse opacity-60" />
                        <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30">
                            <MessageCircle className="w-8 h-8" />
                        </div>
                        {/* Lock Overlay */}
                        <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-amber-500 rounded-full flex items-center justify-center text-white border-2 border-white dark:border-slate-900 shadow-md">
                            <Lock className="w-3.5 h-3.5" />
                        </div>
                    </div>

                    {/* Text content */}
                    <div className="space-y-2">
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100">Sign in to chat</h2>
                        <p className="text-sm text-gray-500 dark:text-slate-400 font-semibold leading-relaxed max-w-xs mx-auto">
                            Log in to your SettleAU account to view your conversations, reply to inquiries, and start chatting.
                        </p>
                    </div>

                    {/* Action buttons */}
                    <div className="w-full space-y-3 pt-2">
                        <Link
                            href="/login?redirect=/messages"
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-3.5 px-4 rounded-2xl transition-all duration-200 shadow-lg shadow-indigo-600/20 hover:shadow-xl hover:shadow-indigo-600/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] flex items-center justify-center gap-2 group cursor-pointer"
                        >
                            Sign In
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </Link>
                        <Link
                            href="/register"
                            className="w-full bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 font-bold py-3.5 px-4 rounded-2xl transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] flex items-center justify-center cursor-pointer"
                        >
                            Create a Free Account
                        </Link>
                    </div>

                    {/* Back to Home Link */}
                    <div className="pt-2">
                        <Link
                            href="/"
                            className="text-xs font-bold text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                        >
                            Back to Home
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-full bg-gray-50/50 dark:bg-slate-950 py-6 md:py-12 px-4 font-sans flex justify-center">
            <div className="w-full max-w-3xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-md md:rounded-3xl border border-gray-100/80 dark:border-slate-800/80 shadow-2xl p-5 md:p-8 flex flex-col">

                {/* Header */}
                <div className="flex items-start justify-between gap-4 mb-6 md:mb-8 border-b border-gray-100/80 dark:border-slate-800/80 pb-6">
                    <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
                            <MessageCircle className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100">Messages</h1>
                                {totalUnread > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white shadow-sm shadow-rose-500/25">
                                        <span className="w-1.5 h-1.5 rounded-full bg-white/90" />
                                        {totalUnread} unread
                                    </span>
                                )}
                            </div>
                            <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-bold mt-0.5">
                                {chats.length === 0 ? 'No conversations yet' : `${chats.length} conversation${chats.length !== 1 ? 's' : ''}`}
                            </p>
                        </div>
                    </div>
                    {totalUnread > 0 && (
                        <button
                            onClick={markAllRead}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-slate-300 bg-gray-50/80 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-800 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all shadow-sm shrink-0 active:scale-95 cursor-pointer"
                        >
                            <CheckCheck className="w-3.5 h-3.5" />
                            Mark all read
                        </button>
                    )}
                </div>

                {/* Empty state */}
                {chats.length === 0 ? (
                    <div className="bg-slate-50/30 dark:bg-slate-950/20 rounded-3xl border border-gray-100 dark:border-slate-800/60 p-10 md:p-16 text-center">
                        <div className="relative w-20 h-20 mx-auto mb-5">
                            <div className="absolute inset-0 rounded-2xl bg-indigo-100 dark:bg-indigo-500/15 animate-ping opacity-40" />
                            <div className="relative w-20 h-20 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center">
                                <Inbox className="w-9 h-9 text-indigo-400 dark:text-indigo-400" />
                            </div>
                        </div>
                        <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No conversations yet</h3>
                        <p className="text-sm text-gray-500 dark:text-slate-400 font-bold max-w-xs mx-auto mb-6">
                            Browse the marketplace and apply to a job or room listing to start chatting.
                        </p>
                        <Link
                            href="/marketplace"
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black text-white bg-gradient-to-tr from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 transition-all shadow-md shadow-indigo-500/20 hover:-translate-y-0.5 active:scale-95"
                        >
                            Browse Marketplace
                        </Link>
                    </div>
                ) : (
                    <>
                        {/* Search + Filter bar */}
                        <div className="flex flex-col sm:flex-row gap-3 mb-6">
                            {/* Search */}
                            <div className="relative flex-1 min-w-0">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                <input
                                    type="text"
                                    value={chatSearch}
                                    onChange={e => setChatSearch(e.target.value)}
                                    placeholder="Search conversations..."
                                    className="w-full pl-10 pr-9 py-2.5 bg-gray-50/80 dark:bg-slate-950/45 border border-gray-100 dark:border-slate-800/50 rounded-xl text-sm font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/60 focus:bg-white dark:focus:bg-slate-950 transition-all shadow-sm"
                                />
                                {chatSearch && (
                                    <button
                                        type="button"
                                        onClick={() => setChatSearch('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>

                            {/* Filter tabs */}
                            <div className="flex items-center gap-1 bg-gray-50/85 dark:bg-slate-950/40 p-1.5 rounded-xl border border-gray-100 dark:border-slate-800/50 shadow-sm shrink-0">
                                {([
                                    { id: 'all',  label: 'All',   Icon: Layers,    count: chatCounts.all,  unread: chatUnreadCounts.all },
                                    { id: 'job',  label: 'Jobs',  Icon: Briefcase, count: chatCounts.job,  unread: chatUnreadCounts.job },
                                    { id: 'room', label: 'Rooms', Icon: Home,      count: chatCounts.room, unread: chatUnreadCounts.room },
                                ] as const).map(({ id, label, Icon, count, unread }) => {
                                    const active = chatFilter === id;
                                    return (
                                        <button
                                            key={id}
                                            onClick={() => setChatFilter(id)}
                                            aria-pressed={active}
                                            className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                                active
                                                    ? 'bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 hover:scale-102 active:scale-98'
                                                    : 'text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5 shrink-0" />
                                            <span>{label}</span>
                                            {/* One inline badge: rose unread count when there are unread
                                                conversations, otherwise the neutral total. Inline (not an
                                                absolute pip) so it never overlaps adjacent pills on mobile. */}
                                            <span className={`text-[9px] min-w-[16px] text-center px-1.5 py-0.5 rounded-full font-black tabular-nums ${
                                                unread > 0
                                                    ? (active ? 'bg-white text-indigo-600' : 'bg-rose-500 text-white')
                                                    : (active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400')
                                            }`}>{unread > 0 ? (unread > 9 ? '9+' : unread) : count}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Chat list */}
                        {filteredChats.length === 0 ? (
                            <div className="bg-slate-50/30 dark:bg-slate-950/20 rounded-2xl border border-gray-100 dark:border-slate-800/60 p-10 text-center">
                                <Search className="w-10 h-10 text-gray-300 dark:text-slate-700 mx-auto mb-3" />
                                <h3 className="text-base font-black text-gray-900 dark:text-slate-100 mb-1">
                                    {chatSearch.trim() ? 'No conversations match' : `No ${chatFilter === 'all' ? '' : chatFilter + ' '}conversations`}
                                </h3>
                                <p className="text-xs text-gray-500 dark:text-slate-400 font-bold">
                                    {chatSearch.trim() ? 'Try a different keyword or clear the search.' : 'Try switching filters above.'}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {filteredChats.map(chat => {
                                    const unread = isChatUnread(chat);
                                    const isJob = chat.room_name?.startsWith('job_');
                                    const fromMe = chat.sender && profile?.display_name && chat.sender === profile.display_name;
                                    const senderName = fromMe ? 'You' : chat.sender;
                                    const previewRaw = chat.last_message || 'Start chatting…';
                                    const preview = previewRaw.startsWith('[INQUIRY_CARD]') ? 'Sent an inquiry' : previewRaw;

                                    return (
                                        <Link
                                            key={chat.room_name}
                                            href={`/chat/${slugify(chat.title)}--${chat.room_name}?from=messages`}
                                            className={`group relative flex items-center gap-4 p-4 rounded-2xl border transition-all duration-200 ${
                                                unread
                                                    ? 'bg-gradient-to-r from-indigo-50/40 to-transparent dark:from-indigo-950/20 dark:to-transparent border-indigo-200 dark:border-indigo-500/40 shadow-md shadow-indigo-500/5 ring-1 ring-indigo-400/10'
                                                    : 'bg-slate-50/30 dark:bg-slate-950/30 border-gray-100/80 dark:border-slate-800/80 shadow-sm hover:shadow-md hover:border-gray-300 dark:hover:border-slate-700 hover:bg-slate-50/60 dark:hover:bg-slate-950/50'
                                            } hover:-translate-y-0.5`}
                                        >
                                            {/* Left accent bar for unread - now correctly positioned within a relative container */}
                                            {unread && (
                                                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 rounded-r-full bg-indigo-500 dark:bg-indigo-400" />
                                            )}

                                            <ChatAvatar title={chat.title} isJob={isJob} unread={unread} />

                                            <div className="flex-1 min-w-0">
                                                {/* Top row: type badge + title + time */}
                                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                                        <span className={`text-[9px] uppercase tracking-widest font-black px-2 py-0.5 rounded-full shrink-0 ${
                                                            isJob
                                                                ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                                                                : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                                        }`}>{isJob ? 'Job' : 'Room'}</span>
                                                        <h4 className={`text-sm truncate min-w-0 text-gray-900 dark:text-slate-100 ${unread ? 'font-black' : 'font-bold'}`}>
                                                            {chat.title}
                                                        </h4>
                                                    </div>
                                                    <div className="flex items-center gap-1 shrink-0">
                                                        {!unread && <Clock className="w-3 h-3 text-gray-300 dark:text-slate-600" />}
                                                        <span className={`text-[10px] font-bold tabular-nums ${unread ? 'text-indigo-500 dark:text-indigo-400 font-extrabold' : 'text-gray-400 dark:text-slate-500'}`}>
                                                            {formatTime(chat.last_message_time)}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Bottom row: sender + preview */}
                                                <p className={`text-xs truncate min-w-0 flex items-center gap-1 ${unread ? 'text-gray-800 dark:text-slate-200' : 'text-gray-500 dark:text-slate-400'}`}>
                                                    {senderName && (
                                                        <span className={`font-black shrink-0 ${fromMe ? 'text-indigo-500 dark:text-indigo-400' : 'text-gray-700 dark:text-slate-300'}`}>
                                                            {senderName}:
                                                        </span>
                                                    )}
                                                    <span className={`truncate ${unread ? 'font-semibold' : 'font-medium'}`}>{preview}</span>
                                                </p>
                                            </div>

                                            {/* Unread dot indicator on far right */}
                                            {unread && (
                                                <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 dark:bg-indigo-400 shrink-0 shadow-sm shadow-indigo-500/40" />
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}

            </div>
        </div>
    );
}
