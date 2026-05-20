"use client";
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useScrollLock } from '../hooks/useScrollLock';
import { useRouter, usePathname } from 'next/navigation';
import { UserCircle, Bell, Settings as SettingsIcon, FileText, CheckCircle2, Briefcase, Home, Sparkles } from 'lucide-react';
import axios from 'axios';

const getNotificationMetadata = (msg: string) => {
    const text = msg.toLowerCase();
    if (text.includes('job') && (text.includes('posted') || text.includes('near you'))) {
        return {
            icon: <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
            bg: 'bg-blue-50 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30',
            label: 'Job alert'
        };
    }
    if (text.includes('room') && (text.includes('posted') || text.includes('near you'))) {
        return {
            icon: <Home className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
            bg: 'bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100/50 dark:border-emerald-900/30',
            label: 'Room alert'
        };
    }
    if (text.includes('application received') || text.includes('applied')) {
        return {
            icon: <FileText className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
            bg: 'bg-purple-50 dark:bg-purple-950/30 border border-purple-100/50 dark:border-purple-900/30',
            label: 'Application'
        };
    }
    if (text.includes('accepted') || text.includes('approved')) {
        return {
            icon: <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />,
            bg: 'bg-teal-50 dark:bg-teal-950/30 border border-teal-100/50 dark:border-teal-900/30',
            label: 'Update'
        };
    }
    if (text.includes('verified')) {
        return {
            icon: <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
            bg: 'bg-amber-50 dark:bg-amber-950/30 border border-amber-100/50 dark:border-amber-900/30',
            label: 'Verified'
        };
    }
    return {
        icon: <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
        bg: 'bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100/50 dark:border-indigo-900/30',
        label: 'System'
    };
};

const getRelativeTime = (dateStr: string) => {
    try {
        const now = new Date();
        const date = new Date(dateStr);
        const diffMs = now.getTime() - date.getTime();
        if (isNaN(diffMs)) return 'N/A';
        const diffMins = Math.floor(diffMs / 60000);
        const diffHrs = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHrs / 24);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHrs < 24) return `${diffHrs}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch {
        return 'N/A';
    }
};

export default function AuthNav({ variant = 'full' }: { variant?: 'full' | 'bell-only' | 'menu-only' }) {
    const router = useRouter();
    const pathname = usePathname();
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [userId, setUserId] = useState<number | null>(null);
    const dropdownRef = useRef<HTMLDivElement | null>(null);

    useScrollLock(showNotifications);
    const socketRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        if (!showNotifications) return;

        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowNotifications(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showNotifications]);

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

    const handleClearAll = () => {
        const token = localStorage.getItem('access_token');
        if (token) {
            axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/notifications/`, {}, { headers: { Authorization: `Bearer ${token}` } })
                .then(() => {
                    setNotifications([]);
                })
                .catch(err => {
                    console.error("Error clearing notifications:", err);
                    setNotifications([]); // fallback
                });
        } else {
            setNotifications([]);
        }
    };

    const renderNotificationsDropdown = (alignRight: boolean = true) => {
        return (
            <div className={`fixed sm:absolute ${alignRight ? 'right-4 sm:right-0' : 'left-4 sm:left-auto'} top-20 sm:top-auto sm:mt-3 w-[calc(100vw-32px)] sm:w-96 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl ring-1 ring-gray-100 dark:ring-slate-800 border border-gray-100 dark:border-slate-850 p-2 z-[1100] animate-in fade-in slide-in-from-top-2 duration-200`}>
                <div className="px-3 py-2.5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 dark:text-slate-100 text-sm">Notifications</span>
                        {notifications.length > 0 && (
                            <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
                                {notifications.length} new
                            </span>
                        )}
                    </div>
                    {notifications.length > 0 && (
                        <button 
                            type="button" 
                            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer" 
                            onClick={handleClearAll}
                        >
                            Clear all
                        </button>
                    )}
                </div>
                <div className="max-h-[60vh] sm:max-h-[380px] overflow-y-auto space-y-1 py-1.5 px-1 scrollbar-thin">
                    {notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                            <div className="p-3 bg-slate-50 dark:bg-slate-800/55 rounded-full mb-3 text-slate-400 dark:text-slate-500">
                                <Bell className="w-8 h-8 stroke-[1.5]" />
                            </div>
                            <p className="text-sm font-bold text-gray-700 dark:text-slate-350">All caught up!</p>
                            <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">No new notifications at this time.</p>
                        </div>
                    ) : (
                        notifications.map(n => {
                            const meta = getNotificationMetadata(n.message);
                            return (
                                <div 
                                    key={n.id} 
                                    onClick={() => handleNotificationClick(n)} 
                                    className="p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 border border-transparent hover:border-slate-100/50 dark:hover:border-slate-800/50 cursor-pointer group flex items-start gap-3 transition-all duration-200"
                                >
                                    <div className={`p-2 rounded-xl shrink-0 ${meta.bg} flex items-center justify-center mt-0.5 shadow-sm`}>
                                        {meta.icon}
                                    </div>
                                    <div className="flex-grow min-w-0">
                                        <div className="flex justify-between items-baseline mb-0.5 gap-2">
                                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-550">
                                                {meta.label}
                                            </span>
                                            <span className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap font-medium">
                                                {getRelativeTime(n.created_at)}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-700 dark:text-slate-200 group-hover:text-indigo-650 dark:group-hover:text-indigo-300 transition-colors leading-relaxed font-medium break-words">
                                            {n.message}
                                        </p>
                                    </div>
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-2 self-start shadow-sm" />
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        );
    };

    if (isLoggedIn) {
        if (variant === 'bell-only') {
            return (
                <div className="relative" ref={dropdownRef}>
                    <button 
                        onClick={() => setShowNotifications(!showNotifications)}
                        className={`relative transition p-2 rounded-xl border shadow-sm ${showNotifications ? 'bg-indigo-600 text-white border-indigo-600' : 'text-gray-500 dark:text-slate-400 hover:text-indigo-600 bg-gray-50 dark:bg-slate-950 border-gray-100 dark:border-slate-800'}`}
                    >
                        <Bell className="w-6 h-6" />
                        {notifications.length > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-450 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500 text-white text-[9px] font-bold items-center justify-center border border-white dark:border-slate-900">
                                    {notifications.length}
                                </span>
                            </span>
                        )}
                    </button>
                    {showNotifications && renderNotificationsDropdown(true)}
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
                    <div className="relative" ref={dropdownRef}>
                        <button 
                            onClick={() => setShowNotifications(!showNotifications)}
                            className={`relative transition p-2 md:p-1 rounded-lg md:rounded-none border shadow-sm md:shadow-none ${showNotifications ? 'bg-indigo-600 md:bg-indigo-100 text-white md:text-indigo-600 border-indigo-600 md:border-0' : 'text-gray-500 dark:text-slate-400 hover:text-indigo-600 bg-white dark:bg-slate-900 md:bg-transparent border-gray-100 dark:border-slate-800 md:border-0'}`}
                        >
                            <Bell className="w-5 h-5 md:w-6 md:h-6" />
                            {notifications.length > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 md:-top-1 md:-right-1 flex h-4 w-4">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-455 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500 text-white text-[9px] md:text-[10px] font-bold items-center justify-center border border-white dark:border-slate-900">
                                        {notifications.length}
                                    </span>
                                </span>
                            )}
                        </button>
                        {showNotifications && renderNotificationsDropdown(true)}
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
