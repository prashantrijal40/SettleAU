"use client";
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { UserCircle, Bell, Settings as SettingsIcon } from 'lucide-react';
import axios from 'axios';

export default function AuthNav({ variant = 'full' }: { variant?: 'full' | 'bell-only' | 'menu-only' }) {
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
        const socket = new WebSocket(wsUrl);
        socketRef.current = socket;

        socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'notification') {
                setNotifications(prev => [
                    {
                        id: Date.now(),
                        message: data.message,
                        target_url: data.target_url,
                        created_at: new Date().toISOString()
                    },
                    ...prev
                ]);
            }
        };

        socket.onclose = () => {
            setTimeout(() => {
                if (isLoggedIn) {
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
        if (typeof n.id === 'number' && n.id < 1000000000000) {
            axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/notifications/${n.id}/read/`, {}, { headers: { Authorization: `Bearer ${token}` } })
                .then(() => {
                    setNotifications(notifications.filter(notif => notif.id !== n.id));
                });
        } else {
            setNotifications(notifications.filter(notif => notif.id !== n.id));
        }
        
        setShowNotifications(false);
        if (n.target_url) {
            router.push(n.target_url);
        }
    };

    if (isLoggedIn) {
        if (variant === 'bell-only') {
            return (
                <div className="relative">
                    <button 
                        onClick={() => setShowNotifications(!showNotifications)}
                        className={`relative transition p-2 rounded-xl border shadow-sm ${showNotifications ? 'bg-indigo-600 text-white border-indigo-600' : 'text-gray-500 dark:text-slate-400 hover:text-indigo-600 bg-gray-50 dark:bg-slate-950 border-gray-100 dark:border-slate-800'}`}
                    >
                        <Bell className={`w-6 h-6 ${notifications.length > 0 ? 'animate-bounce text-indigo-600' : ''}`} />
                        {notifications.length > 0 && (
                            <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white">
                                {notifications.length}
                            </span>
                        )}
                    </button>
                    {showNotifications && (
                        <div className="fixed sm:absolute right-4 sm:right-0 top-20 sm:top-auto sm:mt-3 w-[calc(100vw-32px)] sm:w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl ring-1 ring-gray-100 dark:ring-slate-700 border border-gray-100 dark:border-slate-700 py-2 z-[1100] animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className="px-4 py-3 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
                                <span className="font-black text-gray-900 dark:text-slate-100 text-sm uppercase tracking-tighter">Notifications</span>
                                <button type="button" className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline" onClick={() => setNotifications([])}>Clear all</button>
                            </div>
                            <div className="max-h-[60vh] sm:max-h-96 overflow-y-auto">
                                {notifications.length === 0 ? (
                                    <div className="px-4 py-12 text-center text-gray-400 dark:text-slate-500 italic text-sm">No new notifications</div>
                                ) : (
                                    notifications.map(n => (
                                        <div key={n.id} onClick={() => handleNotificationClick(n)} className="px-5 py-4 hover:bg-indigo-50 dark:hover:bg-slate-800/70 border-b border-gray-50 dark:border-slate-800 last:border-0 cursor-pointer group transition-colors">
                                            <p className="text-sm text-gray-800 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition leading-relaxed font-medium">{n.message}</p>
                                            <span className="text-[10px] text-gray-400 dark:text-slate-400 uppercase font-black mt-2 block tracking-widest">{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            );
        }

        if (variant === 'menu-only') {
            return (
                <div className="flex flex-col gap-3 w-full">
                    <Link href="/profile" className="flex items-center justify-center gap-3 bg-indigo-600 text-white font-black px-6 py-4 rounded-2xl shadow-lg shadow-indigo-500/20 active:scale-95 transition-all text-lg">
                        <UserCircle className="w-6 h-6" /> Profile
                    </Link>
                    <Link href="/settings" className="flex items-center justify-center gap-3 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 border border-gray-200 dark:border-slate-700 font-black px-6 py-4 rounded-2xl active:scale-95 transition-all text-lg">
                        <SettingsIcon className="w-6 h-6" /> Settings
                    </Link>
                    <button onClick={handleLogout} className="text-gray-400 dark:text-slate-500 hover:text-rose-600 transition-colors font-bold py-2 text-sm uppercase tracking-widest">Logout from Account</button>
                </div>
            );
        }

        return (
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 md:gap-6 w-full md:w-auto">
                <div className="flex items-center justify-between md:justify-start gap-4">
                    <div className="relative">
                        <button 
                            onClick={() => setShowNotifications(!showNotifications)}
                            className={`relative transition p-2 md:p-1 rounded-lg md:rounded-none border shadow-sm md:shadow-none ${showNotifications ? 'bg-indigo-600 md:bg-indigo-100 text-white md:text-indigo-600 border-indigo-600 md:border-0' : 'text-gray-500 dark:text-slate-400 hover:text-indigo-600 bg-white dark:bg-slate-900 md:bg-transparent border-gray-100 dark:border-slate-800 md:border-0'}`}
                        >
                            <Bell className={`w-5 h-5 md:w-6 md:h-6 ${notifications.length > 0 ? 'animate-bounce' : ''}`} />
                            {notifications.length > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 md:-top-1 md:-right-1 bg-rose-500 text-white text-[9px] md:text-[10px] font-bold px-1.2 md:px-1.5 py-0.2 md:py-0.5 rounded-full border-2 border-white">
                                    {notifications.length}
                                </span>
                            )}
                        </button>
                        {showNotifications && (
                            <div className="absolute right-0 md:right-0 mt-3 w-[280px] sm:w-80 bg-white dark:bg-slate-900 rounded-xl shadow-2xl ring-1 ring-gray-100 dark:ring-slate-700 border border-gray-100 dark:border-slate-700 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                                <div className="px-4 py-2 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
                                    <span className="font-bold text-gray-900 dark:text-slate-100 text-sm">Notifications</span>
                                    <button type="button" className="text-xs text-indigo-600 dark:text-indigo-400 cursor-pointer hover:underline" onClick={() => setNotifications([])}>Clear all</button>
                                </div>
                                <div className="max-h-64 overflow-y-auto">
                                    {notifications.length === 0 ? (
                                        <div className="px-4 py-8 text-xs md:text-sm text-center text-gray-400 dark:text-slate-500 italic">No new notifications</div>
                                    ) : (
                                        notifications.map(n => (
                                            <div key={n.id} onClick={() => handleNotificationClick(n)} className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-800/70 border-b border-gray-50 dark:border-slate-800 last:border-0 text-sm cursor-pointer group transition-colors">
                                                <p className="text-gray-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition leading-snug">{n.message}</p>
                                                <div className="flex justify-between items-center mt-2">
                                                    <span className="text-[10px] text-gray-400 dark:text-slate-400 uppercase font-medium">{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                    <Link href="/profile" className="flex-1 md:flex-none flex items-center justify-center md:justify-start bg-indigo-600 md:bg-transparent text-white md:text-indigo-600 hover:text-indigo-800 transition font-bold md:font-medium px-4 py-2.5 md:p-0 rounded-xl md:rounded-none shadow-md md:shadow-none">
                        <UserCircle className="w-5 h-5 md:w-6 md:h-6 mr-2 md:mr-1" /> Profile
                    </Link>
                </div>
                <button onClick={handleLogout} className="text-gray-500 dark:text-slate-400 hover:text-rose-600 transition text-sm font-bold md:font-medium py-2 md:py-0 border border-gray-200 dark:border-slate-700 md:border-0 rounded-xl md:rounded-none">Logout</button>
            </div>
        );
    }

    if (!isLoggedIn) {
        if (variant === 'bell-only') return null;
        return (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
                <Link href="/login" className="text-indigo-600 hover:text-indigo-800 transition-colors font-bold px-4 py-3 sm:py-2 rounded-xl sm:rounded-full hover:bg-indigo-50 border border-indigo-100 sm:border-transparent text-center">Login</Link>
                <Link href="/register" className="bg-indigo-600 text-white px-6 py-3 sm:py-2.5 rounded-xl sm:rounded-full hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg active:scale-95 font-bold text-center">Sign Up</Link>
            </div>
        );
    }

    return null;
}
