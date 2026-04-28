"use client";
import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import axios from 'axios';

export default function ChatRoom() {
    const params = useParams();
    const roomName = params.room as string;
    
    const [messages, setMessages] = useState<{sender: string, message: string}[]>([]);
    const [input, setInput] = useState('');
    const [roomTitle, setRoomTitle] = useState(roomName);
    const [mySenderName, setMySenderName] = useState('User');
    const ws = useRef<WebSocket | null>(null);

    useEffect(() => {
        // Fetch Job or Room title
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

        // Get user identity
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

        // Fetch chat history
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/${roomName}/history/`)
            .then(res => {
                setMessages(res.data);
            })
            .catch(err => console.error("Failed to fetch chat history:", err));

        // Connect to WebSocket
        const socket = new WebSocket(`${process.env.NEXT_PUBLIC_WS_URL}/ws/chat/${roomName}/`);
        
        socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            setMessages(prev => [...prev, data]);
        };

        socket.onclose = (e) => {
            if (e.code !== 1000) {
                console.warn('Chat socket closed unexpectedly', e.code);
            }
        };

        ws.current = socket;

        return () => {
            socket.close(1000, "Component unmounted");
        };
    }, [roomName]);

    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim() && ws.current) {
            ws.current.send(JSON.stringify({
                'message': input,
                'sender': mySenderName
            }));
            setInput('');
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center p-4">
            <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col h-[80vh]">
                <div className="p-4 bg-indigo-600 text-white font-bold text-lg rounded-t-xl flex justify-between">
                    <span>Chat: {roomTitle}</span>
                    <span className="text-indigo-200 text-sm font-normal pt-1">Real-time WebSocket</span>
                </div>
                
                <div className="flex-1 p-4 overflow-y-auto bg-gray-50 flex flex-col gap-3">
                    {messages.length === 0 && <p className="text-gray-400 text-center mt-10">No messages yet. Say hi!</p>}
                    {messages.map((msg, idx) => (
                        <div key={idx} className={`p-3 rounded-lg max-w-[80%] ${msg.sender === mySenderName ? 'bg-indigo-600 text-white self-end' : 'bg-white border border-gray-200 text-gray-900 self-start'}`}>
                            <span className="text-xs opacity-75 block mb-1 font-bold">{msg.sender === mySenderName ? 'Me' : msg.sender}</span>
                            {msg.message}
                        </div>
                    ))}
                </div>

                <form onSubmit={sendMessage} className="p-4 bg-white border-t border-gray-200 flex gap-2 rounded-b-xl">
                    <input 
                        type="text" 
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        className="flex-1 p-3 border border-gray-300 rounded-lg text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                        placeholder="Type a message..."
                    />
                    <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition">
                        Send
                    </button>
                </form>
            </div>
        </div>
    );
}
