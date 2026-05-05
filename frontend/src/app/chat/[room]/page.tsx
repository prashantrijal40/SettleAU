"use client";
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { ChevronLeft, Send, MoreVertical, MessageSquare } from 'lucide-react';

export default function ChatRoom() {
    const params = useParams();
    const router = useRouter();
    const roomName = params.room as string;
    
    const [messages, setMessages] = useState<{sender: string, message: string, timestamp?: string}[]>([]);
    const [input, setInput] = useState('');
    const [roomTitle, setRoomTitle] = useState(roomName);
    const [mySenderName, setMySenderName] = useState('User');
    const ws = useRef<WebSocket | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
        }
    };

    useEffect(() => {
        // Use a small timeout to ensure DOM has updated
        const timer = setTimeout(scrollToBottom, 100);
        return () => clearTimeout(timer);
    }, [messages]);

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
                .then(res => setMySenderName(res.data.display_name))
                .catch(err => {
                    try {
                        const payload = JSON.parse(atob(token.split('.')[1]));
                        setMySenderName(`User ${payload.user_id}`);
                    } catch (e) {}
                });
        }

        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/${roomName}/history/`)
            .then(res => setMessages(res.data))
            .catch(err => console.error("Failed to fetch chat history:", err));

    const connectWebSocket = () => {
        let wsBase = process.env.NEXT_PUBLIC_WS_URL;
        
        if (!wsBase && typeof window !== 'undefined') {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            wsBase = `${protocol}//${window.location.host}`;
        } else if (wsBase && wsBase.startsWith('http')) {
            wsBase = wsBase.replace(/^http/, 'ws');
        }

        console.log("Connecting to WebSocket:", `${wsBase}/ws/chat/${roomName}/`);
        const socket = new WebSocket(`${wsBase}/ws/chat/${roomName}/`);
        
        socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            // Only add if it's not already there (prevents duplicates from optimistic updates)
            setMessages(prev => {
                const exists = prev.some(m => m.message === data.message && m.sender === data.sender && !m.timestamp);
                if (exists) {
                    // Replace the optimistic message with the real one (or just keep it)
                    return prev.map(m => (m.message === data.message && m.sender === data.sender && !m.timestamp) ? data : m);
                }
                return [...prev, data];
            });
        };

        socket.onclose = (e) => {
            console.log('Socket closed. Reconnecting in 3 seconds...', e.reason);
            setTimeout(connectWebSocket, 3000);
        };

        socket.onerror = (err) => {
            console.error('Socket encountered error: ', err);
            socket.close();
        };

        ws.current = socket;
    };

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
                .then(res => setMySenderName(res.data.display_name))
                .catch(err => {
                    try {
                        const payload = JSON.parse(atob(token.split('.')[1]));
                        setMySenderName(`User ${payload.user_id}`);
                    } catch (e) {}
                });
        }

        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/${roomName}/history/`)
            .then(res => setMessages(res.data))
            .catch(err => console.error("Failed to fetch chat history:", err));

        connectWebSocket();

        return () => {
            if (ws.current) {
                ws.current.onclose = null; // Prevent reconnection on unmount
                ws.current.close();
            }
        };
    }, [roomName]);

    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim() && ws.current && ws.current.readyState === WebSocket.OPEN) {
            const newMessage = {
                'message': input,
                'sender': mySenderName
            };
            
            // 1. Send via WebSocket
            ws.current.send(JSON.stringify(newMessage));
            
            // 2. Optimistic Update: Add to UI immediately
            setMessages(prev => [...prev, newMessage]);
            
            // 3. Clear input
            setInput('');
        } else if (ws.current?.readyState !== WebSocket.OPEN) {
            console.warn("WebSocket is not open. Trying to reconnect...");
            connectWebSocket();
        }
    };

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    };

    return (
        <div className="min-h-screen bg-[#F8F9FD] flex flex-col items-center">
            <div className="w-full max-w-3xl bg-white shadow-[0_10px_40px_rgba(0,0,0,0.04)] md:my-6 md:rounded-3xl border border-gray-100 flex flex-col h-screen md:h-[85vh] overflow-hidden">
                
                {/* Professional Header */}
                <div className="px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between z-10 shadow-sm">
                    <div className="flex items-center space-x-4">
                        <button 
                            onClick={() => router.push('/profile?tab=messages')}
                            className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
                        >
                            <ChevronLeft className="w-6 h-6" />
                        </button>
                        <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-indigo-200 shadow-lg">
                                <MessageSquare className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-lg font-black text-gray-900 leading-tight">{roomTitle}</h2>
                                <div className="flex items-center">
                                    <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
                                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Active Chat</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <button className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400">
                        <MoreVertical className="w-5 h-5" />
                    </button>
                </div>
                
                {/* Messaging Area */}
                <div ref={scrollContainerRef} className="flex-1 px-6 py-8 overflow-y-auto bg-[#F8F9FD]/50 space-y-6 no-scrollbar scroll-smooth">
                    {messages.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full opacity-30">
                            <MessageSquare className="w-16 h-16 text-indigo-300 mb-4" />
                            <p className="text-gray-500 font-bold">Start a conversation...</p>
                        </div>
                    )}
                    {messages.map((msg, idx) => {
                        const isMe = msg.sender === mySenderName;
                        return (
                            <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                                <div className={`flex max-w-[85%] md:max-w-[70%] ${isMe ? 'flex-row-reverse' : 'flex-row'} items-end gap-3`}>
                                    
                                    {/* Avatar */}
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black text-white shrink-0 shadow-sm ${isMe ? 'bg-indigo-600 ml-2' : 'bg-gray-400 mr-2'}`}>
                                        {getInitials(msg.sender)}
                                    </div>

                                    {/* Bubble */}
                                    <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                        <div className={`px-5 py-3 rounded-2xl shadow-sm font-medium leading-relaxed ${
                                            isMe 
                                            ? 'bg-indigo-600 text-white rounded-br-none' 
                                            : 'bg-white border border-gray-100 text-gray-800 rounded-bl-none'
                                        }`}>
                                            {msg.message}
                                        </div>
                                        <span className="text-[9px] font-black text-gray-400 mt-1 uppercase tracking-tighter">
                                            {isMe ? 'Sent by you' : msg.sender}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Modern Input Area */}
                <div className="p-6 bg-white border-t border-gray-100">
                    <form onSubmit={sendMessage} className="relative flex items-center gap-3">
                        <div className="relative flex-1 group">
                            <input 
                                type="text" 
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                className="w-full p-4 pr-14 bg-gray-50 border-none rounded-2xl text-gray-900 font-bold placeholder-gray-400 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none" 
                                placeholder="Type a message..."
                            />
                            <button 
                                type="submit" 
                                disabled={!input.trim()}
                                className="absolute right-2 top-2 bottom-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white p-3 rounded-xl transition-all shadow-lg shadow-indigo-200 flex items-center justify-center group-hover:scale-105 active:scale-95"
                            >
                                <Send className="w-5 h-5" />
                            </button>
                        </div>
                    </form>
                    <p className="text-center text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-4 opacity-50">
                        Encrypted Real-time Messaging &bull; SettleAU
                    </p>
                </div>
            </div>
        </div>
    );
}
