"use client";
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { UserCircle, Bell } from 'lucide-react';
import axios from 'axios';

export default function AuthNav() {
    const router = useRouter();
    const pathname = usePathname();
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [userId, setUserId] = useState<number | null>(null);
    const socketRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        setIsLoggedIn(!!token);
        if (token) {
            // Fetch Profile to get User ID
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => {
                    setUserId(res.data.id);
                })
                .catch(err => console.error("Profile fetch error:", err));

            // Fetch Notifications
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/notifications/`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => setNotifications(res.data))
                .catch(err => console.error("Notif fetch error:", err));
        }
    }, [pathname]);

    // WebSocket for Real-time Notifications
    useEffect(() => {
        if (!userId) return;

        const wsUrl = `${process.env.NEXT_PUBLIC_WS_URL}/ws/notifications/${userId}/`;
        console.log("Connecting to notifications WS:", wsUrl);
        
        const socket = new WebSocket(wsUrl);
        socketRef.current = socket;

        socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'notification') {
                setNotifications(prev => [
                    {
                        id: Date.now(), // Temp ID
                        message: data.message,
                        target_url: data.target_url,
                        created_at: new Date().toISOString()
                    },
                    ...prev
                ]);
            }
        };

        socket.onclose = () => {
            console.log("Notification WS closed. Retrying in 5s...");
            setTimeout(() => {
                if (isLoggedIn) {
                    // Re-trigger the effect by connecting again
                    setUserId(prev => prev); 
                }
            }, 5000);
        };

        return () => {
            socket.close();
        };
    }, [userId, isLoggedIn]);

    const handleLogout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setIsLoggedIn(false);
        window.location.href = '/';
    };

    const handleNotificationClick = (n: any) => {
        const token = localStorage.getItem('access_token');
        // If it's a real DB notification (number ID), mark as read
        if (typeof n.id === 'number' && n.id < 1000000000000) {
            axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/notifications/${n.id}/read/`, {}, { headers: { Authorization: `Bearer ${token}` } })
                .then(() => {
                    setNotifications(notifications.filter(notif => notif.id !== n.id));
                });
        } else {
            // Temporary WS notification, just remove from list
            setNotifications(notifications.filter(notif => notif.id !== n.id));
        }
        
        setShowNotifications(false);
        if (n.target_url) {
            router.push(n.target_url);
        }
    };

    if (isLoggedIn) {
        return (
            <div className="flex items-center space-x-6">
                <div className="relative">
                    <button 
                        onClick={() => setShowNotifications(!showNotifications)}
                        className="relative text-gray-500 hover:text-indigo-600 transition p-1"
                    >
                        <Bell className={`w-6 h-6 ${notifications.length > 0 ? 'animate-bounce' : ''}`} />
                        {notifications.length > 0 && (
                            <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white">
                                {notifications.length}
                            </span>
                        )}
                    </button>
                    {showNotifications && (
                        <div className="absolute right-0 mt-3 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-50">
                            <div className="px-4 py-2 border-b border-gray-50 flex justify-between items-center">
                                <span className="font-bold text-gray-900">Notifications</span>
                                <span className="text-xs text-indigo-600 cursor-pointer" onClick={() => setNotifications([])}>Clear all</span>
                            </div>
                            <div className="max-h-64 overflow-y-auto">
                                {notifications.length === 0 ? (
                                    <div className="px-4 py-6 text-sm text-center text-gray-500">No new notifications</div>
                                ) : (
                                    notifications.map(n => (
                                        <div key={n.id} onClick={() => handleNotificationClick(n)} className="px-4 py-3 hover:bg-gray-50 border-b border-gray-50 last:border-0 text-sm cursor-pointer group">
                                            <p className="text-gray-800 group-hover:text-indigo-600 transition leading-tight">{n.message}</p>
                                            <div className="flex justify-between items-center mt-2">
                                                <span className="text-xs text-gray-400">{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
                <Link href="/profile" className="flex items-center text-indigo-600 hover:text-indigo-800 transition font-medium">
                    <UserCircle className="w-6 h-6 mr-1" /> Profile
                </Link>
                <button onClick={handleLogout} className="text-gray-500 hover:text-rose-600 transition text-sm font-medium">Logout</button>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-4">
            <Link href="/login" className="text-indigo-600 hover:text-indigo-800 transition-colors font-bold px-4 py-2 rounded-full hover:bg-indigo-50">Login</Link>
            <Link href="/register" className="bg-indigo-600 text-white px-6 py-2.5 rounded-full hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 font-bold">Sign Up</Link>
        </div>
    );
}
