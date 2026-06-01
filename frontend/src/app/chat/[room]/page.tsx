"use client";
import { Suspense, useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { mutate } from 'swr';
import { ChevronLeft, Send, MoreVertical, MessageSquare, ExternalLink, Trash2, Flag, Paperclip, Smile, X, Loader2, Heart, Edit2, Trash, MoreHorizontal, Check, CheckCheck, User as UserIcon, Lock, Mail, Briefcase, Home, ShoppingBag, Car, Wrench, Calendar, Inbox } from 'lucide-react';
import { useConfirm } from '../../../context/ConfirmContext';
import { safeBack } from '../../../components/BackNavigation';
import EmojiPicker from 'emoji-picker-react';

type LinkPreview = {
    url: string;
    title?: string;
    description?: string;
    image?: string;
    site_name?: string;
};

type ChatMessage = {
    id?: number;
    sender: string;
    sender_id?: number;
    sender_picture?: string | null;
    message: string;
    timestamp?: string;
    attachment?: string;
    is_edited?: boolean;
    is_deleted?: boolean;
    likes_count?: number;
    liked_by_users?: number[];
    delivered_at?: string | null;
    read_at?: string | null;
    link_preview?: LinkPreview | null;
};

const GROUPING_WINDOW_MS = 2 * 60 * 1000; // 2 minutes

const getAvatarGradient = (name: string) => {
    const colors = [
        'from-pink-500 to-rose-500 shadow-rose-500/20 text-white dark:shadow-rose-950/30',
        'from-violet-500 to-indigo-500 shadow-indigo-500/20 text-white dark:shadow-indigo-950/30',
        'from-blue-500 to-cyan-500 shadow-blue-500/20 text-white dark:shadow-blue-950/30',
        'from-teal-500 to-emerald-500 shadow-emerald-500/20 text-white dark:shadow-emerald-950/30',
        'from-amber-500 to-orange-500 shadow-orange-500/20 text-white dark:shadow-orange-950/30',
        'from-fuchsia-500 to-pink-500 shadow-pink-500/20 text-white dark:shadow-pink-950/30',
    ];
    let hash = 0;
    const cleanName = name || 'User';
    for (let i = 0; i < cleanName.length; i++) {
        hash = cleanName.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
};

const formatMessageTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
        const date = new Date(isoString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
        return '';
    }
};

const formatSeparatorDate = (isoString?: string) => {
    if (!isoString) return '';
    try {
        const date = new Date(isoString);
        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(today.getDate() - 1);

        if (date.toDateString() === today.toDateString()) {
            return 'Today';
        } else if (date.toDateString() === yesterday.toDateString()) {
            return 'Yesterday';
        } else {
            return date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
        }
    } catch {
        return '';
    }
};

const INQUIRY_CARD_PREFIX = '[INQUIRY_CARD]';

type InquiryCardData = {
    sender_name: string;
    listing_title: string;
    listing_type: string;
    contact_email: string;
    contact_phone: string;
    message: string;
};

const parseInquiryCard = (message: string): InquiryCardData | null => {
    if (!message.startsWith(INQUIRY_CARD_PREFIX)) return null;
    try {
        return JSON.parse(message.slice(INQUIRY_CARD_PREFIX.length));
    } catch {
        return null;
    }
};

const INQUIRY_TYPE_META: Record<string, {
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    gradient: string;
    badge: string;
}> = {
    job:     { label: 'Job',     Icon: Briefcase,   gradient: 'from-sky-500 to-blue-600',    badge: 'bg-sky-100 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300' },
    room:    { label: 'Room',    Icon: Home,         gradient: 'from-emerald-500 to-teal-600', badge: 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
    item:    { label: 'Item',    Icon: ShoppingBag,  gradient: 'from-amber-500 to-orange-600', badge: 'bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300' },
    vehicle: { label: 'Vehicle', Icon: Car,          gradient: 'from-rose-500 to-pink-600',    badge: 'bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300' },
    service: { label: 'Service', Icon: Wrench,       gradient: 'from-violet-500 to-purple-600',badge: 'bg-violet-100 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300' },
    event:   { label: 'Event',   Icon: Calendar,     gradient: 'from-indigo-500 to-blue-600',  badge: 'bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300' },
};

function InquiryCardBubble({ data }: { data: InquiryCardData }) {
    const meta = INQUIRY_TYPE_META[data.listing_type] || INQUIRY_TYPE_META.job;
    const TypeIcon = meta.Icon;

    // The card is self-contained (it isn't wrapped in a colored chat bubble), so it
    // always uses a solid surface with theme-aware text — readable in both light and
    // dark mode whether the inquiry was sent or received.
    return (
        <div className="w-full max-w-[340px] sm:max-w-[400px] rounded-2xl overflow-hidden shadow-lg border border-slate-200/60 dark:border-slate-700/60 bg-white dark:bg-slate-900">
            {/* Header */}
            <div className={`px-4 py-3 bg-gradient-to-r ${meta.gradient} flex items-center gap-3`}>
                <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur-sm">
                    <Inbox className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-white/80 uppercase tracking-wider">New Inquiry</p>
                    <p className="text-sm font-bold text-white truncate mt-0.5">
                        from {data.sender_name}
                    </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white backdrop-blur-sm">
                    <TypeIcon className="w-3 h-3" />
                    {meta.label}
                </span>
            </div>

            {/* Listing Title */}
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/60">
                <p className="text-[10px] font-bold uppercase tracking-wider mb-1 text-slate-400 dark:text-slate-500">Regarding</p>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{data.listing_title}</p>
            </div>

            {/* Inquiry Message */}
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/60">
                <p className="text-[10px] font-bold uppercase tracking-wider mb-1.5 text-slate-400 dark:text-slate-500">Message</p>
                <div className="rounded-xl px-3.5 py-2.5 text-sm leading-relaxed bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-700/40">
                    {data.message}
                </div>
            </div>

            {/* Contact Details */}
            {(data.contact_email || data.contact_phone) && (
                <div className="px-4 py-2.5 flex flex-wrap gap-x-4 gap-y-1.5 border-b border-slate-100 dark:border-slate-800/60">
                    {data.contact_email && (
                        <div className="flex items-center gap-1.5">
                            <Mail className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{data.contact_email}</span>
                        </div>
                    )}
                    {data.contact_phone && (
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs text-slate-400 dark:text-slate-500">📱</span>
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{data.contact_phone}</span>
                        </div>
                    )}
                </div>
            )}

            {/* Footer CTA */}
            <div className="px-4 py-2.5">
                <p className="text-[11px] font-semibold text-center text-slate-400 dark:text-slate-500">
                    💬 Reply below to start chatting
                </p>
            </div>
        </div>
    );
}

export default function ChatRoomPage() {
    return (
        <Suspense fallback={<div className="fixed inset-0 bg-gray-50 dark:bg-slate-950" />}>
            <ChatRoom />
        </Suspense>
    );
}

const markChatVisited = (roomName: string) => {
    try {
        const raw = localStorage.getItem('settleau_chat_visits');
        const visits = raw ? JSON.parse(raw) : {};
        visits[roomName] = Date.now();
        localStorage.setItem('settleau_chat_visits', JSON.stringify(visits));
    } catch {}
};

function ChatRoom() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const rawRoom = params.room as string;
    // Extract the technical name from the pretty URL (e.g. "title--room_1_user_3" -> "room_1_user_3")
    const roomName = rawRoom.includes('--') ? rawRoom.split('--').pop()! : rawRoom;
    // Derive a friendly title from the slug prefix so we never flash "room_1_user_1"
    const titleFromSlug = rawRoom.includes('--')
        ? rawRoom.split('--')[0].replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
        : '';
    const fromParam = searchParams.get('from');
    const { showConfirm } = useConfirm();

    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [typingUser, setTypingUser] = useState<{ id: number; name: string } | null>(null);
    const typingClearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastTypingSent = useRef<number>(0);
    const typingStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isWindowFocused = useRef<boolean>(typeof document !== 'undefined' ? document.visibilityState === 'visible' : true);
    const [roomTitle, setRoomTitle] = useState(titleFromSlug);
    const [isTitleLoading, setIsTitleLoading] = useState(!titleFromSlug);
    const [mySenderName, setMySenderName] = useState('User');
    const [myUserId, setMyUserId] = useState<number | null>(null);
    const [myProfilePicture, setMyProfilePicture] = useState<string | null>(null);
    // Tracks the chat history (message list) load — what the message area renders on.
    // Deliberately NOT tied to the profile request: messages should appear as soon as
    // history arrives, without waiting on a separate (and possibly token-refreshing) call.
    const [isHistoryLoading, setIsHistoryLoading] = useState(true);
    // Live refs of identity so the WebSocket onmessage closure (created once per
    // connection) always reads the current values — state set after profile load
    // would otherwise be stale inside that closure, mis-attributing my own messages.
    const myUserIdRef = useRef<number | null>(null);
    const mySenderNameRef = useRef<string>('User');
    useEffect(() => { myUserIdRef.current = myUserId; }, [myUserId]);
    useEffect(() => { mySenderNameRef.current = mySenderName; }, [mySenderName]);
    const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
    const [editingText, setEditingText] = useState('');
    const [activeMenuMessageId, setActiveMenuMessageId] = useState<number | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(true);
    const [actionMessage, setActionMessage] = useState('');
    const [menuOpen, setMenuOpen] = useState(false);
    const [reportToast, setReportToast] = useState('');
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [attachment, setAttachment] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const ws = useRef<WebSocket | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const hasInitialScrolledRef = useRef(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const emojiRef = useRef<HTMLDivElement>(null);

    // Derive listing route from the technical room name (e.g. "job_42_user_5" -> "/listing/job/42")
    const listingRoute = (() => {
        const prefixes = ['job', 'room', 'item', 'vehicle', 'service', 'event'];
        const matchedPrefix = prefixes.find(p => roomName.startsWith(p + '_'));
        if (matchedPrefix) {
            const lastUserIdx = roomName.lastIndexOf('_user_');
            if (lastUserIdx === -1) return null;
            const id = roomName.slice(matchedPrefix.length + 1, lastUserIdx);
            return id ? `/listing/${matchedPrefix}/${id}` : null;
        }
        return null;
    })();

    // Close emoji picker when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (emojiRef.current && !emojiRef.current.contains(event.target as Node)) {
                setShowEmojiPicker(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Close message action menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (target && target.closest('.message-actions-container')) {
                return;
            }
            setActiveMenuMessageId(null);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (!menuOpen) return;
        const onClick = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, [menuOpen]);

    const handleViewListing = () => {
        setMenuOpen(false);
        if (listingRoute) router.push(listingRoute);
    };

    const handleDeleteChat = async () => {
        setMenuOpen(false);
        if (!(await showConfirm({
            title: 'Delete Chat',
            message: 'Delete this entire conversation? This cannot be undone.',
            confirmText: 'Delete',
            type: 'danger'
        }))) return;
        const token = localStorage.getItem('access_token');
        if (!token) { router.push('/login'); return; }
        try {
            await axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/${encodeURIComponent(roomName)}/history/`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            router.push('/messages');
        } catch (err: any) {
            console.error('Failed to delete chat:', err);
            const status = err?.response?.status;
            const apiMsg = err?.response?.data?.error || err?.response?.data?.detail;
            if (status === 401) {
                setActionMessage('Session expired. Please log in again.');
                router.push('/login');
            } else if (status === 403) {
                setActionMessage('You do not have permission to delete this chat.');
            } else if (status === 404 || status === 405) {
                setActionMessage('Delete is not available yet on the server. Please refresh and try again later.');
            } else if (apiMsg) {
                setActionMessage(`Failed to delete: ${apiMsg}`);
            } else {
                setActionMessage('Failed to delete chat. Check your connection and try again.');
            }
        }
    };

    const handleReport = () => {
        setMenuOpen(false);
        setReportToast('Reporting is coming soon — thanks for flagging.');
        setTimeout(() => setReportToast(''), 3500);
    };

    useEffect(() => {
        // Defer past the messages list mount: the list only renders once history has
        // loaded, so we must wait for that before measuring scrollHeight.
        if (isHistoryLoading || !scrollContainerRef.current) return;
        const el = scrollContainerRef.current;
        const initial = !hasInitialScrolledRef.current;
        const id = requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                el.scrollTop = el.scrollHeight;
                hasInitialScrolledRef.current = true;
            });
        });
        // For new messages after the first paint, scroll the sentinel smoothly into view
        if (!initial && bottomRef.current) {
            bottomRef.current.scrollIntoView({ block: 'end', behavior: 'smooth' });
        }
        return () => cancelAnimationFrame(id);
    }, [messages, isHistoryLoading]);

    const connectWebSocket = useCallback(() => {
        // Prevent multiple connections or connecting without token
        const token = localStorage.getItem('access_token');
        if (!token) {
            router.push('/login');
            return;
        }

        if (ws.current?.readyState === WebSocket.OPEN || ws.current?.readyState === WebSocket.CONNECTING) {
            return;
        }

        let wsBase = process.env.NEXT_PUBLIC_WS_URL;
        if (!wsBase && typeof window !== 'undefined') {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            wsBase = `${protocol}//${window.location.host}`;
        } else if (wsBase && wsBase.startsWith('http')) {
            wsBase = wsBase.replace(/^http/, 'ws');
        }

        console.log(`Connecting to WebSocket: ${wsBase}/ws/chat/${roomName}/`);
        setIsConnecting(true);
        setActionMessage("");

        const socket = new WebSocket(`${wsBase}/ws/chat/${roomName}/?token=${token}`);
        ws.current = socket;

        // Connection timeout
        const timeout = setTimeout(() => {
            if (socket === ws.current && socket.readyState !== WebSocket.OPEN) {
                console.error("WebSocket connection timed out");
                setIsConnecting(false);
                setIsConnected(false);
                setActionMessage("Connection timed out. Retrying...");
                socket.close();
            }
        }, 10000);

        socket.onopen = () => {
            if (socket !== ws.current) return;
            console.log("WebSocket Connected");
            setIsConnected(true);
            setIsConnecting(false);
            setActionMessage("");
            clearTimeout(timeout);
        };

        socket.onmessage = (event) => {
            if (socket !== ws.current) return;
            const data = JSON.parse(event.data);
            if (data.error) {
                console.error("Chat error:", data.error);
                setActionMessage(`Error: ${data.error}`);
                if (data.error === 'Authentication required') router.push('/login');
            } else if (data.type === 'message_edited') {
                setMessages(prev => prev.map(m => m.id === data.id ? { ...m, message: data.message, is_edited: true, link_preview: data.link_preview ?? null } : m));
            } else if (data.type === 'message_deleted') {
                setMessages(prev => prev.filter(m => m.id !== data.id));
            } else if (data.type === 'message_liked') {
                setMessages(prev => prev.map(m => m.id === data.id ? { ...m, likes_count: data.likes_count, liked_by_users: data.liked_by_users } : m));
            } else if (data.type === 'typing_indicator') {
                // Ignore my own echo (read live id from the ref, not the stale closure)
                const meId = myUserIdRef.current;
                if (meId != null && Number(data.sender_id) === Number(meId)) return;
                if (data.is_typing) {
                    setTypingUser({ id: data.sender_id, name: data.sender || 'Someone' });
                    if (typingClearTimer.current) clearTimeout(typingClearTimer.current);
                    typingClearTimer.current = setTimeout(() => setTypingUser(null), 5000);
                } else {
                    setTypingUser(null);
                    if (typingClearTimer.current) clearTimeout(typingClearTimer.current);
                }
            } else if (data.type === 'message_receipt') {
                const ids: number[] = data.message_ids || [];
                const state: 'delivered' | 'read' = data.state;
                const ts: string = data.timestamp;
                setMessages(prev => prev.map(m => {
                    if (!m.id || !ids.includes(m.id)) return m;
                    if (state === 'delivered') {
                        return { ...m, delivered_at: m.delivered_at || ts };
                    }
                    return { ...m, delivered_at: m.delivered_at || ts, read_at: m.read_at || ts };
                }));
            } else {
                const msgData = data.type === 'chat_message' ? data : data;
                if (msgData.message || msgData.attachment) {
                    setMessages(prev => {
                        // Match by server id first; otherwise reconcile against a single pending
                        // optimistic bubble (same text + sender, no id yet). Only the FIRST such
                        // optimistic is claimed, so sending identical text twice can't collapse
                        // into one row or spawn a duplicate.
                        const byId = msgData.id != null && prev.some(m => m.id === msgData.id);
                        if (byId) {
                            return prev.map(m => (m.id === msgData.id ? { ...m, ...msgData } : m));
                        }
                        let claimed = false;
                        const next = prev.map(m => {
                            if (!claimed && m.id == null && m.message === msgData.message && m.sender === msgData.sender) {
                                claimed = true;
                                return { ...m, ...msgData };
                            }
                            return m;
                        });
                        if (claimed) return next;
                        return [...prev, { ...msgData, timestamp: msgData.timestamp || new Date().toISOString() }];
                    });
                    markChatVisited(roomName);

                    // Acknowledge delivery / read for messages from the other party.
                    // Read identity from the ref so it's correct even though this closure
                    // was created before the profile finished loading.
                    const meId = myUserIdRef.current;
                    const isFromOther = msgData.sender_id != null && meId != null && Number(msgData.sender_id) !== Number(meId);
                    if (msgData.id && isFromOther) {
                        try {
                            const action = isWindowFocused.current ? 'mark_read' : 'mark_delivered';
                            ws.current?.send(JSON.stringify({ action, message_ids: [msgData.id] }));
                        } catch {}
                    }

                    // The other party sent something — they aren't typing anymore
                    if (isFromOther) {
                        setTypingUser(null);
                        if (typingClearTimer.current) clearTimeout(typingClearTimer.current);
                    }
                }
            }
        };

        socket.onclose = (e) => {
            if (socket !== ws.current) return;
            console.log('Socket closed.', e.reason || "No reason");
            setIsConnected(false);
            setIsConnecting(false);
            clearTimeout(timeout);
            // Only auto-reconnect if it wasn't a clean close and we still have a token
            if (!e.wasClean && localStorage.getItem('access_token')) {
                setActionMessage("Connection lost. Reconnecting...");
                setTimeout(connectWebSocket, 3000);
            }
        };

        socket.onerror = (err) => {
            if (socket !== ws.current) return;
            console.error('Socket error:', err);
            setIsConnected(false);
            setIsConnecting(false);
            // Don't show the scary error overlay if we're just retrying
            setActionMessage("Connection error. Retrying...");
        };
    }, [roomName, router]);

    useEffect(() => {
        const finishTitleLoad = (title?: string) => {
            if (title) setRoomTitle(title);
            setIsTitleLoading(false);
        };
        const prefixes = ['job', 'room', 'item', 'vehicle', 'service', 'event'];
        const matchedPrefix = prefixes.find(p => roomName.startsWith(p + '_'));
        if (matchedPrefix) {
            const lastUserIdx = roomName.lastIndexOf('_user_');
            const id = lastUserIdx !== -1
                ? roomName.slice(matchedPrefix.length + 1, lastUserIdx)
                : roomName.split('_')[1];

            const endpoints: Record<string, string> = {
                job: 'jobs',
                room: 'rooms',
                item: 'items',
                vehicle: 'vehicles',
                service: 'services',
                event: 'events',
            };
            const endpoint = endpoints[matchedPrefix];
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/${endpoint}/${id}/`)
                .then(res => finishTitleLoad(res.data.title))
                .catch(err => { console.error(err); finishTitleLoad(); });
        } else {
            finishTitleLoad();
        }

        const token = localStorage.getItem('access_token');
        if (token) {
            // Identity is encoded in the JWT — read it synchronously so messages align
            // correctly and read receipts can fire without waiting on the profile request.
            try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                if (payload.user_id != null) setMyUserId(payload.user_id);
            } catch {}

            // Refines display name / avatar in the background (not gated on by the UI).
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => {
                    setMySenderName(res.data.display_name);
                    setMyUserId(res.data.id);
                    setMyProfilePicture(res.data.profile_picture || null);
                })
                .catch(() => {
                    try {
                        const payload = JSON.parse(atob(token.split('.')[1]));
                        setMySenderName(`User ${payload.user_id}`);
                    } catch {}
                });

            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/${roomName}/history/`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                setMessages(res.data);
                // Mark this chat as read the moment the user opens it
                markChatVisited(roomName);
            })
            .catch(err => console.error("Failed to fetch chat history:", err))
            .finally(() => setIsHistoryLoading(false));
        } else {
            // Not logged in — don't sit on the skeleton; connectWebSocket() redirects to /login.
            setIsHistoryLoading(false);
        }
    }, [roomName]);

    useEffect(() => {
        // Hide global elements
        const postBtn = document.getElementById('global-post-button');
        const footer = document.getElementById('global-footer');
        if (postBtn) postBtn.style.display = 'none';
        if (footer) footer.style.display = 'none';

        // Lock the page so only the messages list scrolls — the chat shell is fixed.
        const prevHtmlOverflow = document.documentElement.style.overflow;
        const prevBodyOverflow = document.body.style.overflow;
        const prevBodyOverscroll = document.body.style.overscrollBehavior;
        document.documentElement.style.overflow = 'hidden';
        document.body.style.overflow = 'hidden';
        document.body.style.overscrollBehavior = 'none';

        // Connect once history has loaded (not gated on the separate profile call):
        // the history request flows through the axios refresh interceptor, so by now
        // localStorage holds a valid access token. The backend rejects an expired token
        // on the WS handshake, so connecting before that refresh would fail and force a
        // slow reconnect — the exact lag we're eliminating.
        if (!isHistoryLoading) connectWebSocket();

        return () => {
            if (postBtn) postBtn.style.display = 'flex';
            if (footer) footer.style.display = 'block';
            document.documentElement.style.overflow = prevHtmlOverflow;
            document.body.style.overflow = prevBodyOverflow;
            document.body.style.overscrollBehavior = prevBodyOverscroll;
            if (ws.current) {
                const socket = ws.current;
                ws.current = null;
                socket.onclose = null;
                socket.onerror = null;
                socket.close();
            }
        };
    }, [connectWebSocket, isHistoryLoading]);

    // Track whether the chat window is focused, so we can mark messages as read.
    useEffect(() => {
        const onVisibility = () => {
            isWindowFocused.current = document.visibilityState === 'visible' && document.hasFocus();
            if (isWindowFocused.current) flushReadReceipts();
        };
        const onFocus = () => { isWindowFocused.current = true; flushReadReceipts(); };
        const onBlur = () => { isWindowFocused.current = false; };
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('focus', onFocus);
        window.addEventListener('blur', onBlur);
        return () => {
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('focus', onFocus);
            window.removeEventListener('blur', onBlur);
        };
        // flushReadReceipts is stable via useCallback below
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [myUserId]);

    const flushReadReceipts = useCallback(() => {
        if (!myUserId || !ws.current || ws.current.readyState !== WebSocket.OPEN) return;
        const unreadIds = messages
            .filter(m => m.id && m.sender_id && m.sender_id !== myUserId && !m.read_at)
            .map(m => m.id as number);
        if (unreadIds.length === 0) return;
        ws.current.send(JSON.stringify({ action: 'mark_read', message_ids: unreadIds }));
        // Refresh the chat list shortly after so the unread badge clears immediately
        // (give the server a moment to persist read_at before revalidating).
        setTimeout(() => { mutate('/api/chat/my-chats/'); }, 800);
    }, [messages, myUserId]);

    // Send read receipts whenever the message list changes, the window regains focus,
    // or the socket finishes connecting. The last case is essential: on reload the
    // socket often opens *after* history + identity are ready, and flushReadReceipts
    // bails while the socket isn't OPEN — so without re-running on connect, messages
    // loaded from history would never get marked read (stale unread badge + no "seen").
    useEffect(() => {
        if (!isWindowFocused.current) return;
        flushReadReceipts();
    }, [flushReadReceipts, isConnected]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setAttachment(e.target.files[0]);
        }
    };

    const handleLikeMessage = (msgId: number) => {
        if (ws.current && ws.current.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                action: 'like_message',
                message_id: msgId
            }));
        }
    };

    const handleEditMessage = (msgId: number, text: string) => {
        if (!text.trim()) return;
        if (ws.current && ws.current.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                action: 'edit_message',
                message_id: msgId,
                message: text.trim()
            }));
            setEditingMessageId(null);
            setEditingText('');
        }
    };

    const handleDeleteMessage = async (msgId: number) => {
        if (!(await showConfirm({
            title: 'Delete Message',
            message: 'Are you sure you want to delete this message? This cannot be undone.',
            confirmText: 'Delete',
            type: 'danger'
        }))) return;

        if (ws.current && ws.current.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                action: 'delete_message',
                message_id: msgId
            }));
        }
    };

    const sendTypingSignal = useCallback((isTyping: boolean) => {
        if (!ws.current || ws.current.readyState !== WebSocket.OPEN) return;
        try {
            ws.current.send(JSON.stringify({
                action: 'typing',
                is_typing: isTyping,
                sender: mySenderName,
            }));
        } catch {}
    }, [mySenderName]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInput(e.target.value);
        // Throttle "typing: true" pings to one every ~3s, and queue a "typing: false" after 4s of inactivity.
        const now = Date.now();
        if (now - lastTypingSent.current > 3000) {
            sendTypingSignal(true);
            lastTypingSent.current = now;
        }
        if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
        typingStopTimer.current = setTimeout(() => {
            sendTypingSignal(false);
            lastTypingSent.current = 0;
        }, 4000);
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!input.trim() && !attachment) return;
        
        if (attachment) {
            // Upload via REST API
            setIsUploading(true);
            const fd = new FormData();
            fd.append('message', input.trim());
            fd.append('attachment', attachment);
            
            const token = localStorage.getItem('access_token');
            try {
                const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/${roomName}/upload/`, fd, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'multipart/form-data'
                    }
                });
                setInput('');
                setAttachment(null);
                if (fileRef.current) fileRef.current.value = '';
                // Message will be received via WebSocket, but we can also optimistically update
                // Or just rely on the WebSocket broadcast to avoid duplicates.
            } catch (err: any) {
                console.error('Upload failed', err);
                setActionMessage('Failed to send image.');
            } finally {
                setIsUploading(false);
            }
        } else if (ws.current && ws.current.readyState === WebSocket.OPEN) {
            const newMessage = {
                'action': 'send_message',
                'message': input,
                'sender': mySenderName
            };
            ws.current.send(JSON.stringify(newMessage));
            // Optimistic bubble — carry my sender_id + timestamp so it renders on the
            // right immediately and stays mine after the server echo merges in.
            setMessages(prev => [...prev, {
                message: input,
                sender: mySenderName,
                sender_id: myUserId ?? undefined,
                timestamp: new Date().toISOString(),
            }]);
            setInput('');
            markChatVisited(roomName);
            // Stop the typing indicator on the other side
            if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
            sendTypingSignal(false);
            lastTypingSent.current = 0;
        } else {
            console.warn("Cannot send: Socket state is", ws.current?.readyState);
            if (ws.current?.readyState !== WebSocket.CONNECTING) {
                connectWebSocket();
            }
        }
    };

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    };

    return (
        <div className="fixed inset-x-0 top-16 md:top-20 bottom-0 bg-gray-50 dark:bg-slate-950 flex flex-col items-center md:py-6 md:px-4 overflow-hidden z-30">
            {reportToast && (
                <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-amber-500/95 text-white px-5 py-3 rounded-2xl shadow-2xl text-sm font-semibold animate-in fade-in slide-in-from-top-2 duration-200">
                    {reportToast}
                </div>
            )}
            <div className="w-full max-w-4xl bg-white/95 dark:bg-slate-900/90 md:rounded-3xl border border-gray-100 dark:border-slate-800/80 shadow-2xl overflow-hidden flex flex-col flex-1 min-h-0 md:flex-none md:h-[85vh]">
                
                {/* Modern Header */}
                <div className="p-4 md:p-6 bg-white/90 dark:bg-slate-900/90 border-b border-gray-100/85 dark:border-slate-800/80 backdrop-blur-md flex items-center justify-between gap-3 z-10">
                    <div className="flex items-center gap-2 md:gap-4 min-w-0 flex-1">
                        <button 
                            onClick={() => {
                                if (fromParam === 'messages') {
                                    router.push('/messages');
                                } else {
                                    safeBack(router, '/messages');
                                }
                            }}
                            className="p-2.5 md:p-3 bg-gray-50/80 dark:bg-slate-800/60 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-slate-300 rounded-xl md:rounded-2xl transition-all active:scale-95 border border-gray-100 dark:border-slate-800/40 shrink-0"
                        >
                            <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" />
                        </button>
                        <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-tr from-indigo-500 to-violet-500 rounded-xl md:rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20 dark:shadow-indigo-950/40 shrink-0">
                                <MessageSquare className="w-5 h-5 md:w-6 md:h-6 text-white" />
                            </div>
                            <div className="min-w-0 flex-1">
                                {isTitleLoading && !roomTitle ? (
                                    <div className="h-4 md:h-5 w-32 md:w-48 bg-gray-200 dark:bg-slate-800 rounded-md animate-pulse" />
                                ) : (
                                    <div className="flex items-center gap-2 min-w-0">
                                        <h2 className="text-base md:text-xl font-black text-gray-900 dark:text-slate-100 leading-tight truncate">{roomTitle || 'Chat'}</h2>
                                        {listingRoute && (
                                            <button
                                                onClick={handleViewListing}
                                                className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/30 rounded-full hover:bg-indigo-100 dark:hover:bg-indigo-950/60 active:scale-95 transition-all"
                                                title="View original ad listing"
                                            >
                                                <ExternalLink className="w-3 h-3" />
                                                <span>View Ad</span>
                                            </button>
                                        )}
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5 min-w-0 mt-0.5">
                                    <div className="relative flex h-2 w-2 shrink-0">
                                        {isConnected && (
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        )}
                                        <span className={`relative inline-flex rounded-full h-2 w-2 ${
                                            isConnected ? 'bg-emerald-500' : 
                                            (actionMessage.includes('Error') || actionMessage.includes('timed out')) ? 'bg-rose-500' : 'bg-amber-500'
                                        }`} />
                                    </div>
                                    <span className={`text-[8px] md:text-[10px] font-bold min-w-0 ${
                                        isConnected ? 'text-emerald-500' : 
                                        (actionMessage.includes('Error') || actionMessage.includes('timed out')) ? 'text-rose-500' : 'text-amber-500'
                                    } uppercase tracking-wider truncate`}>
                                        {actionMessage || (isConnected ? 'Connected' : isConnecting ? 'Connecting...' : 'Disconnected')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="relative" ref={menuRef}>
                        <button
                            type="button"
                            onClick={() => setMenuOpen(o => !o)}
                            aria-haspopup="true"
                            aria-expanded={menuOpen}
                            className="p-2.5 md:p-3 bg-gray-50/80 dark:bg-slate-800/60 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-400 dark:text-slate-500 rounded-xl md:rounded-2xl transition-all border border-gray-100 dark:border-slate-800/40"
                        >
                            <MoreVertical className="w-4 h-4 md:w-5 md:h-5" />
                        </button>
                        {menuOpen && (
                            <div
                                role="menu"
                                className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-xl py-2 z-20 origin-top-right animate-in fade-in slide-in-from-top-1 duration-150"
                            >
                                <button
                                    role="menuitem"
                                    type="button"
                                    onClick={handleViewListing}
                                    disabled={!listingRoute}
                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                >
                                    <ExternalLink className="w-4 h-4 text-indigo-500" /> View Listing
                                </button>
                                <button
                                    role="menuitem"
                                    type="button"
                                    onClick={handleReport}
                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
                                >
                                    <Flag className="w-4 h-4 text-amber-500" /> Report
                                </button>
                                <div className="my-1 border-t border-gray-100 dark:border-slate-700" />
                                <button
                                    role="menuitem"
                                    type="button"
                                    onClick={handleDeleteChat}
                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                >
                                    <Trash2 className="w-4 h-4" /> Delete Chat
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Messages Feed */}
                <div
                    ref={scrollContainerRef}
                    className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 md:space-y-6 bg-slate-50/45 dark:bg-slate-950/40"
                >
                    {isHistoryLoading ? (
                        <div className="h-full flex flex-col justify-center space-y-6 py-4">
                            {[1, 2, 3, 4].map((i) => {
                                const isEven = i % 2 === 0;
                                return (
                                    <div key={i} className={`flex ${isEven ? 'justify-end' : 'justify-start'} animate-pulse`}>
                                        <div className={`flex max-w-[70%] ${isEven ? 'flex-row-reverse' : 'flex-row'} items-end gap-3`}>
                                            <div className="w-8 h-8 rounded-xl bg-gray-200 dark:bg-slate-800 shrink-0" />
                                            <div className={`flex flex-col ${isEven ? 'items-end' : 'items-start'} gap-1.5`}>
                                                <div className={`h-10 w-48 bg-gray-200 dark:bg-slate-800 rounded-2xl ${isEven ? 'rounded-tr-sm' : 'rounded-tl-sm'}`} />
                                                <div className="h-2.5 w-16 bg-gray-200 dark:bg-slate-800 rounded-full" />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                            <div className="relative mb-6">
                                <div className="absolute inset-0 bg-indigo-500/25 rounded-full blur-3xl animate-pulse" />
                                <div className="relative w-20 h-20 bg-gradient-to-tr from-indigo-500 to-violet-500 rounded-3xl flex items-center justify-center shadow-xl shadow-indigo-500/30 animate-bounce duration-[2000ms]">
                                    <MessageSquare className="w-10 h-10 text-white animate-pulse" />
                                </div>
                            </div>
                            <h3 className="text-lg font-black text-gray-900 dark:text-slate-100 mb-2">No messages yet</h3>
                            <p className="text-sm font-semibold text-gray-500 dark:text-slate-400 max-w-sm leading-relaxed">
                                Start the conversation below! Say hi to discuss the listing details, ask questions, or negotiate terms.
                            </p>
                        </div>
                    ) : (
                        // eslint-disable-next-line react-hooks/refs -- myUserIdRef/mySenderNameRef are read only in the WS onmessage handler and the sync effects, never in this render; the compiler over-attributes them to this large callback.
                        messages.map((msg, idx) => {
                            // Prefer id-based attribution (robust to display-name changes / duplicate names),
                            // coercing both sides to Number so a string/number mismatch can't flip the side.
                            // Fall back to name only when we truly have no ids to compare.
                            const isMe = (msg.sender_id != null && myUserId != null)
                                ? Number(msg.sender_id) === Number(myUserId)
                                : (msg.sender === mySenderName);
                            const showSeparator = idx === 0 || (msg.timestamp && messages[idx - 1].timestamp && formatSeparatorDate(msg.timestamp) !== formatSeparatorDate(messages[idx - 1].timestamp));
                            const separatorDate = msg.timestamp ? formatSeparatorDate(msg.timestamp) : 'Today';
                            const avatarGrad = getAvatarGradient(msg.sender);
                            // Picture from the server, falling back to my local picture when the
                            // message is an optimistic update of my own send (server hasn't echoed back yet).
                            const pictureUrl = msg.sender_picture || (isMe ? myProfilePicture : null);

                            // Smart grouping: collapse avatar/name when the previous bubble
                            // is from the same sender within GROUPING_WINDOW_MS (2 min).
                            const prev = idx > 0 ? messages[idx - 1] : null;
                            const sameSenderAsPrev = !!prev && !showSeparator && (
                                (prev.sender_id && msg.sender_id && prev.sender_id === msg.sender_id) ||
                                (!prev.sender_id && !msg.sender_id && prev.sender === msg.sender)
                            );
                            const withinWindow = !!(prev && prev.timestamp && msg.timestamp &&
                                (new Date(msg.timestamp).getTime() - new Date(prev.timestamp).getTime()) < GROUPING_WINDOW_MS);
                            const isGroupedWithPrev = sameSenderAsPrev && withinWindow;

                            return (
                                <div key={msg.id ?? `tmp-${idx}`} className={`flex flex-col ${isGroupedWithPrev ? '-mt-3 md:-mt-4' : ''}`}>
                                    {showSeparator && (
                                        <div className="flex items-center justify-center my-6">
                                            <div className="h-[1px] bg-gray-100 dark:bg-slate-800/85 flex-1" />
                                            <span className="mx-4 px-3 py-1 rounded-full bg-gray-100 dark:bg-slate-800/80 text-[10px] font-black text-gray-500 dark:text-slate-400 uppercase tracking-wider shadow-sm border border-gray-200/20 dark:border-slate-700/30">
                                                {separatorDate}
                                            </span>
                                            <div className="h-[1px] bg-gray-100 dark:bg-slate-800/85 flex-1" />
                                        </div>
                                    )}
                                    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                                        <div className={`flex max-w-[90%] md:max-w-[70%] ${isMe ? 'flex-row-reverse' : 'flex-row'} items-end gap-2 md:gap-3 relative group`}>

                                            {/* Avatar — only rendered for the recipient, hidden/spaced when grouped */}
                                            {!isMe && (
                                                isGroupedWithPrev ? (
                                                    <div className="w-8 h-8 shrink-0" aria-hidden="true" />
                                                ) : pictureUrl ? (
                                                    <img
                                                        src={pictureUrl}
                                                        alt={msg.sender}
                                                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                                                        className="w-8 h-8 rounded-xl object-cover shrink-0 shadow-md bg-gray-100 dark:bg-slate-800"
                                                    />
                                                ) : (
                                                    <div
                                                        className={`relative w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-extrabold shrink-0 shadow-md bg-gradient-to-br ${avatarGrad}`}
                                                        title={msg.sender}
                                                    >
                                                        {getInitials(msg.sender) ? (
                                                            <span className="text-white relative">{getInitials(msg.sender)}</span>
                                                        ) : (
                                                            <UserIcon className="w-4 h-4 text-white" strokeWidth={2} aria-hidden="true" />
                                                        )}
                                                    </div>
                                                )
                                            )}

                                            {/* Bubble */}
                                            <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} relative`}>
                                                
                                                {/* Hover Action / Three-Dot Trigger */}
                                                {msg.id && (
                                                    <div className={`absolute top-1/2 -translate-y-1/2 message-actions-container z-20 ${
                                                        isMe ? 'right-full mr-2' : 'left-full ml-2'
                                                    }`}>
                                                        <button
                                                            onClick={() => {
                                                                setActiveMenuMessageId(prev => prev === msg.id ? null : msg.id!);
                                                            }}
                                                            className="p-1.5 text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-all shrink-0 cursor-pointer"
                                                            title="Message Actions"
                                                        >
                                                            <MoreHorizontal className="w-4 h-4" />
                                                        </button>
                                                        
                                                        {/* Dropdown Menu */}
                                                        {activeMenuMessageId === msg.id && (
                                                            <div
                                                                className={`absolute bottom-full mb-1 bg-white/95 dark:bg-slate-900/95 border border-slate-200/50 dark:border-slate-800 rounded-2xl shadow-2xl py-1.5 z-30 min-w-[130px] backdrop-blur-md origin-bottom animate-in fade-in zoom-in-95 duration-100 ${
                                                                    isMe ? 'left-0' : 'right-0'
                                                                }`}
                                                                onClick={(e) => e.stopPropagation()}
                                                            >
                                                                {/* Like Option */}
                                                                <button
                                                                    onClick={() => {
                                                                        handleLikeMessage(msg.id!);
                                                                        setActiveMenuMessageId(null);
                                                                    }}
                                                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left"
                                                                >
                                                                    <Heart className={`w-3.5 h-3.5 transition-all active:scale-125 ${msg.liked_by_users?.includes(myUserId || 0) ? 'text-rose-500 fill-rose-500' : 'text-slate-400'}`} />
                                                                    {msg.liked_by_users?.includes(myUserId || 0) ? 'Unlike' : 'Like'}
                                                                </button>

                                                                {/* Edit Option */}
                                                                {isMe && (
                                                                    <button
                                                                        onClick={() => {
                                                                            setEditingMessageId(msg.id!);
                                                                            setEditingText(msg.message);
                                                                            setActiveMenuMessageId(null);
                                                                        }}
                                                                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left"
                                                                    >
                                                                        <Edit2 className="w-3.5 h-3.5 text-indigo-500" />
                                                                        Edit
                                                                    </button>
                                                                )}

                                                                {/* Delete Option */}
                                                                {isMe && (
                                                                    <button
                                                                        onClick={() => {
                                                                            setActiveMenuMessageId(null);
                                                                            handleDeleteMessage(msg.id!);
                                                                        }}
                                                                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-955/40 transition-colors cursor-pointer text-left"
                                                                    >
                                                                        <Trash className="w-3.5 h-3.5 text-rose-500" />
                                                                        Delete
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {editingMessageId === msg.id ? (
                                                    /* Inline Editing Form */
                                                    <div className="flex flex-col gap-2 p-2 bg-white dark:bg-slate-900 border border-indigo-500/50 dark:border-indigo-500/40 rounded-2xl shadow-md min-w-[200px]">
                                                        <textarea
                                                            value={editingText}
                                                            onChange={e => setEditingText(e.target.value)}
                                                            className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm outline-none focus:border-indigo-500 text-gray-800 dark:text-slate-100 font-medium resize-none"
                                                            rows={2}
                                                            onKeyDown={e => {
                                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                                    e.preventDefault();
                                                                    handleEditMessage(msg.id!, editingText);
                                                                } else if (e.key === 'Escape') {
                                                                    setEditingMessageId(null);
                                                                }
                                                            }}
                                                            autoFocus
                                                        />
                                                        <div className="flex justify-end gap-1.5">
                                                            <button
                                                                onClick={() => setEditingMessageId(null)}
                                                                className="px-2.5 py-1 text-xs font-semibold text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-800 rounded-lg transition-all"
                                                            >
                                                                Cancel
                                                            </button>
                                                            <button
                                                                onClick={() => handleEditMessage(msg.id!, editingText)}
                                                                className="px-2.5 py-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-all shadow-sm"
                                                            >
                                                                Save
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (() => {
                                                    const isInquiryCard = msg.message.startsWith('[INQUIRY_CARD]');
                                                    return (
                                                    /* Text / Image Bubble */
                                                    <div className={isInquiryCard
                                                        ? 'relative'
                                                        : `px-4 rounded-2xl shadow-sm font-medium leading-relaxed text-sm md:text-base break-words relative ${
                                                        msg.likes_count && msg.likes_count > 0
                                                        ? 'pt-2.5 pb-4.5 md:pt-3 md:pb-5'
                                                        : 'py-2.5 md:py-3'
                                                    } ${
                                                        isMe
                                                        ? `bg-gradient-to-br from-indigo-500 to-violet-500 text-white ${isGroupedWithPrev ? '' : 'rounded-tr-sm'}`
                                                        : `bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/85 text-slate-800 dark:text-slate-100 ${isGroupedWithPrev ? '' : 'rounded-tl-sm'}`
                                                    }`}>
                                                        {msg.attachment && (
                                                            <a href={msg.attachment} target="_blank" rel="noopener noreferrer">
                                                                <img
                                                                    src={msg.attachment}
                                                                    alt="Attachment"
                                                                    className="max-w-[200px] sm:max-w-[300px] rounded-lg mb-2 cursor-zoom-in hover:opacity-90 transition-opacity border border-white/20"
                                                                />
                                                            </a>
                                                        )}
                                                        {(() => {
                                                            const inquiryData = parseInquiryCard(msg.message);
                                                            if (inquiryData) {
                                                                return <InquiryCardBubble data={inquiryData} />;
                                                            }
                                                            return <span>{msg.message}</span>;
                                                        })()}

                                                        {msg.link_preview && msg.link_preview.url && (
                                                            <a
                                                                href={msg.link_preview.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className={`mt-2.5 block overflow-hidden rounded-xl border transition-all hover:opacity-95 ${
                                                                    isMe
                                                                    ? 'bg-white/10 border-white/20 hover:bg-white/15'
                                                                    : 'bg-slate-50 dark:bg-slate-950/40 border-gray-100 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-950/60'
                                                                }`}
                                                            >
                                                                {msg.link_preview.image && (
                                                                    <img
                                                                        src={msg.link_preview.image}
                                                                        alt=""
                                                                        loading="lazy"
                                                                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                                                                        className="w-full h-32 sm:h-40 object-cover"
                                                                    />
                                                                )}
                                                                <div className="px-3 py-2">
                                                                    {msg.link_preview.site_name && (
                                                                        <div className={`text-[10px] font-black uppercase tracking-wider truncate ${isMe ? 'text-white/70' : 'text-gray-400 dark:text-slate-500'}`}>
                                                                            {msg.link_preview.site_name}
                                                                        </div>
                                                                    )}
                                                                    {msg.link_preview.title && (
                                                                        <div className={`text-xs sm:text-sm font-bold leading-tight line-clamp-2 ${isMe ? 'text-white' : 'text-gray-900 dark:text-slate-100'}`}>
                                                                            {msg.link_preview.title}
                                                                        </div>
                                                                    )}
                                                                    {msg.link_preview.description && (
                                                                        <div className={`mt-1 text-[11px] sm:text-xs font-medium leading-snug line-clamp-2 ${isMe ? 'text-white/80' : 'text-gray-500 dark:text-slate-400'}`}>
                                                                            {msg.link_preview.description}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </a>
                                                        )}

                                                        {/* Likes Badge Overlay */}
                                                        {msg.likes_count && msg.likes_count > 0 ? (
                                                            <button
                                                                onClick={() => handleLikeMessage(msg.id!)}
                                                                className={`absolute bottom-[-10px] flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9px] font-black shadow-sm transition-all scale-95 active:scale-90 z-10 ${
                                                                    isMe ? 'left-3' : 'right-3'
                                                                } ${
                                                                    msg.liked_by_users?.includes(myUserId || 0)
                                                                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/40'
                                                                    : 'bg-white dark:bg-slate-800 text-gray-500 dark:text-slate-400 border-gray-100 dark:border-slate-700'
                                                                }`}
                                                            >
                                                                ❤️ {msg.likes_count}
                                                            </button>
                                                        ) : null}
                                                    </div>
                                                    );
                                                })()}

                                                {/* Message Info footer — hidden while grouped, revealed on hover for a clean stream */}
                                                <div
                                                    className={`flex items-center gap-1.5 transition-all ${
                                                        msg.likes_count && msg.likes_count > 0 ? 'mt-3.5' : 'mt-1'
                                                    } ${
                                                        isGroupedWithPrev ? `h-0 opacity-0 group-hover:h-auto group-hover:opacity-100 ${msg.likes_count && msg.likes_count > 0 ? 'group-hover:mt-3.5' : 'group-hover:mt-1'}` : ''
                                                    }`}
                                                >
                                                    {!isGroupedWithPrev && (
                                                        <span className="text-[9px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-tighter">
                                                            {isMe ? 'You' : msg.sender}
                                                        </span>
                                                    )}
                                                    {msg.timestamp && (
                                                        <>
                                                            {!isGroupedWithPrev && (
                                                                <span className="text-[9px] text-gray-300 dark:text-slate-700 font-bold">&bull;</span>
                                                            )}
                                                            <span className="text-[9px] font-semibold text-gray-400 dark:text-slate-500">
                                                                {formatMessageTime(msg.timestamp)}
                                                            </span>
                                                        </>
                                                    )}
                                                    {msg.is_edited && (
                                                        <>
                                                            <span className="text-[9px] text-gray-300 dark:text-slate-700 font-bold">&bull;</span>
                                                            <span className="text-[9px] font-bold text-indigo-500 dark:text-indigo-400 italic">
                                                                Edited
                                                            </span>
                                                        </>
                                                    )}
                                                    {/* Delivery ticks — only on messages I sent */}
                                                    {isMe && msg.id && (
                                                        <span
                                                            className="ml-0.5 inline-flex items-center"
                                                            title={msg.read_at ? `Read ${formatMessageTime(msg.read_at)}` : msg.delivered_at ? `Delivered ${formatMessageTime(msg.delivered_at)}` : 'Sent'}
                                                        >
                                                            {msg.read_at ? (
                                                                <CheckCheck className="w-3 h-3 text-sky-500 dark:text-sky-400" />
                                                            ) : msg.delivered_at ? (
                                                                <CheckCheck className="w-3 h-3 text-gray-400 dark:text-slate-500" />
                                                            ) : (
                                                                <Check className="w-3 h-3 text-gray-400 dark:text-slate-500" />
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={bottomRef} />
                </div>

                {/* Typing indicator */}
                <div
                    className={`px-4 md:px-6 transition-all duration-200 overflow-hidden ${
                        typingUser ? 'h-6 opacity-100 pt-1' : 'h-0 opacity-0'
                    }`}
                    aria-live="polite"
                >
                    {typingUser && (
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                            <span className="inline-flex items-end gap-0.5" aria-hidden="true">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.3s]" />
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                            </span>
                            <span className="truncate">{typingUser.name} is typing…</span>
                        </div>
                    )}
                </div>

                {/* Modern Input Area */}
                <div className="p-4 md:p-6 bg-white/95 dark:bg-slate-900/90 border-t border-slate-100 dark:border-slate-800/80 backdrop-blur-md">
                    {attachment && (
                        <div className="mb-3 p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 inline-block relative shadow-sm">
                            <button
                                type="button"
                                onClick={() => setAttachment(null)}
                                className="absolute -top-2 -right-2 p-1 bg-rose-500 hover:bg-rose-600 text-white rounded-full shadow-md z-10 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                            <img 
                                src={URL.createObjectURL(attachment)} 
                                alt="Preview" 
                                className="max-h-32 rounded-lg object-contain" 
                            />
                        </div>
                    )}
                    <form onSubmit={sendMessage} className="flex items-center gap-2 md:gap-3 relative">
                        <input
                            type="file"
                            accept="image/*"
                            ref={fileRef}
                            className="hidden"
                            onChange={handleFileSelect}
                        />
                        <button
                            type="button"
                            onClick={() => fileRef.current?.click()}
                            className="p-3 bg-gray-50/80 dark:bg-slate-800/50 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-400 dark:text-slate-500 rounded-xl transition-all shrink-0 hover:text-indigo-600 dark:hover:text-indigo-400 active:scale-95 border border-gray-100 dark:border-slate-800/40 cursor-pointer"
                            title="Add Image"
                        >
                            <Paperclip className="w-5 h-5" />
                        </button>
                        <div className="relative flex-1 flex items-center bg-gray-50/80 dark:bg-slate-950/40 border border-gray-100 dark:border-slate-800/50 rounded-2xl focus-within:ring-4 focus-within:ring-indigo-500/10 focus-within:border-indigo-500/60 focus-within:bg-white dark:focus-within:bg-slate-950 transition-all">
                            <input
                                type="text"
                                value={input}
                                onChange={handleInputChange}
                                className="w-full py-3.5 pl-4 pr-24 bg-transparent border-none text-gray-900 dark:text-slate-100 font-bold placeholder-gray-400 dark:placeholder-slate-500 transition-all outline-none text-sm md:text-base"
                                placeholder="Type a message..."
                            />
                            <div className="absolute right-2 flex items-center gap-1.5">
                                <div className="relative" ref={emojiRef}>
                                    <button
                                        type="button"
                                        onClick={() => setShowEmojiPicker(prev => !prev)}
                                        className="p-1.5 text-gray-400 dark:text-slate-500 hover:text-amber-500 dark:hover:text-amber-400 transition-colors hidden sm:block cursor-pointer"
                                        title="Emoji"
                                    >
                                        <Smile className="w-5 h-5" />
                                    </button>
                                    {showEmojiPicker && (
                                        <div className="absolute bottom-14 right-0 z-50 shadow-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                                            <EmojiPicker 
                                                onEmojiClick={(emojiData) => setInput(prev => prev + emojiData.emoji)} 
                                            />
                                        </div>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    disabled={(!input.trim() && !attachment) || !isConnected || isUploading}
                                    className={`p-2.5 rounded-xl transition-all flex items-center justify-center ${
                                        isConnected && (input.trim() || attachment) && !isUploading
                                        ? 'bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/20 hover:scale-105 active:scale-95 cursor-pointer'
                                        : 'bg-gray-200 dark:bg-slate-800 text-gray-400 dark:text-slate-600 cursor-not-allowed opacity-50'
                                    }`}
                                >
                                    {isUploading ? <Loader2 className="w-4 h-4 md:w-4.5 md:h-4.5 animate-spin" /> : <Send className="w-4 h-4 md:w-4.5 md:h-4.5" />}
                                </button>
                            </div>
                        </div>
                    </form>
                    <p className="flex items-center justify-center gap-1.5 text-[8px] md:text-[9px] text-gray-400 dark:text-slate-500 font-bold uppercase tracking-widest mt-3 md:mt-4 opacity-50">
                        <Lock className="w-2.5 h-2.5 md:w-3 md:h-3" strokeWidth={2.5} aria-hidden="true" />
                        <span>Encrypted Real-time Messaging &bull; SettleAU</span>
                    </p>
                </div>
            </div>
        </div>
    );
}
