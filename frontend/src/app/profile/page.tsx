"use client";
import { useEffect, useState, useRef, Suspense } from 'react';
import axios from 'axios';
import { useRouter, useSearchParams } from 'next/navigation';
import ListingCard from '../../components/ListingCard';
import { PlusCircle, UserCircle, MessageCircle, Trash2, CheckCircle2, XCircle, Loader2, Briefcase, Home, Eye, EyeOff, BadgeCheck, Clock, Pencil, Lock, Unlock, Layers, FileText, Search, X, Settings, Inbox, ChevronRight, Shield, KeyRound } from 'lucide-react';
import Link from 'next/link';

function ProfileDashboardContent() {
    const searchParams = useSearchParams();
    const initialTab = (searchParams.get('tab') as any) || 'listings';

    const [listings, setListings] = useState<any[]>([]);
    const [applications, setApplications] = useState<any[]>([]);
    const [roomApplications, setRoomApplications] = useState<any[]>([]);
    const [savedListings, setSavedListings] = useState<any[]>([]);
    const [chats, setChats] = useState<any[]>([]);
    const [receivedApps, setReceivedApps] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<'listings' | 'applications' | 'room-applications' | 'received' | 'saved' | 'messages' | 'settings'>(initialTab);
    const [listingFilter, setListingFilter] = useState<'all' | 'job' | 'room'>('all');
    const [chatFilter, setChatFilter] = useState<'all' | 'job' | 'room'>('all');
    const [chatVisits, setChatVisits] = useState<Record<string, number>>({});
    // Per-tab search inputs (kept separate so switching tabs doesn't carry stale searches across)
    const [listingSearch, setListingSearch] = useState('');
    const [applicationSearch, setApplicationSearch] = useState('');
    const [roomApplicationSearch, setRoomApplicationSearch] = useState('');
    const [savedSearch, setSavedSearch] = useState('');
    const [chatSearch, setChatSearch] = useState('');
    // Status filters for applications + type filter for saved
    const [appStatusFilter, setAppStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
    const [roomAppStatusFilter, setRoomAppStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
    const [savedFilter, setSavedFilter] = useState<'all' | 'job' | 'room'>('all');
    const [receivedSearch, setReceivedSearch] = useState('');
    const [receivedStatusFilter, setReceivedStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
    const [receivedTypeFilter, setReceivedTypeFilter] = useState<'all' | 'job' | 'room'>('all');
    const [loading, setLoading] = useState(true);
    const [dataLoading, setDataLoading] = useState(true);
    const [profile, setProfile] = useState<any>({});
    
    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        display_name: '',
        location: '',
        phone_number: '',
        contact_email: '',
        company_name: '',
        show_email: false,
        show_phone: false
    });
    const [saveLoading, setSaveLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

    // Change password state
    const [pwdCurrent, setPwdCurrent] = useState('');
    const [pwdNew, setPwdNew] = useState('');
    const [pwdConfirm, setPwdConfirm] = useState('');
    const [pwdShowCurrent, setPwdShowCurrent] = useState(false);
    const [pwdShowNew, setPwdShowNew] = useState(false);
    const [pwdShowConfirm, setPwdShowConfirm] = useState(false);
    const [pwdLoading, setPwdLoading] = useState(false);
    const [pwdMessage, setPwdMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
    const router = useRouter();
    const settingsRef = useRef<HTMLDivElement>(null);

    const matchesText = (q: string, ...fields: any[]) => {
        const needle = q.trim().toLowerCase();
        if (!needle) return true;
        return fields.some(f => typeof f === 'string' && f.toLowerCase().includes(needle));
    };

    const statusEq = (filter: string, status: string) => {
        if (filter === 'all') return true;
        return (status || '').toLowerCase() === filter;
    };

    const filteredListings = listings.filter(item =>
        (listingFilter === 'all' || item.type === listingFilter) &&
        matchesText(listingSearch, item.title, item.location)
    );

    const filteredApplications = applications.filter(app =>
        statusEq(appStatusFilter, app.status) &&
        matchesText(applicationSearch, app.job_title, app.job_location)
    );

    const filteredRoomApplications = roomApplications.filter(app =>
        statusEq(roomAppStatusFilter, app.status) &&
        matchesText(roomApplicationSearch, app.room_title, app.room_location)
    );

    const filteredSaved = savedListings.filter(item =>
        (savedFilter === 'all' || item.type === savedFilter) &&
        matchesText(savedSearch, item.title, item.location)
    );

    const isChatUnread = (chat: any) => {
        if (!chat?.last_message_time) return false;
        if (chat.sender && profile.display_name && chat.sender === profile.display_name) return false;
        const visited = chatVisits[chat.room_name] || 0;
        const lastMsg = new Date(chat.last_message_time).getTime();
        return !isNaN(lastMsg) && lastMsg > visited;
    };

    const filteredChats = chats.filter(c =>
        (chatFilter === 'all' || c.room_name?.startsWith(`${chatFilter}_`)) &&
        matchesText(chatSearch, c.title, c.last_message)
    );

    const filteredReceived = receivedApps.filter(a =>
        statusEq(receivedStatusFilter, a.status) &&
        (receivedTypeFilter === 'all' || a.listing_type === receivedTypeFilter) &&
        matchesText(receivedSearch, a.applicant_name, a.applicant_email, a.listing_title)
    );

    const receivedPendingCount = receivedApps.filter(a => (a.status || '').toLowerCase() === 'pending').length;

    const handleWithdrawApplication = async (app: any, kind: 'job' | 'room') => {
        if (!confirm('Withdraw this application? This cannot be undone.')) return;
        const token = localStorage.getItem('access_token');
        if (!token) return;
        const slugOrId = kind === 'job' ? (app.job_slug || app.job) : (app.room_slug || app.room);
        try {
            await axios.delete(
                `${process.env.NEXT_PUBLIC_API_URL}/api/${kind === 'job' ? 'jobs' : 'rooms'}/${slugOrId}/my-application/`,
                { headers: { Authorization: `Bearer ${token}` } },
            );
            if (kind === 'job') {
                setApplications(prev => prev.filter(a => a.id !== app.id));
            } else {
                setRoomApplications(prev => prev.filter(a => a.id !== app.id));
            }
        } catch (err: any) {
            alert(err?.response?.data?.detail || 'Failed to withdraw application.');
        }
    };

    const handleReceivedStatusChange = (app: any, status: string) => {
        const token = localStorage.getItem('access_token');
        if (!token) return;
        const endpoint = app.listing_type === 'job'
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/applications/${app.id}/status/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/room-applications/${app.id}/status/`;
        axios.put(endpoint, { status }, { headers: { Authorization: `Bearer ${token}` } })
            .then(() => {
                setReceivedApps(prev => prev.map(a =>
                    (a.id === app.id && a.listing_type === app.listing_type) ? { ...a, status } : a
                ));
            })
            .catch(() => alert('Failed to update status'));
    };

    const chatCounts = {
        all: chats.length,
        job: chats.filter(c => c.room_name?.startsWith('job_')).length,
        room: chats.filter(c => c.room_name?.startsWith('room_')).length,
    };
    const chatUnreadCounts = {
        all: chats.filter(isChatUnread).length,
        job: chats.filter(c => c.room_name?.startsWith('job_') && isChatUnread(c)).length,
        room: chats.filter(c => c.room_name?.startsWith('room_') && isChatUnread(c)).length,
    };

    const timeAgo = (iso?: string) => {
        if (!iso) return '';
        const t = new Date(iso).getTime();
        if (isNaN(t)) return '';
        const diff = Math.max(0, Date.now() - t);
        const min = Math.floor(diff / 60000);
        if (min < 1) return 'now';
        if (min < 60) return `${min}m`;
        const hr = Math.floor(min / 60);
        if (hr < 24) return `${hr}h`;
        const day = Math.floor(hr / 24);
        if (day < 7) return `${day}d`;
        return new Date(iso).toLocaleDateString();
    };

    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab && ['listings', 'applications', 'room-applications', 'received', 'saved', 'messages', 'settings'].includes(tab)) {
            setActiveTab(tab as any);
        }
    }, [searchParams]);

    useEffect(() => {
        if (activeTab === 'settings' && settingsRef.current) {
            settingsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, [activeTab]);

    // Hydrate chat-visit timestamps from localStorage on mount
    useEffect(() => {
        try {
            const raw = localStorage.getItem('settleau_chat_visits');
            if (raw) setChatVisits(JSON.parse(raw));
        } catch {}
    }, []);

    // When the user opens the Messages tab, refresh both the chats list and visit timestamps
    // (timestamps may have been updated in another tab while a chat was open).
    useEffect(() => {
        if (activeTab !== 'messages') return;
        const token = localStorage.getItem('access_token');
        if (token) {
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/my-chats/`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => setChats(res.data))
                .catch(err => console.error('Failed to refresh chats:', err));
        }
        try {
            const raw = localStorage.getItem('settleau_chat_visits');
            if (raw) setChatVisits(JSON.parse(raw));
        } catch {}
    }, [activeTab]);

    useEffect(() => {
        if (statusMessage && statusMessage.type === 'success') {
            const timer = setTimeout(() => setStatusMessage(null), 5000);
            return () => clearTimeout(timer);
        }
    }, [statusMessage]);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            router.push('/login');
            return;
        }

        const headers = { Authorization: `Bearer ${token}` };
        const API = process.env.NEXT_PUBLIC_API_URL;

        // 1. Profile is the only blocking call (needed for the welcome banner + form).
        axios.get(`${API}/api/profile/`, { headers })
            .then(profRes => {
                setProfile(profRes.data);
                setFormData({
                    first_name: profRes.data.first_name || '',
                    last_name: profRes.data.last_name || '',
                    display_name: profRes.data.display_name || '',
                    location: profRes.data.location || '',
                    phone_number: profRes.data.phone_number || '',
                    contact_email: profRes.data.contact_email || '',
                    company_name: profRes.data.company_name || '',
                    show_email: profRes.data.show_email || false,
                    show_phone: profRes.data.show_phone || false
                });
                setLoading(false);
            })
            .catch(err => {
                console.error('Profile fetch failed:', err);
                if (err.response?.status === 401) {
                    localStorage.removeItem('access_token');
                    router.push('/login');
                }
                setLoading(false);
                setDataLoading(false);
            });

        // 2. Each tab's data fetches independently — no Promise.all.
        // The slowest endpoint (chat history scan) no longer blocks the others;
        // each tab renders the moment its own endpoint responds.
        const fetchTab = (path: string, setter: (data: any) => void) =>
            axios.get(`${API}${path}`, { headers })
                .then(res => setter(res.data))
                .catch(err => console.error(`Fetch failed for ${path}:`, err));

        // Fire-and-forget; mark dataLoading false as soon as the fastest one returns
        // so the empty-state spinners stop, and the rest stream in.
        let firstResolved = false;
        const markFirstResolved = () => {
            if (!firstResolved) {
                firstResolved = true;
                setDataLoading(false);
            }
        };

        const wrap = (p: Promise<any>) => p.finally(markFirstResolved);

        wrap(fetchTab('/api/listings/my/', setListings));
        wrap(fetchTab('/api/listings/my-applications/', setApplications));
        wrap(fetchTab('/api/listings/my-room-applications/', setRoomApplications));
        wrap(fetchTab('/api/listings/saved/', setSavedListings));
        wrap(fetchTab('/api/chat/my-chats/', setChats));
        wrap(fetchTab('/api/listings/received-applications/', setReceivedApps));
    }, [router]);

    // Refetch received applications when its tab activates so newly-received apps appear without a page reload
    useEffect(() => {
        if (activeTab !== 'received') return;
        const token = localStorage.getItem('access_token');
        if (!token) return;
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/received-applications/`, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => setReceivedApps(res.data))
            .catch(err => console.error('Failed to refresh received applications:', err));
    }, [activeTab]);

    const handleChangePassword = async () => {
        setPwdMessage(null);
        if (pwdNew.length < 8) {
            setPwdMessage({ type: 'error', text: 'New password must be at least 8 characters.' });
            return;
        }
        if (pwdNew !== pwdConfirm) {
            setPwdMessage({ type: 'error', text: "New passwords don't match." });
            return;
        }
        setPwdLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/api/change-password/`,
                { current_password: pwdCurrent, new_password: pwdNew, confirm_password: pwdConfirm },
                { headers: { Authorization: `Bearer ${token}` } },
            );
            setPwdMessage({ type: 'success', text: 'Password updated successfully.' });
            setPwdCurrent('');
            setPwdNew('');
            setPwdConfirm('');
        } catch (err: any) {
            setPwdMessage({ type: 'error', text: err?.response?.data?.error || 'Failed to update password.' });
        } finally {
            setPwdLoading(false);
        }
    };

    const handleSaveProfile = async () => {
        setSaveLoading(true);
        setStatusMessage(null);
        try {
            const token = localStorage.getItem('access_token');
            const res = await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, formData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            setProfile({
                ...profile,
                ...formData,
                is_contact_email_verified: res.data.is_contact_email_verified
            });
            
            let successText = "Profile updated successfully!";
            if (formData.contact_email && !res.data.is_contact_email_verified) {
                successText += " A verification link has been sent to your new email.";
            }
            setStatusMessage({ type: 'success', text: successText });
        } catch (err) {
            setStatusMessage({ type: 'error', text: "Failed to update profile. Please try again." });
        } finally {
            setSaveLoading(false);
        }
    };

    const handleDelete = (id: string, type: string, e: any) => {
        e.preventDefault();
        e.stopPropagation();
        if (confirm("Are you sure you want to delete this listing?")) {
            const token = localStorage.getItem('access_token');
            const endpoint = type === 'job' ? 'jobs' : 'rooms';
            axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/api/${endpoint}/${id}/`, {
                headers: { Authorization: `Bearer ${token}` }
            }).then(() => {
                setListings(listings.filter(l => l.id !== id));
            });
        }
    };

    const handleToggleStatus = (id: string, type: string, isActive: boolean) => {
        const newStatus = !isActive;
        const action = newStatus ? "Re-open" : "Close";
        if (confirm(`${action} this listing?`)) {
            const token = localStorage.getItem('access_token');
            const endpoint = type === 'job' ? 'jobs' : 'rooms';
            axios.patch(`${process.env.NEXT_PUBLIC_API_URL}/api/${endpoint}/${id}/`, 
                { is_active: newStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            ).then(() => {
                setListings(listings.map(l => l.id === id ? { ...l, is_active: newStatus } : l));
            });
        }
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString();
    };

    const slugify = (text: string) => {
        return text.toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/[-\s]+/g, '-')
            .trim();
    };

    const statusBadgeClass = (status: string) => {
        const s = (status || '').toLowerCase();
        if (s === 'approved' || s === 'accepted')
            return 'bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
        if (s === 'rejected' || s === 'declined')
            return 'bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
        return 'bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
    };

    const buildChatHref = (kind: 'job' | 'room', listingSlug: string | undefined, listingId: any, title: string) => {
        const slugOrId = listingSlug || listingId;
        const tech = `${kind}_${slugOrId}_user_${profile.id}`;
        return `/chat/${slugify(title || kind)}--${tech}?from=${kind === 'job' ? 'applications' : 'room-applications'}`;
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400 font-bold">Loading your dashboard...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-12 px-4 font-sans">
            <div className="max-w-6xl mx-auto">
                {/* Welcome Banner */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 p-6 md:p-8 mb-6 md:mb-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center space-x-4 md:space-x-6">
                        <div className="p-1 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-full shrink-0">
                            <div className="bg-white dark:bg-slate-900 p-1 rounded-full">
                                <UserCircle className="w-12 h-12 md:w-20 md:h-20 text-indigo-600" />
                            </div>
                        </div>
                        <div>
                            <h1 className="text-xl md:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight flex items-center gap-2 flex-wrap">
                                <span>Welcome, {profile.display_name || profile.first_name || 'User'}</span>
                                {profile.is_verified && (
                                    <span title="Verified user" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] md:text-xs font-black uppercase tracking-wider">
                                        <BadgeCheck className="w-3.5 h-3.5 md:w-4 md:h-4" />
                                        Verified
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('settings')}
                                    aria-label="Profile settings"
                                    title="Profile settings"
                                    className="ml-1 inline-flex items-center justify-center w-8 h-8 md:w-9 md:h-9 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-300 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-600 transition-colors active:scale-95"
                                >
                                    <Settings className="w-4 h-4 md:w-[18px] md:h-[18px]" />
                                </button>
                                {profile.is_staff && (
                                    <a
                                        href={`${process.env.NEXT_PUBLIC_API_URL}/admin/`}
                                        target="_blank"
                                        rel="noreferrer"
                                        aria-label="Open admin console"
                                        title="Admin console"
                                        className="inline-flex items-center justify-center w-8 h-8 md:w-9 md:h-9 rounded-xl bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 transition-colors active:scale-95"
                                    >
                                        <Shield className="w-4 h-4 md:w-[18px] md:h-[18px]" />
                                    </a>
                                )}
                            </h1>
                            <p className="text-xs md:text-base text-gray-500 dark:text-slate-400 font-medium">Manage your active listings and profile preferences</p>
                        </div>
                    </div>
                    <Link href="/post" className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 md:py-4 rounded-xl md:rounded-2xl font-black transition-all shadow-lg hover:shadow-xl flex items-center justify-center group">
                        <PlusCircle className="w-5 h-5 mr-2 group-hover:rotate-90 transition-transform duration-300" /> Add New Post
                    </Link>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-gray-200 dark:border-slate-700 mb-6 md:mb-8 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                    <button 
                        onClick={() => setActiveTab('listings')}
                        className={`px-4 md:px-6 py-3 md:py-4 font-bold text-[10px] md:text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'listings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-600'}`}
                    >
                        My Listings ({listings.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('applications')}
                        className={`px-4 md:px-6 py-3 md:py-4 font-bold text-[10px] md:text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'applications' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-600'}`}
                    >
                        Jobs Applied ({applications.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('room-applications')}
                        className={`px-4 md:px-6 py-3 md:py-4 font-bold text-[10px] md:text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'room-applications' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-600'}`}
                    >
                        Rooms Applied ({roomApplications.length})
                    </button>
                    {receivedApps.length > 0 && (
                        <button
                            onClick={() => setActiveTab('received')}
                            className={`relative px-4 md:px-6 py-3 md:py-4 font-bold text-[10px] md:text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap flex items-center ${activeTab === 'received' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-600'}`}
                        >
                            <Inbox className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" /> Applicants ({receivedApps.length})
                            {receivedPendingCount > 0 && (
                                <span className="ml-1.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-black flex items-center justify-center shadow-sm">
                                    {receivedPendingCount > 9 ? '9+' : receivedPendingCount}
                                </span>
                            )}
                        </button>
                    )}
                    <button
                        onClick={() => setActiveTab('saved')}
                        className={`px-4 md:px-6 py-3 md:py-4 font-bold text-[10px] md:text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'saved' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-600'}`}
                    >
                        Saved ({savedListings.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('messages')}
                        className={`relative px-4 md:px-6 py-3 md:py-4 font-bold text-[10px] md:text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap flex items-center ${activeTab === 'messages' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-600'}`}
                    >
                        <MessageCircle className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" /> Messages ({chats.length})
                        {chatUnreadCounts.all > 0 && (
                            <span className="ml-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow-sm">
                                {chatUnreadCounts.all > 9 ? '9+' : chatUnreadCounts.all}
                            </span>
                        )}
                    </button>
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`px-4 md:px-6 py-3 md:py-4 font-bold text-[10px] md:text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'settings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-600'}`}
                    >
                        Settings
                    </button>
                </div>
                
                {/* Content Sections - Using isolated blocks to prevent leakage */}

                {/* Received Applications (Applicants) Tab */}
                {activeTab === 'received' && (
                    receivedApps.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-12 text-center shadow-sm">
                            <Inbox className="w-16 h-16 text-indigo-200 dark:text-indigo-500/30 mx-auto mb-4" />
                            <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No applicants yet</h3>
                            <p className="text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto">When people apply to your job or room listings, they'll show up here.</p>
                        </div>
                    ) : (
                        <>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4 md:mb-6">
                            <div className="relative flex-1 min-w-0 sm:max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                <input
                                    type="text"
                                    value={receivedSearch}
                                    onChange={e => setReceivedSearch(e.target.value)}
                                    placeholder="Search applicant or listing..."
                                    className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                />
                                {receivedSearch && (
                                    <button type="button" onClick={() => setReceivedSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <div className="flex flex-col xs:flex-row sm:flex-row gap-2 sm:ml-auto">
                                {/* Status filter */}
                                <div className="grid grid-cols-4 sm:flex items-stretch sm:items-center gap-1 sm:gap-2 bg-white dark:bg-slate-900 p-1.5 sm:p-2 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                    {([
                                        { id: 'all',      label: 'All',      Icon: Layers,        activeBg: 'bg-indigo-600' },
                                        { id: 'pending',  label: 'Pending',  Icon: Clock,         activeBg: 'bg-amber-500' },
                                        { id: 'approved', label: 'Approved', Icon: CheckCircle2,  activeBg: 'bg-emerald-500' },
                                        { id: 'rejected', label: 'Rejected', Icon: XCircle,       activeBg: 'bg-rose-500' },
                                    ] as const).map(({ id, label, Icon, activeBg }) => {
                                        const active = receivedStatusFilter === id;
                                        const count = id === 'all' ? receivedApps.length : receivedApps.filter(a => (a.status || '').toLowerCase() === id).length;
                                        return (
                                            <button
                                                key={id}
                                                onClick={() => setReceivedStatusFilter(id)}
                                                aria-pressed={active}
                                                title={label}
                                                className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3.5 py-2 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all min-w-0 ${
                                                    active ? `${activeBg} text-white shadow-md dark:shadow-none` : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                                }`}
                                            >
                                                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                                                <span className="hidden sm:inline truncate">{label}</span>
                                                <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/25 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                {/* Type filter */}
                                <div className="grid grid-cols-3 sm:flex items-stretch sm:items-center gap-1 sm:gap-2 bg-white dark:bg-slate-900 p-1.5 sm:p-2 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                    {[
                                        { id: 'all',  label: 'All',   Icon: Layers,    count: receivedApps.length },
                                        { id: 'job',  label: 'Jobs',  Icon: Briefcase, count: receivedApps.filter(a => a.listing_type === 'job').length },
                                        { id: 'room', label: 'Rooms', Icon: Home,      count: receivedApps.filter(a => a.listing_type === 'room').length },
                                    ].map(({ id, label, Icon, count }) => {
                                        const active = receivedTypeFilter === id;
                                        return (
                                            <button
                                                key={id}
                                                onClick={() => setReceivedTypeFilter(id as any)}
                                                aria-pressed={active}
                                                className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-black transition-all min-w-0 ${
                                                    active ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20 dark:shadow-none' : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                                }`}
                                            >
                                                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                                                <span className="hidden sm:inline truncate">{label}</span>
                                                <span className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {filteredReceived.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                                <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 mb-1">No applicants match</h3>
                                <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Try a different keyword or filter.</p>
                            </div>
                        ) : (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800">
                                {filteredReceived.map(app => {
                                    const isJobApp = app.listing_type === 'job';
                                    const initials = (app.applicant_name || '').match(/\b\w/g)?.slice(0, 2).join('').toUpperCase() || '?';
                                    const detailHref = `/listing/${app.listing_type}/${app.listing_slug || app.listing_id}/applications`;
                                    const chatHref = `/chat/${slugify(app.listing_title || '')}--${app.listing_type}_${app.listing_slug || app.listing_id}_user_${app.applicant_id}`;
                                    return (
                                        <div key={`${app.listing_type}-${app.id}`} className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4 p-4 md:p-5 hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                                            <div className="flex items-center gap-3 md:gap-4 flex-1 min-w-0">
                                                <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-xs md:text-sm shadow-sm shrink-0">
                                                    {initials}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className="text-sm md:text-base font-black text-gray-900 dark:text-slate-100 truncate">{app.applicant_name || 'Anonymous'}</span>
                                                        {app.applicant_is_verified && <BadgeCheck className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />}
                                                        <span className={`px-2 py-0.5 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest shrink-0 ${statusBadgeClass(app.status)}`}>{app.status || 'pending'}</span>
                                                    </div>
                                                    <p className="flex items-center gap-1.5 text-[11px] md:text-xs text-gray-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                                                        <span className={`text-[9px] uppercase tracking-widest font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                                                            isJobApp ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300' : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                                        }`}>{isJobApp ? 'Job' : 'Room'}</span>
                                                        <span className="truncate">{app.listing_title}</span>
                                                    </p>
                                                    <p className="flex items-center gap-1.5 text-[11px] text-gray-400 dark:text-slate-500 font-medium mt-0.5">
                                                        <Clock className="w-3 h-3" /> {formatDate(app.applied_at)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 md:shrink-0 flex-wrap">
                                                {(app.status || '').toLowerCase() === 'pending' && (
                                                    <>
                                                        <button onClick={() => handleReceivedStatusChange(app, 'Approved')} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors">
                                                            <CheckCircle2 className="w-4 h-4" /> Approve
                                                        </button>
                                                        <button onClick={() => handleReceivedStatusChange(app, 'Rejected')} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors">
                                                            <XCircle className="w-4 h-4" /> Reject
                                                        </button>
                                                    </>
                                                )}
                                                <Link href={chatHref} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm">
                                                    <MessageCircle className="w-4 h-4" /> Chat
                                                </Link>
                                                <Link href={detailHref} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors" title="Open full applicant detail">
                                                    <ChevronRight className="w-4 h-4" />
                                                </Link>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        </>
                    )
                )}

                {/* Settings Tab */}
                {activeTab === 'settings' && (
                    <div ref={settingsRef} className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-6 md:p-10 shadow-sm scroll-mt-24">
                        <div className="mb-8 md:mb-10">
                            <h2 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100">Profile Settings</h2>
                            <p className="text-sm md:text-base text-gray-500 dark:text-slate-400 font-medium mb-6">Customize how you appear to others on SettleAU</p>
                            
                            {statusMessage && (
                                <div className={`mb-6 p-4 rounded-xl md:rounded-2xl flex items-center shadow-lg animate-in fade-in slide-in-from-top-4 duration-300 ${statusMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
                                    {statusMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 mr-3 shrink-0" /> : <XCircle className="w-5 h-5 mr-3 shrink-0" />}
                                    <span className="font-bold text-xs md:text-sm">{statusMessage.text}</span>
                                </div>
                            )}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 mb-10">
                            <div className="space-y-6">
                                <h3 className="text-[10px] md:text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Basic Information</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">First Name</label>
                                        <input type="text" value={formData.first_name} onChange={e => setFormData({...formData, first_name: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="First Name" />
                                    </div>
                                    <div>
                                        <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Last Name</label>
                                        <input type="text" value={formData.last_name} onChange={e => setFormData({...formData, last_name: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Last Name" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Display Name</label>
                                    <input type="text" value={formData.display_name} onChange={e => setFormData({...formData, display_name: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Username" />
                                </div>
                                <div>
                                    <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Organisation / Company Name</label>
                                    <input type="text" value={formData.company_name} onChange={e => setFormData({...formData, company_name: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Company Ltd." />
                                </div>
                                <div>
                                    <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Location</label>
                                    <input type="text" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Darwin, NT" />
                                </div>
                            </div>

                            <div className="space-y-6">
                                <h3 className="text-[10px] md:text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Contact & Privacy</h3>
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <label className="text-gray-900 dark:text-slate-100 font-bold text-xs md:text-sm">Contact Email</label>
                                        {profile.is_contact_email_verified ? (
                                            <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">VERIFIED</span>
                                        ) : formData.contact_email && (
                                            <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold">UNVERIFIED</span>
                                        )}
                                    </div>
                                    <input type="email" value={formData.contact_email} onChange={e => setFormData({...formData, contact_email: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="contact@example.com" />
                                    <div className="flex items-center mt-3">
                                        <input type="checkbox" id="show_email" checked={formData.show_email} onChange={e => setFormData({...formData, show_email: e.target.checked})} className="w-4 h-4 md:w-5 md:h-5 rounded border-gray-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500" />
                                        <label htmlFor="show_email" className="ml-2 text-xs md:text-sm text-gray-900 dark:text-slate-100 font-bold">Show email publicly on listings</label>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Phone Number</label>
                                    <input type="text" value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="+61 XXX XXX XXX" />
                                    <div className="flex items-center mt-3">
                                        <input type="checkbox" id="show_phone" checked={formData.show_phone} onChange={e => setFormData({...formData, show_phone: e.target.checked})} className="w-4 h-4 md:w-5 md:h-5 rounded border-gray-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500" />
                                        <label htmlFor="show_phone" className="ml-2 text-xs md:text-sm text-gray-900 dark:text-slate-100 font-bold">Show phone publicly on listings</label>
                                    </div>
                                </div>

                                <div className="p-4 md:p-6 bg-indigo-50 rounded-2xl md:rounded-3xl">
                                    <p className="text-[10px] md:text-xs text-indigo-700 font-bold leading-relaxed">
                                        <strong>Privacy Tip:</strong> Only verified contact information can be shared with other users. If you change your contact email, a new verification link will be sent.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col items-center pt-6 border-t border-gray-100 dark:border-slate-800">
                            <button
                                onClick={handleSaveProfile}
                                disabled={saveLoading}
                                className="w-full md:w-auto bg-indigo-600 text-white font-black py-4 px-12 md:px-20 rounded-xl md:rounded-2xl hover:bg-indigo-700 transition-all shadow-xl hover:shadow-indigo-200 hover:-translate-y-1 disabled:opacity-50 flex items-center justify-center"
                            >
                                {saveLoading && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                                {saveLoading ? 'Updating Profile...' : 'Save Changes'}
                            </button>
                        </div>

                        {/* Change Password */}
                        <div className="mt-10 pt-8 border-t border-gray-100 dark:border-slate-800">
                            <div className="flex items-center gap-3 mb-2">
                                <span className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                                    <KeyRound className="w-5 h-5" />
                                </span>
                                <div>
                                    <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100">Change Password</h3>
                                    <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Update your account password. Use at least 8 characters.</p>
                                </div>
                            </div>

                            {pwdMessage && (
                                <div className={`mt-4 p-3 rounded-xl flex items-start gap-2 text-xs md:text-sm font-bold ${
                                    pwdMessage.type === 'success'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30'
                                        : 'bg-rose-50 text-rose-700 border border-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30'
                                }`}>
                                    {pwdMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <XCircle className="w-4 h-4 mt-0.5 shrink-0" />}
                                    <span>{pwdMessage.text}</span>
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
                                <div>
                                    <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Current Password</label>
                                    <div className="relative">
                                        <input
                                            type={pwdShowCurrent ? 'text' : 'password'}
                                            value={pwdCurrent}
                                            onChange={e => setPwdCurrent(e.target.value)}
                                            placeholder="••••••••"
                                            autoComplete="current-password"
                                            className="w-full p-3 md:p-3.5 pr-11 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-shadow"
                                        />
                                        <button type="button" onClick={() => setPwdShowCurrent(s => !s)} aria-label={pwdShowCurrent ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                            {pwdShowCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">New Password</label>
                                    <div className="relative">
                                        <input
                                            type={pwdShowNew ? 'text' : 'password'}
                                            value={pwdNew}
                                            onChange={e => setPwdNew(e.target.value)}
                                            placeholder="At least 8 characters"
                                            autoComplete="new-password"
                                            className="w-full p-3 md:p-3.5 pr-11 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-shadow"
                                        />
                                        <button type="button" onClick={() => setPwdShowNew(s => !s)} aria-label={pwdShowNew ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                            {pwdShowNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Confirm New Password</label>
                                    <div className="relative">
                                        <input
                                            type={pwdShowConfirm ? 'text' : 'password'}
                                            value={pwdConfirm}
                                            onChange={e => setPwdConfirm(e.target.value)}
                                            placeholder="Re-enter new password"
                                            autoComplete="new-password"
                                            className={`w-full p-3 md:p-3.5 pr-11 bg-gray-50 dark:bg-slate-950 border rounded-xl focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-shadow ${
                                                pwdConfirm && pwdConfirm !== pwdNew
                                                    ? 'border-rose-300 dark:border-rose-500/50'
                                                    : 'border-gray-200 dark:border-slate-700'
                                            }`}
                                        />
                                        <button type="button" onClick={() => setPwdShowConfirm(s => !s)} aria-label={pwdShowConfirm ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                            {pwdShowConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                    {pwdConfirm && pwdConfirm !== pwdNew && (
                                        <p className="mt-1.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">Passwords don't match.</p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-5 flex flex-col md:flex-row md:justify-end gap-2">
                                <button
                                    onClick={handleChangePassword}
                                    disabled={pwdLoading || !pwdNew || pwdNew !== pwdConfirm}
                                    className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black px-8 py-3 rounded-xl shadow-md transition-all"
                                >
                                    {pwdLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                                    {pwdLoading ? 'Updating...' : 'Update Password'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Messages Tab */}
                {activeTab === 'messages' && (
                    chats.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-12 text-center shadow-sm">
                            <MessageCircle className="w-16 h-16 text-indigo-200 dark:text-indigo-500/30 mx-auto mb-4" />
                            <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No conversations yet</h3>
                            <p className="text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto">Start chatting with sellers or job posters to see your messages here.</p>
                        </div>
                    ) : (
                        <>
                            {/* Toolbar: search (left) + filter (right) */}
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4 md:mb-6">
                                <div className="relative flex-1 min-w-0 sm:max-w-md">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                    <input
                                        type="text"
                                        value={chatSearch}
                                        onChange={e => setChatSearch(e.target.value)}
                                        placeholder="Search conversations..."
                                        className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                    />
                                    {chatSearch && (
                                        <button type="button" onClick={() => setChatSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                            <X className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 sm:gap-2 sm:ml-auto bg-white dark:bg-slate-900 p-1.5 sm:p-2 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                {[
                                    { id: 'all',  label: 'All',   Icon: Layers,    count: chatCounts.all,  unread: chatUnreadCounts.all },
                                    { id: 'job',  label: 'Jobs',  Icon: Briefcase, count: chatCounts.job,  unread: chatUnreadCounts.job },
                                    { id: 'room', label: 'Rooms', Icon: Home,      count: chatCounts.room, unread: chatUnreadCounts.room },
                                ].map(({ id, label, Icon, count, unread }) => {
                                    const active = chatFilter === id;
                                    return (
                                        <button
                                            key={id}
                                            onClick={() => setChatFilter(id as any)}
                                            aria-pressed={active}
                                            className={`relative flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-sm font-black transition-all min-w-0 ${
                                                active
                                                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20 dark:shadow-none'
                                                    : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                                            <span className="truncate">{label}</span>
                                            <span className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>
                                                {count}
                                            </span>
                                            {unread > 0 && (
                                                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center shadow-md ring-2 ring-white dark:ring-slate-900">
                                                    {unread > 9 ? '9+' : unread}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                            </div>

                            {filteredChats.length === 0 ? (
                                <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                                    <MessageCircle className="w-12 h-12 md:w-14 md:h-14 text-indigo-200 dark:text-indigo-500/30 mx-auto mb-3" />
                                    <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 mb-1">{chatSearch.trim() ? 'No conversations match your search' : `No ${chatFilter === 'all' ? '' : chatFilter + ' '}conversations`}</h3>
                                    <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">{chatSearch.trim() ? 'Try a different keyword or clear the search.' : 'Try switching filters above.'}</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-3 md:gap-4">
                                    {filteredChats.map(chat => {
                                        const unread = isChatUnread(chat);
                                        const isJob = chat.room_name?.startsWith('job_');
                                        const fromMe = chat.sender && profile.display_name && chat.sender === profile.display_name;
                                        return (
                                            <Link
                                                key={chat.room_name}
                                                href={`/chat/${slugify(chat.title)}--${chat.room_name}?from=messages`}
                                                className={`bg-white dark:bg-slate-900 p-3.5 md:p-4 rounded-2xl border transition-all flex items-center gap-3 md:gap-4 group min-w-0 ${
                                                    unread
                                                        ? 'border-indigo-200 dark:border-indigo-500/30 shadow-md ring-1 ring-indigo-500/10'
                                                        : 'border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md'
                                                }`}
                                            >
                                                {/* Type avatar with unread dot */}
                                                <div className={`relative w-11 h-11 md:w-12 md:h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                                                    isJob
                                                        ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                                                        : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                                                }`}>
                                                    {isJob ? <Briefcase className="w-5 h-5" /> : <Home className="w-5 h-5" />}
                                                    {unread && (
                                                        <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full ring-2 ring-white dark:ring-slate-900" aria-label="Unread" />
                                                    )}
                                                </div>

                                                {/* Title + last message + meta */}
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                                                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                                            <span className={`text-[9px] md:text-[10px] uppercase tracking-widest font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                                                                isJob
                                                                    ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                                                                    : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                                            }`}>{isJob ? 'Job' : 'Room'}</span>
                                                            <h4 className={`text-sm md:text-base text-gray-900 dark:text-slate-100 truncate min-w-0 ${unread ? 'font-black' : 'font-bold'}`}>
                                                                {chat.title}
                                                            </h4>
                                                        </div>
                                                        <span className="text-[10px] md:text-xs text-gray-400 dark:text-slate-500 font-bold shrink-0 tabular-nums">
                                                            {timeAgo(chat.last_message_time)}
                                                        </span>
                                                    </div>
                                                    <p className={`text-xs md:text-sm truncate min-w-0 ${unread ? 'text-gray-800 dark:text-slate-100 font-bold' : 'text-gray-500 dark:text-slate-400 font-medium'}`}>
                                                        {fromMe && <span className="text-indigo-500 dark:text-indigo-400 mr-1 font-black">You:</span>}
                                                        {chat.last_message || 'Start chatting'}
                                                    </p>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    )
                )}

                {/* Job Applications Tab */}
                {activeTab === 'applications' && (
                    applications.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                            <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4">
                                <PlusCircle className="w-6 h-6 md:w-8 md:h-8 text-gray-300 dark:text-slate-600" />
                            </div>
                            <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No applications found</h3>
                            <p className="text-sm md:text-base text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto">You haven't applied to any jobs yet. Browse listings to get started!</p>
                        </div>
                    ) : (
                        <>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4 md:mb-6">
                            <div className="relative flex-1 min-w-0 sm:max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                <input
                                    type="text"
                                    value={applicationSearch}
                                    onChange={e => setApplicationSearch(e.target.value)}
                                    placeholder="Search jobs you applied to..."
                                    className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                />
                                {applicationSearch && (
                                    <button type="button" onClick={() => setApplicationSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <div className="grid grid-cols-4 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1 sm:gap-2 sm:ml-auto bg-white dark:bg-slate-900 p-1.5 sm:p-2 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                {([
                                    { id: 'all',      label: 'All',      Icon: Layers,        activeBg: 'bg-indigo-600' },
                                    { id: 'pending',  label: 'Pending',  Icon: Clock,         activeBg: 'bg-amber-500' },
                                    { id: 'approved', label: 'Approved', Icon: CheckCircle2,  activeBg: 'bg-emerald-500' },
                                    { id: 'rejected', label: 'Rejected', Icon: XCircle,       activeBg: 'bg-rose-500' },
                                ] as const).map(({ id, label, Icon, activeBg }) => {
                                    const active = appStatusFilter === id;
                                    const count = id === 'all' ? applications.length : applications.filter(a => (a.status || '').toLowerCase() === id).length;
                                    return (
                                        <button
                                            key={id}
                                            onClick={() => setAppStatusFilter(id)}
                                            aria-pressed={active}
                                            title={label}
                                            className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3.5 py-2 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all min-w-0 ${
                                                active
                                                    ? `${activeBg} text-white shadow-md dark:shadow-none`
                                                    : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                                            <span className="hidden sm:inline truncate">{label}</span>
                                            <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/25 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {filteredApplications.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                                <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 mb-1">No applications match</h3>
                                <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Try a different keyword or status filter.</p>
                            </div>
                        ) : (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800">
                            {filteredApplications.map(app => (
                                <div key={app.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 md:p-5 hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                                    <div className="hidden sm:flex w-10 h-10 md:w-11 md:h-11 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 items-center justify-center shrink-0">
                                        <Briefcase className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-1 min-w-0">
                                            <h4 className="text-sm md:text-base font-black text-gray-900 dark:text-slate-100 truncate min-w-0 max-w-full">{app.job_title}</h4>
                                            <span className={`px-2 py-0.5 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest shrink-0 ${statusBadgeClass(app.status)}`}>
                                                {app.status || 'pending'}
                                            </span>
                                        </div>
                                        <p className="flex items-center gap-1.5 text-gray-500 dark:text-slate-400 font-medium text-[11px] md:text-xs">
                                            <Clock className="w-3 h-3" /> Applied on {formatDate(app.applied_at || app.created_at)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 sm:shrink-0 flex-wrap">
                                        <Link
                                            href={`/listing/job/${app.job_slug || app.job}?from=applications`}
                                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors"
                                        >
                                            <Eye className="w-4 h-4" /> View
                                        </Link>
                                        <Link
                                            href={buildChatHref('job', app.job_slug, app.job, app.job_title)}
                                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                                        >
                                            <MessageCircle className="w-4 h-4" /> Chat
                                        </Link>
                                        <button
                                            onClick={() => handleWithdrawApplication(app, 'job')}
                                            title="Withdraw application"
                                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 dark:text-rose-300 border border-rose-100 dark:border-rose-500/30 transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" /> Withdraw
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        )}
                        </>
                    )
                )}

                {/* Room Applications Tab */}
                {activeTab === 'room-applications' && (
                    roomApplications.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                            <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4">
                                <PlusCircle className="w-6 h-6 md:w-8 md:h-8 text-gray-300 dark:text-slate-600" />
                            </div>
                            <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No room applications found</h3>
                            <p className="text-sm md:text-base text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto">You haven't applied for any rooms yet. Browse listings to find your next home!</p>
                        </div>
                    ) : (
                        <>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4 md:mb-6">
                            <div className="relative flex-1 min-w-0 sm:max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                <input
                                    type="text"
                                    value={roomApplicationSearch}
                                    onChange={e => setRoomApplicationSearch(e.target.value)}
                                    placeholder="Search rooms you applied to..."
                                    className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                />
                                {roomApplicationSearch && (
                                    <button type="button" onClick={() => setRoomApplicationSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <div className="grid grid-cols-4 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1 sm:gap-2 sm:ml-auto bg-white dark:bg-slate-900 p-1.5 sm:p-2 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                {([
                                    { id: 'all',      label: 'All',      Icon: Layers,        activeBg: 'bg-indigo-600' },
                                    { id: 'pending',  label: 'Pending',  Icon: Clock,         activeBg: 'bg-amber-500' },
                                    { id: 'approved', label: 'Approved', Icon: CheckCircle2,  activeBg: 'bg-emerald-500' },
                                    { id: 'rejected', label: 'Rejected', Icon: XCircle,       activeBg: 'bg-rose-500' },
                                ] as const).map(({ id, label, Icon, activeBg }) => {
                                    const active = roomAppStatusFilter === id;
                                    const count = id === 'all' ? roomApplications.length : roomApplications.filter(a => (a.status || '').toLowerCase() === id).length;
                                    return (
                                        <button
                                            key={id}
                                            onClick={() => setRoomAppStatusFilter(id)}
                                            aria-pressed={active}
                                            title={label}
                                            className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3.5 py-2 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all min-w-0 ${
                                                active
                                                    ? `${activeBg} text-white shadow-md dark:shadow-none`
                                                    : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                                            <span className="hidden sm:inline truncate">{label}</span>
                                            <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/25 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {filteredRoomApplications.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                                <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 mb-1">No room applications match</h3>
                                <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Try a different keyword or status filter.</p>
                            </div>
                        ) : (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800">
                            {filteredRoomApplications.map(app => (
                                <div key={app.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 md:p-5 hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                                    <div className="hidden sm:flex w-10 h-10 md:w-11 md:h-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 items-center justify-center shrink-0">
                                        <Home className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-1 min-w-0">
                                            <h4 className="text-sm md:text-base font-black text-gray-900 dark:text-slate-100 truncate min-w-0 max-w-full">{app.room_title}</h4>
                                            <span className={`px-2 py-0.5 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest shrink-0 ${statusBadgeClass(app.status)}`}>
                                                {app.status || 'pending'}
                                            </span>
                                        </div>
                                        <p className="flex items-center gap-1.5 text-gray-500 dark:text-slate-400 font-medium text-[11px] md:text-xs">
                                            <Clock className="w-3 h-3" /> Applied on {formatDate(app.applied_at || app.created_at)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 sm:shrink-0 flex-wrap">
                                        <Link
                                            href={`/listing/room/${app.room_slug || app.room}?from=room-applications`}
                                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors"
                                        >
                                            <Eye className="w-4 h-4" /> View
                                        </Link>
                                        <Link
                                            href={buildChatHref('room', app.room_slug, app.room, app.room_title)}
                                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                                        >
                                            <MessageCircle className="w-4 h-4" /> Chat
                                        </Link>
                                        <button
                                            onClick={() => handleWithdrawApplication(app, 'room')}
                                            title="Withdraw application"
                                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 dark:text-rose-300 border border-rose-100 dark:border-rose-500/30 transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" /> Withdraw
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        )}
                        </>
                    )
                )}

                {/* Saved Tab */}
                {activeTab === 'saved' && (
                    savedListings.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                            <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4">
                                <PlusCircle className="w-6 h-6 md:w-8 md:h-8 text-gray-300 dark:text-slate-600" />
                            </div>
                            <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No saved listings</h3>
                            <p className="text-sm md:text-base text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto">Items you save will appear here for easy access later.</p>
                        </div>
                    ) : (
                        <>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4 md:mb-6">
                            <div className="relative flex-1 min-w-0 sm:max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                <input
                                    type="text"
                                    value={savedSearch}
                                    onChange={e => setSavedSearch(e.target.value)}
                                    placeholder="Search saved listings..."
                                    className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                />
                                {savedSearch && (
                                    <button type="button" onClick={() => setSavedSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 sm:gap-2 sm:ml-auto bg-white dark:bg-slate-900 p-1.5 sm:p-2 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                {[
                                    { id: 'all',  label: 'All',   Icon: Layers,    count: savedListings.length },
                                    { id: 'job',  label: 'Jobs',  Icon: Briefcase, count: savedListings.filter(l => l.type === 'job').length },
                                    { id: 'room', label: 'Rooms', Icon: Home,      count: savedListings.filter(l => l.type === 'room').length },
                                ].map(({ id, label, Icon, count }) => {
                                    const active = savedFilter === id;
                                    return (
                                        <button
                                            key={id}
                                            onClick={() => setSavedFilter(id as any)}
                                            aria-pressed={active}
                                            className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-sm font-black transition-all min-w-0 ${
                                                active
                                                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20 dark:shadow-none'
                                                    : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                                            <span className="truncate">{label}</span>
                                            <span className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {filteredSaved.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                                <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 mb-1">No saved listings match</h3>
                                <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Try a different keyword or filter.</p>
                            </div>
                        ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                            {filteredSaved.map(item => (
                                <ListingCard key={item.id} listing={item} from="saved" />
                            ))}
                        </div>
                        )}
                        </>
                    )
                )}

                {/* My Listings Tab */}
                {activeTab === 'listings' && (
                    <>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4 md:mb-6">
                            <div className="relative flex-1 min-w-0 sm:max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                <input
                                    type="text"
                                    value={listingSearch}
                                    onChange={e => setListingSearch(e.target.value)}
                                    placeholder="Search your listings..."
                                    className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                />
                                {listingSearch && (
                                    <button type="button" onClick={() => setListingSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 sm:gap-2 sm:ml-auto bg-white dark:bg-slate-900 p-1.5 sm:p-2 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                            {[
                                { id: 'all',  label: 'All',   short: 'All',   Icon: Layers,    count: listings.length },
                                { id: 'job',  label: 'Jobs',  short: 'Jobs',  Icon: Briefcase, count: listings.filter(l => l.type === 'job').length },
                                { id: 'room', label: 'Rooms', short: 'Rooms', Icon: Home,      count: listings.filter(l => l.type === 'room').length },
                            ].map(({ id, label, short, Icon, count }) => {
                                const active = listingFilter === id;
                                return (
                                    <button
                                        key={id}
                                        onClick={() => setListingFilter(id as any)}
                                        aria-pressed={active}
                                        className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-sm font-black transition-all min-w-0 ${
                                            active
                                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20 dark:shadow-none'
                                                : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                        }`}
                                    >
                                        <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                                        <span className="hidden sm:inline truncate">{label}</span>
                                        <span className="sm:hidden truncate">{short}</span>
                                        <span className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>
                                            {count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        </div>

                        {filteredListings.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                                <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <PlusCircle className="w-6 h-6 md:w-8 md:h-8 text-gray-300 dark:text-slate-600" />
                                </div>
                                <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mb-2">
                                    {listingSearch.trim() ? 'No listings match your search' : `No ${listingFilter === 'all' ? '' : listingFilter + ' '}listings found`}
                                </h3>
                                <p className="text-sm md:text-base text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto">
                                    {listingSearch.trim()
                                        ? "Try a different keyword or clear the search."
                                        : (listingFilter === 'all'
                                            ? "Create a listing to reach thousands of people in Australia."
                                            : `You don't have any ${listingFilter} listings yet.`)}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                                {filteredListings.map(listing => (
                                    <div key={`${listing.type}-${listing.id}`} className="relative group rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-xl overflow-hidden flex flex-col transition-all duration-300 md:hover:-translate-y-1 bg-white dark:bg-slate-900">
                                        {/* Status pill (top-left) */}
                                        <span className={`absolute top-3 left-3 z-20 px-2 py-0.5 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest shadow-sm ${
                                            listing.is_active
                                                ? 'bg-emerald-500/90 text-white'
                                                : 'bg-gray-700/90 text-white'
                                        }`}>
                                            {listing.is_active ? 'Active' : 'Closed'}
                                        </span>

                                        {/* Delete button (always visible on mobile, hover-reveal on desktop) */}
                                        <button
                                            onClick={(e) => handleDelete(listing.id, listing.type, e)}
                                            className="absolute top-3 right-3 z-20 p-2 md:p-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-rose-500 rounded-full shadow-md md:opacity-0 md:group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all duration-300 active:scale-95"
                                            title="Delete listing"
                                            aria-label="Delete listing"
                                        >
                                            <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
                                        </button>

                                        <ListingCard listing={listing} showButton={false} showSaveButton={false} from="listings" />

                                        {/* Management bar */}
                                        <div className="flex flex-col border-t border-gray-100 dark:border-slate-800">
                                            <Link
                                                href={`/listing/${listing.type}/${listing.slug || listing.id}/applications`}
                                                className="w-full flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-all"
                                            >
                                                <FileText className="w-4 h-4" /> View Applications
                                            </Link>
                                            <div className="grid grid-cols-2 divide-x divide-gray-100 dark:divide-slate-800 border-t border-gray-100 dark:border-slate-800">
                                                <Link
                                                    href={`/post?edit=${listing.id}&type=${listing.type}`}
                                                    className="flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-black text-gray-700 dark:text-slate-200 bg-gray-50 dark:bg-slate-800/40 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors active:scale-[0.98]"
                                                >
                                                    <Pencil className="w-4 h-4 text-indigo-500 dark:text-indigo-300" /> Edit
                                                </Link>
                                                <button
                                                    onClick={() => handleToggleStatus(listing.id, listing.type, listing.is_active)}
                                                    className={`flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-black transition-colors active:scale-[0.98] ${
                                                        listing.is_active
                                                            ? 'text-rose-600 dark:text-rose-300 bg-rose-50/60 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-950/40'
                                                            : 'text-emerald-600 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/20 hover:bg-emerald-100 dark:hover:bg-emerald-950/40'
                                                    }`}
                                                >
                                                    {listing.is_active ? (
                                                        <><Lock className="w-4 h-4" /> Close</>
                                                    ) : (
                                                        <><Unlock className="w-4 h-4" /> Re-open</>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

export default function ProfileDashboard() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading Profile...</div>}>
            <ProfileDashboardContent />
        </Suspense>
    );
}
