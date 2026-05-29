"use client";
import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useScrollLock } from '../hooks/useScrollLock';
import { useProfile } from '../hooks/useProfile';
import { useNotifications } from '../hooks/useNotifications';
import { useRouter, usePathname } from 'next/navigation';
import { UserCircle, Bell, Settings as SettingsIcon, FileText, CheckCircle2, Briefcase, Home, Sparkles, LogOut, ChevronDown, Info, Mail, HelpCircle } from 'lucide-react';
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
    if (text.includes('inquiry')) {
        return {
            icon: <Mail className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />,
            bg: 'bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-100/50 dark:border-cyan-900/30',
            label: 'Inquiry'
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
    const { profile, isLoggedIn, mutateProfile } = useProfile();
    const [mounted, setMounted] = useState(false);
    const showLoggedInUI = mounted && isLoggedIn;
    const { notifications: swrNotifications, mutateNotifications } = useNotifications();
    const [notifications, setNotifications] = useState<any[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [filterType, setFilterType] = useState<'all' | 'alerts' | 'system'>('all');
    const [userId, setUserId] = useState<number | null>(null);
    const [showUserDropdown, setShowUserDropdown] = useState(false);
    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const userDropdownRef = useRef<HTMLDivElement | null>(null);

    useScrollLock(showNotifications);
    const socketRef = useRef<WebSocket | null>(null);

    // Sync SWR profile data to userId for WebSocket
    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (profile?.id) {
            setUserId(profile.id);
        }
    }, [profile]);

    // Sync SWR notifications to local state (so WebSocket pushes can also update it)
    useEffect(() => {
        if (swrNotifications) {
            setNotifications(swrNotifications);
        }
    }, [swrNotifications]);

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
        if (!showUserDropdown) return;
 
        const handleClickOutside = (event: MouseEvent) => {
            if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
                setShowUserDropdown(false);
            }
        };
 
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showUserDropdown]);

    // WebSocket for Real-time Notifications
    useEffect(() => {
        if (!userId) return;

        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let cancelled = false;

        const connect = () => {
            if (cancelled) return;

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
                    if (typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent('notification-received', { detail: data }));
                    }
                }
            };

            socket.onopen = () => {
                // Fetch any notifications missed while disconnected
                mutateNotifications();
            };

            socket.onclose = () => {
                if (!cancelled && isLoggedIn) {
                    reconnectTimer = setTimeout(connect, 5000);
                }
            };
        };

        connect();

        return () => {
            cancelled = true;
            if (reconnectTimer) clearTimeout(reconnectTimer);
            if (socketRef.current) {
                socketRef.current.onclose = null;
                socketRef.current.close();
            }
        };
    }, [userId, isLoggedIn, mutateNotifications]);

    const handleLogout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        mutateProfile(undefined, false);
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
        const filteredNotifications = notifications.filter(n => {
            if (filterType === 'all') return true;
            const msg = n.message.toLowerCase();
            const isAlert = msg.includes('job') || msg.includes('room') || msg.includes('applied') || msg.includes('application');
            return filterType === 'alerts' ? isAlert : !isAlert;
        });

        return (
            <div className={`fixed sm:absolute ${alignRight ? 'right-4 sm:right-0' : 'left-4 sm:left-auto'} top-20 sm:top-auto sm:mt-3 w-[calc(100vw-32px)] sm:w-96 bg-white dark:bg-slate-950 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2 z-[1100] animate-in fade-in slide-in-from-top-2 duration-200 after:content-[''] after:absolute after:-top-2 after:right-5 after:w-4 after:h-4 after:bg-white dark:after:bg-slate-950 after:border-t after:border-l after:border-slate-200 dark:after:border-slate-800 after:rotate-45 after:z-[-1]`}>
                <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-905 dark:text-slate-100 text-sm">Notifications</span>
                        {notifications.length > 0 && (
                            <span className="bg-indigo-50 dark:bg-indigo-950/45 text-indigo-600 dark:text-indigo-400 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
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

                {/* Filter Tabs */}
                <div className="px-2 py-1.5 border-b border-slate-100 dark:border-slate-800/65 flex gap-1.5">
                    {(['all', 'alerts', 'system'] as const).map((type) => (
                        <button
                            key={type}
                            type="button"
                            onClick={() => setFilterType(type)}
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-lg transition-all capitalize cursor-pointer ${
                                filterType === type
                                    ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 shadow-sm'
                                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                            }`}
                        >
                            {type}
                        </button>
                    ))}
                </div>

                <div className="max-h-[60vh] sm:max-h-[380px] overflow-y-auto space-y-1 py-1.5 px-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800 scrollbar-track-transparent">
                    {filteredNotifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 px-4 text-center select-none">
                            <div className="relative w-16 h-16 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 flex items-center justify-center mb-4">
                                <span className="absolute inset-0 rounded-2xl bg-indigo-500/10 animate-ping opacity-60" />
                                <Bell className="w-7 h-7 text-indigo-600 dark:text-indigo-400 stroke-[1.75] relative z-10" />
                            </div>
                            <p className="text-sm font-black text-slate-800 dark:text-slate-200 tracking-tight">All caught up!</p>
                            <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-1 max-w-[200px] leading-relaxed">
                                {filterType === 'all' 
                                    ? 'No new notifications at this time.' 
                                    : `No notifications in the ${filterType} category.`}
                            </p>
                        </div>
                    ) : (
                        filteredNotifications.map(n => {
                            const meta = getNotificationMetadata(n.message);
                            return (
                                <div 
                                    key={n.id} 
                                    onClick={() => handleNotificationClick(n)} 
                                    className="p-3 rounded-xl hover:bg-slate-50/80 dark:hover:bg-slate-800/30 border border-transparent hover:border-slate-100/50 dark:hover:border-slate-800/40 cursor-pointer group flex items-start gap-3 transition-all duration-200 hover:translate-x-0.5"
                                >
                                    <div className={`p-2 rounded-xl shrink-0 ${meta.bg} flex items-center justify-center mt-0.5 shadow-sm`}>
                                        {meta.icon}
                                    </div>
                                    <div className="flex-grow min-w-0">
                                        <div className="flex justify-between items-baseline mb-0.5 gap-2">
                                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                {meta.label}
                                            </span>
                                            <span className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap font-medium">
                                                {getRelativeTime(n.created_at)}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-700 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors leading-relaxed font-medium break-words">
                                            {n.message}
                                        </p>
                                    </div>
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-2.5 self-start shadow-[0_0_8px_rgba(99,102,241,0.7)]" />
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        );
    };

    if (showLoggedInUI) {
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
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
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
                <div className="flex flex-col gap-4 w-full">
                    {/* User profile card header */}
                    <div className="flex items-center gap-3 pb-3.5 border-b border-gray-200/65 dark:border-slate-800/80">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-base font-black shadow-md shadow-indigo-500/10 shrink-0">
                            {profile?.first_name ? profile.first_name[0].toUpperCase() : <UserCircle className="w-6 h-6" />}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-black text-gray-900 dark:text-slate-100 truncate">
                                {profile?.display_name || `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || 'User Account'}
                            </p>
                            {profile?.email && (
                                <p className="text-xs text-gray-400 dark:text-slate-500 truncate mt-0.5 font-medium">
                                    {profile.email}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Quick actions row/grid */}
                    <div className="grid grid-cols-2 gap-3.5">
                        <Link 
                            href="/dashboard"
                            className="flex flex-col items-center justify-center gap-2 bg-white dark:bg-slate-800/40 hover:bg-indigo-50/55 dark:hover:bg-slate-800/60 text-gray-700 dark:text-slate-200 border border-gray-200/80 dark:border-slate-800 font-bold p-3.5 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] text-xs shadow-sm hover:shadow-indigo-500/5 dark:hover:shadow-none"
                        >
                            <span className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg">
                                <UserCircle className="w-5 h-5" />
                            </span>
                            Profile Dashboard
                        </Link>
                        <Link 
                            href="/settings" 
                            className="flex flex-col items-center justify-center gap-2 bg-white dark:bg-slate-800/40 hover:bg-indigo-50/55 dark:hover:bg-slate-800/60 text-gray-700 dark:text-slate-200 border border-gray-200/80 dark:border-slate-800 font-bold p-3.5 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] text-xs shadow-sm hover:shadow-indigo-500/5 dark:hover:shadow-none"
                        >
                            <span className="p-2 bg-slate-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 rounded-lg">
                                <SettingsIcon className="w-5 h-5" />
                            </span>
                            Settings
                        </Link>
                    </div>

                    {/* Logout Button */}
                    <button 
                        onClick={handleLogout} 
                        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-rose-600 hover:text-rose-700 bg-rose-50/50 hover:bg-rose-50 dark:bg-rose-950/10 dark:hover:bg-rose-950/20 border border-rose-100/40 dark:border-rose-950/30 transition-all font-extrabold text-xs uppercase tracking-wider active:scale-[0.98]"
                    >
                        <LogOut className="w-4 h-4" />
                        Logout
                    </button>
                </div>
            );
        }

        return (
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 md:gap-6 w-full md:w-auto">
                <div className="flex items-center justify-between md:justify-start gap-4">
                    <div className="relative" ref={dropdownRef}>
                        <button 
                            onClick={() => {
                                setShowNotifications(!showNotifications);
                                setShowUserDropdown(false);
                            }}
                            className={`relative transition p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800/60 ${showNotifications ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300' : 'text-gray-500 dark:text-slate-400 hover:text-indigo-600'}`}
                        >
                            <Bell className="w-5 h-5 md:w-6 md:h-6" />
                            {notifications.length > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 md:-top-1 md:-right-1 flex h-4 w-4">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500 text-white text-[9px] md:text-[10px] font-bold items-center justify-center border border-white dark:border-slate-900">
                                        {notifications.length}
                                    </span>
                                </span>
                            )}
                        </button>
                        {showNotifications && renderNotificationsDropdown(true)}
                    </div>

                    <div className="relative" ref={userDropdownRef}>
                        <button
                            onClick={() => {
                                setShowUserDropdown(!showUserDropdown);
                                setShowNotifications(false);
                            }}
                            className="flex items-center gap-1.5 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800/60 transition-all duration-200"
                        >
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-black shadow-sm">
                                {profile?.first_name ? profile.first_name[0].toUpperCase() : <UserCircle className="w-5 h-5" />}
                            </div>
                            <ChevronDown className="w-4 h-4 text-gray-500 dark:text-slate-400" />
                        </button>
                        
                        {showUserDropdown && (
                            <div className="absolute right-0 mt-3 w-64 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.08)] border border-slate-200/50 dark:border-slate-800 p-2 z-[1100] animate-in fade-in slide-in-from-top-2 duration-150">
                                {/* Header / Info */}
                                <div className="flex items-center gap-3 px-3 py-3 border-b border-slate-100 dark:border-slate-800/60">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-sm font-bold shadow-sm shrink-0">
                                        {profile?.first_name ? profile.first_name[0].toUpperCase() : <UserCircle className="w-5 h-5" />}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Account</p>
                                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate leading-tight mt-0.5">
                                            {profile?.display_name || `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || 'User Account'}
                                        </p>
                                        {profile?.email && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                                {profile.email}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Links: Group 1 (Account Settings) */}
                                <div className="py-1.5 space-y-0.5">
                                    <Link
                                        href="/dashboard"
                                        onClick={() => setShowUserDropdown(false)}
                                        className="group flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 hover:text-indigo-600 dark:hover:text-indigo-300 transition-all duration-150"
                                    >
                                        <UserCircle className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                                        Profile Dashboard
                                    </Link>
                                    <Link
                                        href="/settings"
                                        onClick={() => setShowUserDropdown(false)}
                                        className="group flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 hover:text-indigo-600 dark:hover:text-indigo-300 transition-all duration-150"
                                    >
                                        <SettingsIcon className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                                        Settings
                                    </Link>
                                </div>

                                {/* Links: Group 2 (Company & Support) */}
                                <div className="border-t border-slate-100 dark:border-slate-800/60 pt-1.5 mt-1.5 py-1.5 space-y-0.5">
                                    <Link
                                        href="/about"
                                        onClick={() => setShowUserDropdown(false)}
                                        className="group flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 hover:text-indigo-600 dark:hover:text-indigo-300 transition-all duration-150"
                                    >
                                        <Info className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                                        About Us
                                    </Link>
                                    <Link
                                        href="/contact"
                                        onClick={() => setShowUserDropdown(false)}
                                        className="group flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 hover:text-indigo-600 dark:hover:text-indigo-300 transition-all duration-150"
                                    >
                                        <Mail className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                                        Contact Us
                                    </Link>
                                    <Link
                                        href="/help"
                                        onClick={() => setShowUserDropdown(false)}
                                        className="group flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 hover:text-indigo-600 dark:hover:text-indigo-300 transition-all duration-150"
                                    >
                                        <HelpCircle className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                                        Help & Support
                                    </Link>
                                </div>

                                {/* Divider & Logout */}
                                <div className="border-t border-slate-100 dark:border-slate-800/60 pt-1.5 mt-1.5">
                                    <button
                                        onClick={() => {
                                            setShowUserDropdown(false);
                                            handleLogout();
                                        }}
                                        className="group w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-500 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 transition-all duration-150 text-left"
                                    >
                                        <LogOut className="w-4 h-4 text-slate-400 group-hover:text-rose-600 dark:group-hover:text-rose-500 transition-colors" />
                                        Logout
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    if (!showLoggedInUI) {
        if (variant === 'bell-only') return null;
        if (variant === 'menu-only') {
            return (
                <div className="flex flex-col gap-3 w-full">
                    <Link href="/login" className="border border-indigo-100 dark:border-slate-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 px-5 py-3.5 rounded-xl font-bold transition-all text-center active:scale-[0.98] text-sm">
                        Login to Account
                    </Link>
                    <Link href="/register" className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white px-5 py-3.5 rounded-xl font-bold transition-all shadow-md shadow-indigo-500/10 active:scale-[0.98] text-center text-sm">
                        Create Free Account
                    </Link>
                </div>
            );
        }
        return (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
                <Link href="/login" className="text-indigo-600 hover:text-indigo-800 transition-colors font-bold px-4 py-3 sm:py-2 rounded-xl sm:rounded-full hover:bg-indigo-50 border border-indigo-100 sm:border-transparent text-center">Login</Link>
                <Link href="/register" className="bg-indigo-600 text-white px-6 py-3 sm:py-2.5 rounded-xl sm:rounded-full hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg active:scale-95 font-bold text-center">Sign Up</Link>
            </div>
        );
    }

    return null;
}
