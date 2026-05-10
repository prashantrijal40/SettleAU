"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    MessageCircle, Briefcase, Home, Layers, Search, X, ChevronLeft
} from 'lucide-react';

export default function MessagesPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<any>({});
    const [chats, setChats] = useState<any[]>([]);
    const [chatVisits, setChatVisits] = useState<Record<string, number>>({});
    const [chatSearch, setChatSearch] = useState('');
    const [chatFilter, setChatFilter] = useState<'all' | 'job' | 'room'>('all');

    const slugify = (text: string) => {
        return text.toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/[-\s]+/g, '-')
            .trim();
    };

    const matchesText = (q: string, ...fields: any[]) => {
        const needle = q.trim().toLowerCase();
        if (!needle) return true;
        return fields.some(f => typeof f === 'string' && f.toLowerCase().includes(needle));
    };

    const isChatUnread = (chat: any) => {
        if (!chat?.last_message_time) return false;
        if (chat.sender && profile.display_name && chat.sender === profile.display_name) return false;
        const visited = chatVisits[chat.room_name] || 0;
        const lastMsg = new Date(chat.last_message_time).getTime();
        return !isNaN(lastMsg) && lastMsg > visited;
    };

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

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            router.push('/login');
            return;
        }
        const headers = { Authorization: `Bearer ${token}` };
        const API = process.env.NEXT_PUBLIC_API_URL;

        const dedupChats = (rows: any[]): any[] => {
            const seen = new Map<string, any>();
            for (const c of rows) {
                if (!c?.room_name) continue;
                const existing = seen.get(c.room_name);
                const newer = !existing
                    || new Date(c.last_message_time || 0).getTime()
                       > new Date(existing.last_message_time || 0).getTime();
                if (newer) seen.set(c.room_name, c);
            }
            return Array.from(seen.values());
        };

        Promise.all([
            axios.get(`${API}/api/profile/`, { headers }).then(r => setProfile(r.data)).catch(() => {}),
            axios.get(`${API}/api/chat/my-chats/`, { headers })
                .then(r => setChats(dedupChats(Array.isArray(r.data) ? r.data : [])))
                .catch(() => {}),
        ]).finally(() => setLoading(false));

        try {
            const raw = localStorage.getItem('settleau_chat_visits');
            if (raw) setChatVisits(JSON.parse(raw));
        } catch {}
    }, [router]);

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

    const filteredChats = chats.filter(c =>
        (chatFilter === 'all' || c.room_name?.startsWith(`${chatFilter}_`)) &&
        matchesText(chatSearch, c.title, c.last_message)
    );

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400 font-bold">Loading messages...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-12 px-4 font-sans">
            <div className="max-w-5xl mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <button
                        onClick={() => router.back()}
                        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                    >
                        <ChevronLeft className="w-4 h-4" /> Back
                    </button>
                </div>

                <div className="flex items-center gap-3 mb-6 md:mb-8">
                    <span className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                        <MessageCircle className="w-5 h-5" />
                    </span>
                    <div>
                        <h1 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100">Messages</h1>
                        <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Conversations from your applications and inquiries.</p>
                    </div>
                </div>

                {chats.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-10 md:p-16 text-center shadow-sm">
                        <MessageCircle className="w-14 h-14 md:w-16 md:h-16 text-indigo-200 dark:text-indigo-500/30 mx-auto mb-4" />
                        <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No conversations yet</h3>
                        <p className="text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto">Start chatting with sellers or job posters to see your messages here.</p>
                    </div>
                ) : (
                    <>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4 md:mb-6">
                            <div className="relative flex-1 min-w-0 sm:max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                <input
                                    type="text"
                                    value={chatSearch}
                                    onChange={e => setChatSearch(e.target.value)}
                                    placeholder="Search conversations..."
                                    className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                />
                                {chatSearch && (
                                    <button type="button" onClick={() => setChatSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 sm:gap-2 sm:ml-auto bg-white dark:bg-slate-900 p-1.5 sm:p-2 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                {[
                                    { id: 'all',  label: 'All',   Icon: Layers,    count: chatCounts.all,  unread: chatUnreadCounts.all },
                                    { id: 'job',  label: 'Jobs',  Icon: Briefcase, count: chatCounts.job,  unread: chatUnreadCounts.job },
                                    { id: 'room', label: 'Rooms', Icon: Home,      count: chatCounts.room, unread: chatUnreadCounts.room },
                                ].map(({ id, label, Icon, count, unread }) => {
                                    const active = chatFilter === id;
                                    return (
                                        <button
                                            key={id}
                                            onClick={() => setChatFilter(id as any)}
                                            aria-pressed={active}
                                            className={`relative flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-sm font-black transition-all min-w-0 ${
                                                active
                                                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20 dark:shadow-none'
                                                    : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                                            <span className="truncate">{label}</span>
                                            <span className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>
                                                {count}
                                            </span>
                                            {unread > 0 && (
                                                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow-md ring-2 ring-white dark:ring-slate-900">
                                                    {unread > 9 ? '9+' : unread}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {filteredChats.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                                <MessageCircle className="w-12 h-12 md:w-14 md:h-14 text-indigo-200 dark:text-indigo-500/30 mx-auto mb-3" />
                                <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 mb-1">{chatSearch.trim() ? 'No conversations match your search' : `No ${chatFilter === 'all' ? '' : chatFilter + ' '}conversations`}</h3>
                                <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">{chatSearch.trim() ? 'Try a different keyword or clear the search.' : 'Try switching filters above.'}</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 md:gap-4">
                                {filteredChats.map(chat => {
                                    const unread = isChatUnread(chat);
                                    const isJob = chat.room_name?.startsWith('job_');
                                    const fromMe = chat.sender && profile.display_name && chat.sender === profile.display_name;
                                    return (
                                        <Link
                                            key={chat.room_name}
                                            href={`/chat/${slugify(chat.title)}--${chat.room_name}?from=messages`}
                                            className={`bg-white dark:bg-slate-900 p-3.5 md:p-4 rounded-2xl border transition-all flex items-center gap-3 md:gap-4 group min-w-0 ${
                                                unread
                                                    ? 'border-indigo-200 dark:border-indigo-500/30 shadow-md ring-1 ring-indigo-500/10'
                                                    : 'border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md'
                                            }`}
                                        >
                                            <div className={`relative w-11 h-11 md:w-12 md:h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                                                isJob
                                                    ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                                                    : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                                            }`}>
                                                {isJob ? <Briefcase className="w-5 h-5" /> : <Home className="w-5 h-5" />}
                                                {unread && (
                                                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full ring-2 ring-white dark:ring-slate-900" aria-label="Unread" />
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                                                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                                        <span className={`text-[9px] md:text-[10px] uppercase tracking-widest font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                                                            isJob
                                                                ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                                                                : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                                        }`}>{isJob ? 'Job' : 'Room'}</span>
                                                        <h4 className={`text-sm md:text-base text-gray-900 dark:text-slate-100 truncate min-w-0 ${unread ? 'font-black' : 'font-bold'}`}>
                                                            {chat.title}
                                                        </h4>
                                                    </div>
                                                    <span className="text-[10px] md:text-xs text-gray-400 dark:text-slate-500 font-bold shrink-0 tabular-nums">
                                                        {timeAgo(chat.last_message_time)}
                                                    </span>
                                                </div>
                                                <p className={`text-xs md:text-sm truncate min-w-0 ${unread ? 'text-gray-800 dark:text-slate-100 font-bold' : 'text-gray-500 dark:text-slate-400 font-medium'}`}>
                                                    {fromMe && <span className="text-indigo-500 dark:text-indigo-400 mr-1 font-black">You:</span>}
                                                    {chat.last_message || 'Start chatting'}
                                                </p>
                                            </div>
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
