"use client";
import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { ChevronLeft, Send, MoreVertical, MessageSquare } from 'lucide-react';

export default function ChatRoom() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const rawRoom = params.room as string;
    // Extract the technical name from the pretty URL (e.g. "title--room_1_user_3" -> "room_1_user_3")
    const roomName = rawRoom.includes('--') ? rawRoom.split('--').pop()! : rawRoom;
    const fromParam = searchParams.get('from');
    
    const [messages, setMessages] = useState<{sender: string, message: string, timestamp?: string}[]>([]);
    const [input, setInput] = useState('');
    const [roomTitle, setRoomTitle] = useState(roomName);
    const [mySenderName, setMySenderName] = useState('User');
    const [isProfileLoading, setIsProfileLoading] = useState(true);
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(true);
    const [actionMessage, setActionMessage] = useState('');
    const ws = useRef<WebSocket | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
        }
    };

    useEffect(() => {
        const timer = setTimeout(scrollToBottom, 100);
        return () => clearTimeout(timer);
    }, [messages]);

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
        if (roomName.startsWith('job_')) {
            const id = roomName.split('_')[1];
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}/`)
                .then(res => setRoomTitle(res.data.title))
                .catch(err => console.error(err));
        } else if (roomName.startsWith('room_')) {
            const id = roomName.split('_')[1];
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/rooms/${id}/`)
                .then(res => setRoomTitle(res.data.title))
                .catch(err => console.error(err));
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
            .then(res => setMessages(res.data))
            .catch(err => console.error("Failed to fetch chat history:", err));
        }
    }, [roomName]);

    useEffect(() => {
        // Hide global elements
        const postBtn = document.getElementById('global-post-button');
        const footer = document.getElementById('global-footer');
        if (postBtn) postBtn.style.display = 'none';
        if (footer) footer.style.display = 'none';

        if (!isProfileLoading) {
            connectWebSocket();
        }

        return () => {
            if (postBtn) postBtn.style.display = 'flex';
            if (footer) footer.style.display = 'block';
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
        <div className="min-h-screen bg-gray-50 flex flex-col items-center md:py-10 md:px-4 overflow-hidden">
            <div className="w-full max-w-4xl bg-white md:rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[calc(100dvh-4rem)] md:h-[85vh]">
                
                {/* Modern Header */}
                <div className="p-4 md:p-6 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-2 md:gap-4">
                        <button 
                            onClick={() => {
                                if (fromParam === 'messages') {
                                    router.push('/profile?tab=messages');
                                } else {
                                    router.back();
                                }
                            }}
                            className="p-2 md:p-3 bg-gray-50 hover:bg-gray-100 rounded-xl md:rounded-2xl transition-all active:scale-95"
                        >
                            <ChevronLeft className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                        </button>
                        <div className="flex items-center gap-2 md:gap-3">
                            <div className="w-10 h-10 md:w-12 md:h-12 bg-indigo-600 rounded-xl md:rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200">
                                <MessageSquare className="w-5 h-5 md:w-6 md:h-6 text-white" />
                            </div>
                            <div className="max-w-[150px] xs:max-w-[200px] sm:max-w-none">
                                <h2 className="text-base md:text-xl font-black text-gray-900 leading-tight truncate">{roomTitle}</h2>
                                <div className="flex items-center gap-1.5">
                                    <div className={`w-1.5 h-1.5 md:w-2 md:h-2 ${isConnected ? 'bg-emerald-500 animate-pulse' : (actionMessage.includes('Error') || actionMessage.includes('timed out')) ? 'bg-rose-500' : 'bg-amber-500 animate-bounce'} rounded-full`} />
                                    <span className={`text-[8px] md:text-[10px] font-black ${isConnected ? 'text-emerald-500' : (actionMessage.includes('Error') || actionMessage.includes('timed out')) ? 'text-rose-500' : 'text-amber-500'} uppercase tracking-widest truncate`}>
                                        {actionMessage || (isConnected ? 'Connected' : isConnecting ? 'Connecting...' : 'Disconnected')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <button className="p-2 md:p-3 bg-gray-50 hover:bg-gray-100 rounded-xl md:rounded-2xl transition-all">
                        <MoreVertical className="w-4 h-4 md:w-5 md:h-5 text-gray-400" />
                    </button>
                </div>

                {/* Messages Feed */}
                <div 
                    ref={scrollContainerRef}
                    className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 md:space-y-6 scroll-smooth bg-[#fafafa]"
                >
                    {isProfileLoading ? (
                        <div className="h-full flex flex-col items-center justify-center space-y-4 opacity-50">
                            <div className="w-8 h-8 md:w-10 md:h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-gray-500 font-bold uppercase tracking-widest text-[10px]">Syncing your identity...</p>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center opacity-20">
                            <MessageSquare className="w-16 h-16 md:w-20 md:h-20 mb-4" />
                            <p className="text-gray-500 font-bold text-sm md:text-base">Start a conversation...</p>
                        </div>
                    ) : (
                        messages.map((msg, idx) => {
                            const isMe = msg.sender === mySenderName;
                            return (
                                <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                                    <div className={`flex max-w-[90%] md:max-w-[70%] ${isMe ? 'flex-row-reverse' : 'flex-row'} items-end gap-2 md:gap-3`}>
                                        
                                        {/* Avatar */}
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black text-white shrink-0 shadow-sm ${isMe ? 'bg-indigo-600' : 'bg-gray-400'}`}>
                                            {getInitials(msg.sender)}
                                        </div>

                                    {/* Bubble */}
                                    <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                        <div className={`px-4 py-2.5 md:px-5 md:py-3 rounded-2xl shadow-sm font-medium leading-relaxed text-sm md:text-base ${
                                            isMe 
                                            ? 'bg-indigo-600 text-white rounded-br-none' 
                                            : 'bg-white border border-gray-100 text-gray-800 rounded-bl-none'
                                        }`}>
                                            {msg.message}
                                        </div>
                                        <span className="text-[8px] md:text-[9px] font-black text-gray-400 mt-1 uppercase tracking-tighter">
                                            {isMe ? 'Sent by you' : msg.sender}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                </div>

                {/* Modern Input Area */}
                <div className="p-4 md:p-6 bg-white border-t border-gray-100">
                    <form onSubmit={sendMessage} className="relative flex items-center gap-2 md:gap-3">
                        <div className="relative flex-1 group">
                            <input 
                                type="text" 
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                className="w-full p-3.5 md:p-4 pr-12 md:pr-14 bg-gray-50 border-none rounded-2xl text-gray-900 font-bold placeholder-gray-400 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none text-sm md:text-base" 
                                placeholder="Type a message..."
                            />
                            <button 
                                type="submit" 
                                disabled={!input.trim() || !isConnected}
                                className={`absolute right-1.5 top-1.5 bottom-1.5 md:right-2 md:top-2 md:bottom-2 ${isConnected ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-gray-300'} text-white p-2.5 md:p-3 rounded-xl transition-all shadow-lg shadow-indigo-200 flex items-center justify-center group-hover:scale-105 active:scale-95`}
                            >
                                <Send className="w-4 h-4 md:w-5 md:h-5" />
                            </button>
                        </div>
                    </form>
                    <p className="text-center text-[8px] md:text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-3 md:mt-4 opacity-50">
                        Encrypted Real-time Messaging &bull; SettleAU
                    </p>
                </div>
            </div>
        </div>
    );
}
