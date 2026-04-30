"use client";
import { useEffect, useState } from 'react';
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

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        setIsLoggedIn(!!token);
        if (token) {
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/notifications/`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => setNotifications(res.data))
                .catch(err => console.error(err));
        }
    }, [pathname]);

    const handleLogout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setIsLoggedIn(false);
        window.location.href = '/';
    };

    const handleNotificationClick = (n: any) => {
        axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/notifications/${n.id}/read/`, {}, { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } })
            .then(() => {
                setNotifications(notifications.filter(notif => notif.id !== n.id));
                setShowNotifications(false);
                if (n.target_url) {
                    router.push(n.target_url);
                }
            });
    };

    if (isLoggedIn) {
        return (
            <div className="flex items-center space-x-6">
                <div className="relative">
                    <button 
                        onClick={() => setShowNotifications(!showNotifications)}
                        className="relative text-gray-500 hover:text-indigo-600 transition p-1"
                    >
                        <Bell className="w-6 h-6" />
                        {notifications.length > 0 && (
                            <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white"></span>
                        )}
                    </button>
                    {showNotifications && (
                        <div className="absolute right-0 mt-3 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-50">
                            <div className="px-4 py-2 border-b border-gray-50 font-bold text-gray-900">Notifications</div>
                            <div className="max-h-64 overflow-y-auto">
                                {notifications.length === 0 ? (
                                    <div className="px-4 py-6 text-sm text-center text-gray-500">No new notifications</div>
                                ) : (
                                    notifications.map(n => (
                                        <div key={n.id} onClick={() => handleNotificationClick(n)} className="px-4 py-3 hover:bg-gray-50 border-b border-gray-50 last:border-0 text-sm cursor-pointer group">
                                            <p className="text-gray-800 group-hover:text-indigo-600 transition">{n.message}</p>
                                            <div className="flex justify-between items-center mt-2">
                                                <span className="text-xs text-gray-400">{new Date(n.created_at).toLocaleDateString()}</span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
                <Link href="/profile" className={`flex items-center transition-all font-bold text-sm uppercase tracking-wide px-3 py-2 rounded-lg ${pathname === '/profile' ? 'text-indigo-600' : 'text-gray-500 hover:text-indigo-600'}`}>
                    <UserCircle className="w-5 h-5 mr-1.5" /> Profile
                </Link>
                <button onClick={handleLogout} className="text-gray-400 hover:text-rose-600 transition-all text-xs font-black uppercase tracking-widest px-2 py-2">Logout</button>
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
