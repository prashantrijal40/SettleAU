"use client";
import { Suspense, useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { ChevronLeft, Send, MoreVertical, MessageSquare, ExternalLink, Trash2, Flag } from 'lucide-react';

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

    const [messages, setMessages] = useState<{sender: string, message: string, timestamp?: string}[]>([]);
    const [input, setInput] = useState('');
    const [roomTitle, setRoomTitle] = useState(titleFromSlug);
    const [isTitleLoading, setIsTitleLoading] = useState(!titleFromSlug);
    const [mySenderName, setMySenderName] = useState('User');
    const [isProfileLoading, setIsProfileLoading] = useState(true);
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(true);
    const [actionMessage, setActionMessage] = useState('');
    const [menuOpen, setMenuOpen] = useState(false);
    const [reportToast, setReportToast] = useState('');
    const ws = useRef<WebSocket | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const hasInitialScrolledRef = useRef(false);
    const menuRef = useRef<HTMLDivElement>(null);

    // Derive listing route from the technical room name (e.g. "job_42_user_5" -> "/listing/job/42")
    const listingRoute = (() => {
        if (roomName.startsWith('job_') || roomName.startsWith('room_')) {
            const type = roomName.startsWith('job_') ? 'job' : 'room';
            const lastUserIdx = roomName.lastIndexOf('_user_');
            if (lastUserIdx === -1) return null;
            const id = roomName.slice(type.length + 1, lastUserIdx);
            return id ? `/listing/${type}/${id}` : null;
        }
        return null;
    })();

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
        if (!confirm('Delete this entire conversation? This cannot be undone.')) return;
        const token = localStorage.getItem('access_token');
        if (!token) { router.push('/login'); return; }
        try {
            await axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/${encodeURIComponent(roomName)}/history/`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            router.push('/profile?tab=messages');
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
        // Defer past the messages list mount: the list only renders once isProfileLoading is false,
        // so we must wait for that before measuring scrollHeight.
        if (isProfileLoading || !scrollContainerRef.current) return;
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
    }, [messages, isProfileLoading]);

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
            } else if (data.message) {
                setMessages(prev => {
                    const exists = prev.some(m => 
                        m.message === data.message && 
                        m.sender === data.sender && 
                        (!m.timestamp || m.timestamp === data.timestamp)
                    );
                    
                    if (exists) {
                        return prev.map(m =>
                            (m.message === data.message && m.sender === data.sender && !m.timestamp)
                            ? { ...m, timestamp: data.timestamp || new Date().toISOString() }
                            : m
                        );
                    }
                    return [...prev, { ...data, timestamp: data.timestamp || new Date().toISOString() }];
                });
                // User is actively viewing — mark this chat as read
                markChatVisited(roomName);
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
        if (roomName.startsWith('job_')) {
            const id = roomName.split('_')[1];
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}/`)
                .then(res => finishTitleLoad(res.data.title))
                .catch(err => { console.error(err); finishTitleLoad(); });
        } else if (roomName.startsWith('room_')) {
            const id = roomName.split('_')[1];
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/rooms/${id}/`)
                .then(res => finishTitleLoad(res.data.title))
                .catch(err => { console.error(err); finishTitleLoad(); });
        } else {
            finishTitleLoad();
        }

        const token = localStorage.getItem('access_token');
        if (token) {
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => {
                    setMySenderName(res.data.display_name);
                    setIsProfileLoading(false);
                })
                .catch(err => {
                    try {
                        const payload = JSON.parse(atob(token.split('.')[1]));
                        setMySenderName(`User ${payload.user_id}`);
                    } catch (e) {}
                    setIsProfileLoading(false);
                });

            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/${roomName}/history/`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                setMessages(res.data);
                // Mark this chat as read the moment the user opens it
                markChatVisited(roomName);
            })
            .catch(err => console.error("Failed to fetch chat history:", err));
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

        if (!isProfileLoading) {
            connectWebSocket();
        }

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
    }, [connectWebSocket, isProfileLoading]);

    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim() && ws.current && ws.current.readyState === WebSocket.OPEN) {
            const newMessage = {
                'message': input,
                'sender': mySenderName
            };
            ws.current.send(JSON.stringify(newMessage));
            setMessages(prev => [...prev, newMessage]);
            setInput('');
            markChatVisited(roomName);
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
            <div className="w-full max-w-4xl bg-white dark:bg-slate-900 md:rounded-3xl shadow-2xl overflow-hidden flex flex-col flex-1 min-h-0 md:flex-none md:h-[85vh]">
                
                {/* Modern Header */}
                <div className="p-4 md:p-6 bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2 md:gap-4">
                        <button 
                            onClick={() => {
                                if (fromParam === 'messages') {
                                    router.push('/profile?tab=messages');
                                } else {
                                    router.back();
                                }
                            }}
                            className="p-2 md:p-3 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-xl md:rounded-2xl transition-all active:scale-95"
                        >
                            <ChevronLeft className="w-4 h-4 md:w-5 md:h-5 text-gray-600 dark:text-slate-300" />
                        </button>
                        <div className="flex items-center gap-2 md:gap-3">
                            <div className="w-10 h-10 md:w-12 md:h-12 bg-indigo-600 rounded-xl md:rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200 dark:shadow-indigo-900/40">
                                <MessageSquare className="w-5 h-5 md:w-6 md:h-6 text-white" />
                            </div>
                            <div className="max-w-[150px] xs:max-w-[200px] sm:max-w-none">
                                {isTitleLoading && !roomTitle ? (
                                    <div className="h-4 md:h-5 w-32 md:w-48 bg-gray-200 dark:bg-slate-800 rounded-md animate-pulse" />
                                ) : (
                                    <h2 className="text-base md:text-xl font-black text-gray-900 dark:text-slate-100 leading-tight truncate">{roomTitle || 'Chat'}</h2>
                                )}
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <div className={`w-1.5 h-1.5 md:w-2 md:h-2 shrink-0 ${isConnected ? 'bg-emerald-500 animate-pulse' : (actionMessage.includes('Error') || actionMessage.includes('timed out')) ? 'bg-rose-500' : 'bg-amber-500 animate-bounce'} rounded-full`} />
                                    <span className={`text-[8px] md:text-[10px] font-black min-w-0 ${isConnected ? 'text-emerald-500' : (actionMessage.includes('Error') || actionMessage.includes('timed out')) ? 'text-rose-500' : 'text-amber-500'} uppercase tracking-widest truncate`}>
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
                            className="p-2 md:p-3 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-xl md:rounded-2xl transition-all"
                        >
                            <MoreVertical className="w-4 h-4 md:w-5 md:h-5 text-gray-400 dark:text-slate-500" />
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
                    className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 md:space-y-6 bg-[#fafafa] dark:bg-slate-950"
                >
                    {isProfileLoading ? (
                        <div className="h-full flex flex-col items-center justify-center space-y-4 opacity-50">
                            <div className="w-8 h-8 md:w-10 md:h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-gray-500 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px]">Syncing your identity...</p>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center opacity-30 text-gray-400 dark:text-slate-500">
                            <MessageSquare className="w-16 h-16 md:w-20 md:h-20 mb-4" />
                            <p className="font-bold text-sm md:text-base">Start a conversation...</p>
                        </div>
                    ) : (
                        messages.map((msg, idx) => {
                            const isMe = msg.sender === mySenderName;
                            return (
                                <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                                    <div className={`flex max-w-[90%] md:max-w-[70%] ${isMe ? 'flex-row-reverse' : 'flex-row'} items-end gap-2 md:gap-3`}>
                                        
                                        {/* Avatar */}
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black text-white shrink-0 shadow-sm ${isMe ? 'bg-indigo-600' : 'bg-gray-400 dark:bg-slate-600'}`}>
                                            {getInitials(msg.sender)}
                                        </div>

                                    {/* Bubble */}
                                    <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                        <div className={`px-4 py-2.5 md:px-5 md:py-3 rounded-2xl shadow-sm font-medium leading-relaxed text-sm md:text-base break-words ${
                                            isMe
                                            ? 'bg-indigo-600 text-white rounded-br-none'
                                            : 'bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 text-gray-800 dark:text-slate-100 rounded-bl-none'
                                        }`}>
                                            {msg.message}
                                        </div>
                                        <span className="text-[8px] md:text-[9px] font-black text-gray-400 dark:text-slate-500 mt-1 uppercase tracking-tighter">
                                            {isMe ? 'Sent by you' : msg.sender}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                    <div ref={bottomRef} />
                </div>

                {/* Modern Input Area */}
                <div className="p-4 md:p-6 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800">
                    <form onSubmit={sendMessage} className="relative flex items-center gap-2 md:gap-3">
                        <div className="relative flex-1 group">
                            <input 
                                type="text" 
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                className="w-full p-3.5 md:p-4 pr-12 md:pr-14 bg-gray-50 dark:bg-slate-950 border-none rounded-2xl text-gray-900 dark:text-slate-100 font-bold placeholder-gray-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none text-sm md:text-base" 
                                placeholder="Type a message..."
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || !isConnected}
                                className={`absolute right-1.5 top-1.5 bottom-1.5 md:right-2 md:top-2 md:bottom-2 ${isConnected ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-gray-300 dark:bg-slate-700'} disabled:opacity-60 text-white p-2.5 md:p-3 rounded-xl transition-all shadow-lg shadow-indigo-200 dark:shadow-indigo-900/30 flex items-center justify-center group-hover:scale-105 active:scale-95`}
                            >
                                <Send className="w-4 h-4 md:w-5 md:h-5" />
                            </button>
                        </div>
                    </form>
                    <p className="text-center text-[8px] md:text-[9px] text-gray-400 dark:text-slate-500 font-bold uppercase tracking-widest mt-3 md:mt-4 opacity-50">
                        Encrypted Real-time Messaging &bull; SettleAU
                    </p>
                </div>
            </div>
        </div>
    );
}
