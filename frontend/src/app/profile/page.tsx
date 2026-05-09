"use client";
import { useEffect, useState, useRef, Suspense } from 'react';
import axios from 'axios';
import { useRouter, useSearchParams } from 'next/navigation';
import ListingCard from '../../components/ListingCard';
import { PlusCircle, UserCircle, MessageCircle, Trash2, CheckCircle2, XCircle, Loader2, Briefcase, Home, Eye, BadgeCheck, Clock } from 'lucide-react';
import Link from 'next/link';

function ProfileDashboardContent() {
    const searchParams = useSearchParams();
    const initialTab = (searchParams.get('tab') as any) || 'listings';

    const [listings, setListings] = useState<any[]>([]);
    const [applications, setApplications] = useState<any[]>([]);
    const [roomApplications, setRoomApplications] = useState<any[]>([]);
    const [savedListings, setSavedListings] = useState<any[]>([]);
    const [chats, setChats] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<'listings' | 'applications' | 'room-applications' | 'saved' | 'messages' | 'settings'>(initialTab);
    const [listingFilter, setListingFilter] = useState<'all' | 'job' | 'room'>('all');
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
    const router = useRouter();
    const settingsRef = useRef<HTMLDivElement>(null);

    const filteredListings = listings.filter(item => listingFilter === 'all' || item.type === listingFilter);

    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab && ['listings', 'applications', 'room-applications', 'saved', 'messages', 'settings'].includes(tab)) {
            setActiveTab(tab as any);
        }
    }, [searchParams]);

    useEffect(() => {
        if (activeTab === 'settings' && settingsRef.current) {
            settingsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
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

        // 1. Fetch lightweight profile first for instant rendering
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, {
            headers: { Authorization: `Bearer ${token}` }
        })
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
            setLoading(false); // Unblock the UI immediately

            // 2. Fetch heavier data in the background
            Promise.all([
                axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/my/`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/my-applications/`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/my-chats/`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/saved/`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/my-room-applications/`, { headers: { Authorization: `Bearer ${token}` } })
            ])
            .then(([listingsRes, appsRes, chatsRes, savedRes, roomAppsRes]) => {
                setListings(listingsRes.data);
                setApplications(appsRes.data);
                setChats(chatsRes.data);
                setSavedListings(savedRes.data);
                setRoomApplications(roomAppsRes.data);
                setDataLoading(false); // Unblock tab content
            })
            .catch(err => {
                console.error("Error fetching background dashboard data:", err);
                setDataLoading(false);
            });
        })
        .catch(err => {
            console.error(err);
            if (err.response?.status === 401) {
                localStorage.removeItem('access_token');
                router.push('/login');
            }
            setLoading(false);
            setDataLoading(false);
        });
    }, [router]);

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
                            <h1 className="text-xl md:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
                                Welcome, {profile.display_name || profile.first_name || 'User'}
                                {profile.is_verified && (
                                    <span title="Verified user" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] md:text-xs font-black uppercase tracking-wider">
                                        <BadgeCheck className="w-3.5 h-3.5 md:w-4 md:h-4" />
                                        Verified
                                    </span>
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
                    <button 
                        onClick={() => setActiveTab('saved')}
                        className={`px-4 md:px-6 py-3 md:py-4 font-bold text-[10px] md:text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'saved' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-600'}`}
                    >
                        Saved ({savedListings.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('messages')}
                        className={`px-4 md:px-6 py-3 md:py-4 font-bold text-[10px] md:text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap flex items-center ${activeTab === 'messages' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-600'}`}
                    >
                        <MessageCircle className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" /> Messages ({chats.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`px-4 md:px-6 py-3 md:py-4 font-bold text-[10px] md:text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'settings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 dark:text-slate-500 hover:text-gray-600'}`}
                    >
                        Settings
                    </button>
                </div>
                
                {/* Content Sections - Using isolated blocks to prevent leakage */}
                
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
                    </div>
                )}

                {/* Messages Tab */}
                {activeTab === 'messages' && (
                    chats.length === 0 ? (
                        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-12 text-center shadow-sm">
                            <MessageCircle className="w-16 h-16 text-indigo-200 mx-auto mb-4" />
                            <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No conversations yet</h3>
                            <p className="text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto">Start chatting with sellers or job posters to see your messages here.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4">
                            {chats.map(chat => (
                                <Link 
                                    key={chat.room_name} 
                                    href={`/chat/${slugify(chat.title)}--${chat.room_name}?from=messages`}
                                    className="bg-white dark:bg-slate-900 p-4 md:p-6 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex items-center justify-between group"
                                >
                                <div className="flex items-center space-x-4 md:space-x-5">
                                    <div className="w-12 h-12 md:w-14 md:h-14 bg-indigo-50 rounded-xl md:rounded-2xl flex items-center justify-center text-indigo-600 font-black group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                        <MessageCircle className="w-5 h-5 md:w-6 md:h-6" />
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 group-hover:text-indigo-600 transition-colors truncate">
                                            {chat.room_name?.startsWith('job_') ? 'Job: ' : chat.room_name?.startsWith('room_') ? 'Room: ' : ''}
                                            {chat.title}
                                        </h4>
                                        <p className="text-gray-500 dark:text-slate-400 font-medium text-xs md:text-sm truncate">Last message: {chat.last_message ? chat.last_message.substring(0, 40) + '...' : 'Start chatting'}</p>
                                    </div>
                                </div>
                                <span className="text-indigo-600 font-black text-xs md:text-sm hidden sm:inline-block opacity-0 group-hover:opacity-100 transition-opacity">Open Chat &rarr;</span>
                                </Link>
                            ))}
                        </div>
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
                        <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800">
                            {applications.map(app => (
                                <div key={app.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 md:p-5 hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                                    <div className="hidden sm:flex w-10 h-10 md:w-11 md:h-11 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 items-center justify-center shrink-0">
                                        <Briefcase className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                            <h4 className="text-sm md:text-base font-black text-gray-900 dark:text-slate-100 truncate">{app.job_title}</h4>
                                            <span className={`px-2 py-0.5 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest shrink-0 ${statusBadgeClass(app.status)}`}>
                                                {app.status || 'pending'}
                                            </span>
                                        </div>
                                        <p className="flex items-center gap-1.5 text-gray-500 dark:text-slate-400 font-medium text-[11px] md:text-xs">
                                            <Clock className="w-3 h-3" /> Applied on {formatDate(app.applied_at || app.created_at)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 sm:shrink-0">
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
                                    </div>
                                </div>
                            ))}
                        </div>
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
                        <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800">
                            {roomApplications.map(app => (
                                <div key={app.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 md:p-5 hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                                    <div className="hidden sm:flex w-10 h-10 md:w-11 md:h-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 items-center justify-center shrink-0">
                                        <Home className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                            <h4 className="text-sm md:text-base font-black text-gray-900 dark:text-slate-100 truncate">{app.room_title}</h4>
                                            <span className={`px-2 py-0.5 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest shrink-0 ${statusBadgeClass(app.status)}`}>
                                                {app.status || 'pending'}
                                            </span>
                                        </div>
                                        <p className="flex items-center gap-1.5 text-gray-500 dark:text-slate-400 font-medium text-[11px] md:text-xs">
                                            <Clock className="w-3 h-3" /> Applied on {formatDate(app.applied_at || app.created_at)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 sm:shrink-0">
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
                                    </div>
                                </div>
                            ))}
                        </div>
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
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                            {savedListings.map(item => (
                                <ListingCard key={item.id} listing={item} from="saved" />
                            ))}
                        </div>
                    )
                )}

                {/* My Listings Tab */}
                {activeTab === 'listings' && (
                    <>
                        <div className="flex flex-wrap items-center gap-3 mb-8 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-fit">
                            {[
                                { id: 'all', label: 'All Listings', icon: null, count: listings.length },
                                { id: 'job', label: 'Jobs', icon: <Briefcase className="w-4 h-4 mr-2" />, count: listings.filter(l => l.type === 'job').length },
                                { id: 'room', label: 'Rooms', icon: <Home className="w-4 h-4 mr-2" />, count: listings.filter(l => l.type === 'room').length }
                            ].map(filter => (
                                <button
                                    key={filter.id}
                                    onClick={() => setListingFilter(filter.id as any)}
                                    className={`flex items-center px-6 py-2.5 rounded-xl text-sm font-black transition-all ${
                                        listingFilter === filter.id 
                                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 scale-105' 
                                            : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900'
                                    }`}
                                >
                                    {filter.icon}
                                    {filter.label} ({filter.count})
                                </button>
                            ))}
                        </div>

                        {filteredListings.length === 0 ? (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center shadow-sm">
                                <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <PlusCircle className="w-6 h-6 md:w-8 md:h-8 text-gray-300 dark:text-slate-600" />
                                </div>
                                <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No {listingFilter === 'all' ? '' : listingFilter + ' '}listings found</h3>
                                <p className="text-sm md:text-base text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto">
                                    {listingFilter === 'all' 
                                        ? "Create a listing to reach thousands of people in Australia."
                                        : `You don't have any ${listingFilter} listings yet.`}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                                {filteredListings.map(listing => (
                                    <div key={`${listing.type}-${listing.id}`} className="relative group rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-xl overflow-hidden flex flex-col transition-all duration-300 md:hover:-translate-y-1">
                                        <button 
                                            onClick={(e) => handleDelete(listing.id, listing.type, e)}
                                            className="absolute top-4 right-4 z-20 p-2.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-rose-500 rounded-full shadow-lg opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all duration-300 hover:scale-110"
                                            title="Delete Listing"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>

                                        <ListingCard listing={listing} showButton={false} showSaveButton={false} from="listings" />
                                        
                                        {/* Management bar */}
                                        <div className="flex flex-col border-t border-gray-100 dark:border-slate-800">
                                            <Link 
                                                href={`/listing/${listing.type}/${listing.slug || listing.id}/applications`}
                                                className="w-full py-3 text-center text-xs md:text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-all border-b border-indigo-700/20"
                                            >
                                                View Applications
                                            </Link>
                                            <div className="grid grid-cols-2">
                                                <Link 
                                                    href={`/post?edit=${listing.id}&type=${listing.type}`}
                                                    className="py-3 text-center text-xs md:text-sm font-bold text-gray-600 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all border-r border-gray-100 dark:border-slate-800"
                                                >
                                                    Edit
                                                </Link>
                                                <button 
                                                    onClick={() => handleToggleStatus(listing.id, listing.type, listing.is_active)}
                                                    className={`py-3 text-center text-xs md:text-sm font-bold bg-gray-50 dark:bg-slate-950 transition-all ${listing.is_active ? 'text-rose-400 hover:bg-rose-50 hover:text-rose-600' : 'text-emerald-500 hover:bg-emerald-50 hover:text-emerald-700'}`}
                                                >
                                                    {listing.is_active ? '🔒 Close' : '🔓 Re-open'}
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
