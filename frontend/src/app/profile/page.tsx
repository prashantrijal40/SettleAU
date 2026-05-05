"use client";
import { useEffect, useState, useRef, Suspense } from 'react';
import axios from 'axios';
import { useRouter, useSearchParams } from 'next/navigation';
import ListingCard from '../../components/ListingCard';
import { PlusCircle, UserCircle, MessageCircle, Trash2, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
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
    const [loading, setLoading] = useState(true);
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

        Promise.all([
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/my/`, {
                headers: { Authorization: `Bearer ${token}` }
            }),
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/my-applications/`, {
                headers: { Authorization: `Bearer ${token}` }
            }),
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/chat/my-chats/`, {
                headers: { Authorization: `Bearer ${token}` }
            }),
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, {
                headers: { Authorization: `Bearer ${token}` }
            }),
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/saved/`, {
                headers: { Authorization: `Bearer ${token}` }
            }),
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/my-room-applications/`, {
                headers: { Authorization: `Bearer ${token}` }
            })
        ])
        .then(([listingsRes, appsRes, chatsRes, profRes, savedRes, roomAppsRes]) => {
            setListings(listingsRes.data);
            setApplications(appsRes.data);
            setChats(chatsRes.data);
            setProfile(profRes.data);
            setSavedListings(savedRes.data);
            setRoomApplications(roomAppsRes.data);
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
            console.error(err);
            if (err.response?.status === 401) {
                localStorage.removeItem('access_token');
                router.push('/login');
            }
            setLoading(false);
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

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500 font-bold">Loading your dashboard...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 font-sans">
            <div className="max-w-6xl mx-auto">
                <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 p-8 mb-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center space-x-6">
                        <div className="p-1 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-full">
                            <div className="bg-white p-1 rounded-full">
                                <UserCircle className="w-20 h-20 text-indigo-600" />
                            </div>
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Welcome, {profile.display_name || profile.first_name || 'User'}</h1>
                            <p className="text-gray-500 font-medium">Manage your active listings and profile preferences</p>
                        </div>
                    </div>
                    <Link href="/post" className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black transition-all shadow-lg hover:shadow-xl hover:-translate-y-1 flex items-center group">
                        <PlusCircle className="w-5 h-5 mr-2 group-hover:rotate-90 transition-transform duration-300" /> Add New Post
                    </Link>
                </div>

                <div className="flex border-b border-gray-200 mb-8 overflow-x-auto no-scrollbar">
                    <button 
                        onClick={() => setActiveTab('listings')}
                        className={`px-6 py-4 font-bold text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'listings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                    >
                        My Listings ({listings.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('applications')}
                        className={`px-6 py-4 font-bold text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'applications' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                    >
                        Jobs Applied ({applications.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('room-applications')}
                        className={`px-6 py-4 font-bold text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'room-applications' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                    >
                        Rooms Applied ({roomApplications.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('saved')}
                        className={`px-6 py-4 font-bold text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'saved' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                    >
                        Saved ({savedListings.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('messages')}
                        className={`px-6 py-4 font-bold text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap flex items-center ${activeTab === 'messages' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                    >
                        <MessageCircle className="w-4 h-4 mr-2" /> Messages ({chats.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`px-6 py-4 font-bold text-sm uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${activeTab === 'settings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                    >
                        Settings
                    </button>
                </div>
                
                {activeTab === 'settings' ? (
                    <div ref={settingsRef} className="bg-white rounded-3xl border border-gray-100 p-10 shadow-sm scroll-mt-24">
                        <div className="mb-10">
                            <h2 className="text-2xl font-black text-gray-900">Profile Settings</h2>
                            <p className="text-gray-500 font-medium mb-6">Customize how you appear to others on SettleAU</p>
                            
                            {statusMessage && (
                                <div className={`mb-6 p-4 rounded-2xl flex items-center shadow-lg animate-in fade-in slide-in-from-top-4 duration-300 ${statusMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
                                    {statusMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 mr-3 shrink-0" /> : <XCircle className="w-5 h-5 mr-3 shrink-0" />}
                                    <span className="font-bold text-sm">{statusMessage.text}</span>
                                </div>
                            )}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-10">
                            {/* Basic Info */}
                            <div className="space-y-6">
                                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Basic Information</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-gray-900 font-bold mb-2 text-sm">First Name</label>
                                        <input type="text" value={formData.first_name} onChange={e => setFormData({...formData, first_name: e.target.value})} className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 placeholder-gray-400" placeholder="First Name" />
                                    </div>
                                    <div>
                                        <label className="block text-gray-900 font-bold mb-2 text-sm">Last Name</label>
                                        <input type="text" value={formData.last_name} onChange={e => setFormData({...formData, last_name: e.target.value})} className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 placeholder-gray-400" placeholder="Last Name" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-gray-900 font-bold mb-2 text-sm">Display Name</label>
                                    <input type="text" value={formData.display_name} onChange={e => setFormData({...formData, display_name: e.target.value})} className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 placeholder-gray-400" placeholder="Username" />
                                </div>
                                <div>
                                    <label className="block text-gray-900 font-bold mb-2 text-sm">Organisation / Company Name</label>
                                    <input type="text" value={formData.company_name} onChange={e => setFormData({...formData, company_name: e.target.value})} className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 placeholder-gray-400" placeholder="Company Ltd." />
                                </div>
                                <div>
                                    <label className="block text-gray-900 font-bold mb-2 text-sm">Location</label>
                                    <input type="text" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 placeholder-gray-400" placeholder="Darwin, NT" />
                                </div>
                            </div>

                            {/* Contact Info & Privacy */}
                            <div className="space-y-6">
                                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Contact & Privacy</h3>
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <label className="text-gray-900 font-bold text-sm">Contact Email</label>
                                        {profile.is_contact_email_verified ? (
                                            <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">VERIFIED</span>
                                        ) : formData.contact_email && (
                                            <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold">UNVERIFIED</span>
                                        )}
                                    </div>
                                    <input type="email" value={formData.contact_email} onChange={e => setFormData({...formData, contact_email: e.target.value})} className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 placeholder-gray-400" placeholder="contact@example.com" />
                                    <div className="flex items-center mt-3">
                                        <input type="checkbox" id="show_email" checked={formData.show_email} onChange={e => setFormData({...formData, show_email: e.target.checked})} className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                                        <label htmlFor="show_email" className="ml-2 text-sm text-gray-900 font-bold">Show email publicly on listings</label>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-gray-900 font-bold mb-2 text-sm">Phone Number</label>
                                    <input type="text" value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 placeholder-gray-400" placeholder="+61 XXX XXX XXX" />
                                    <div className="flex items-center mt-3">
                                        <input type="checkbox" id="show_phone" checked={formData.show_phone} onChange={e => setFormData({...formData, show_phone: e.target.checked})} className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                                        <label htmlFor="show_phone" className="ml-2 text-sm text-gray-900 font-bold">Show phone publicly on listings</label>
                                    </div>
                                </div>

                                <div className="p-6 bg-indigo-50 rounded-3xl">
                                    <p className="text-xs text-indigo-700 font-bold leading-relaxed">
                                        <strong>Privacy Tip:</strong> Only verified contact information can be shared with other users. If you change your contact email, a new verification link will be sent.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col items-center pt-6 border-t border-gray-100">
                            <button 
                                onClick={handleSaveProfile} 
                                disabled={saveLoading}
                                className="bg-indigo-600 text-white font-black py-4 px-20 rounded-2xl hover:bg-indigo-700 transition-all shadow-xl hover:shadow-indigo-200 hover:-translate-y-1 disabled:opacity-50 flex items-center"
                            >
                                {saveLoading && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                                {saveLoading ? 'Updating Profile...' : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                ) : activeTab === 'messages' ? (
                    chats.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-sm">
                            <MessageCircle className="w-16 h-16 text-indigo-200 mx-auto mb-4" />
                            <h3 className="text-xl font-black text-gray-900 mb-2">No conversations yet</h3>
                            <p className="text-gray-500 font-medium max-w-sm mx-auto">Start chatting with sellers or job posters to see your messages here.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4">
                            {chats.map(chat => {
                                const slugify = (text: string) => {
                                    return text
                                        .toLowerCase()
                                        .replace(/[^\w ]+/g, '')
                                        .replace(/ +/g, '-');
                                };
                                const prettyUrl = `/chat/${slugify(chat.title)}--${chat.room_name}`;
                                
                                return (
                                    <Link 
                                        key={chat.room_name} 
                                        href={prettyUrl}
                                        className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between group"
                                    >
                                    <div className="flex items-center space-x-5">
                                        <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 font-black group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                            <MessageCircle className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <h4 className="text-lg font-black text-gray-900 group-hover:text-indigo-600 transition-colors">
                                                {chat.room_name?.startsWith('job_') ? 'Job: ' : chat.room_name?.startsWith('room_') ? 'Room: ' : ''}
                                                {chat.title}
                                            </h4>
                                            <p className="text-gray-500 font-medium text-sm">Last message: {chat.last_message ? chat.last_message.substring(0, 40) + '...' : 'Start chatting'}</p>
                                        </div>
                                    </div>
                                    <span className="text-indigo-600 font-black text-sm opacity-0 group-hover:opacity-100 transition-opacity">Open Chat &rarr;</span>
                                    </Link>
                                );
                            })}
                        </div>
                    )
                ) : activeTab === 'applications' ? (
                    applications.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-sm">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <PlusCircle className="w-8 h-8 text-gray-300" />
                            </div>
                            <h3 className="text-xl font-black text-gray-900 mb-2">No applications found</h3>
                            <p className="text-gray-500 font-medium max-w-sm mx-auto">You haven't applied to any jobs yet. Browse listings to get started!</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {applications.map(app => (
                                <div key={app.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                                    <div className="p-6 flex-1">
                                        <div className="flex justify-between items-start mb-4">
                                            <h4 className="text-xl font-black text-gray-900">{app.job_title}</h4>
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                                app.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 
                                                app.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-indigo-100 text-indigo-700'
                                            }`}>
                                                {app.status}
                                            </span>
                                        </div>
                                        <p className="text-gray-500 font-medium text-sm line-clamp-3 mb-6">Applied on {new Date(app.created_at).toLocaleDateString()}</p>
                                    </div>
                                    <Link href={`/listing/job/${app.job}`} className="block w-full py-4 bg-gray-50 text-center font-black text-gray-700 hover:bg-indigo-600 hover:text-white transition-all border-t border-gray-100">
                                        View Application
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )
                ) : activeTab === 'room-applications' ? (
                    roomApplications.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-sm">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <PlusCircle className="w-8 h-8 text-gray-300" />
                            </div>
                            <h3 className="text-xl font-black text-gray-900 mb-2">No room applications found</h3>
                            <p className="text-gray-500 font-medium max-w-sm mx-auto">You haven't applied for any rooms yet. Browse listings to find your next home!</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {roomApplications.map(app => (
                                <div key={app.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                                    <div className="p-6 flex-1">
                                        <div className="flex justify-between items-start mb-4">
                                            <h4 className="text-xl font-black text-gray-900">{app.room_title}</h4>
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                                app.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 
                                                app.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-indigo-100 text-indigo-700'
                                            }`}>
                                                {app.status}
                                            </span>
                                        </div>
                                        <p className="text-gray-500 font-medium text-sm line-clamp-3 mb-6">Applied on {new Date(app.created_at).toLocaleDateString()}</p>
                                    </div>
                                    <Link href={`/listing/room/${app.room}`} className="block w-full py-4 bg-gray-50 text-center font-black text-gray-700 hover:bg-indigo-600 hover:text-white transition-all border-t border-gray-100">
                                        View Listing
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )
                ) : activeTab === 'saved' ? (
                    savedListings.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-sm">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <PlusCircle className="w-8 h-8 text-gray-300" />
                            </div>
                            <h3 className="text-xl font-black text-gray-900 mb-2">No saved listings</h3>
                            <p className="text-gray-500 font-medium max-w-sm mx-auto">Items you save will appear here for easy access later.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                            {savedListings.map(item => (
                                <ListingCard key={item.id} listing={item} />
                            ))}
                        </div>
                    )
                ) : (
                    listings.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-sm">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <PlusCircle className="w-8 h-8 text-gray-300" />
                            </div>
                            <h3 className="text-xl font-black text-gray-900 mb-2">You have no active listings</h3>
                            <p className="text-gray-500 font-medium max-w-sm mx-auto">Create a listing to reach thousands of people in Australia.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                            {listings.map(listing => (
                                <div key={listing.id} className="relative group rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1">
                                    {/* Delete button - top LEFT */}
                                    <button 
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            if (confirm("Are you sure you want to delete this listing?")) {
                                                const token = localStorage.getItem('access_token');
                                                const endpoint = listing.type === 'job' ? 'jobs' : 'rooms';
                                                axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/api/${endpoint}/${listing.id}/`, {
                                                    headers: { Authorization: `Bearer ${token}` }
                                                }).then(() => {
                                                    setListings(listings.filter(l => l.id !== listing.id));
                                                });
                                            }
                                        }}
                                        className="absolute top-4 left-4 z-20 bg-white/90 backdrop-blur-md p-2 rounded-full text-rose-400 shadow-md opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all"
                                        title="Delete Listing"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>

                                    {/* Card content — no save button, no bottom CTA */}
                                    <ListingCard listing={listing} showButton={false} showSaveButton={false} />
                                    
                                    {/* Management bar — Edit + Close + View Apps */}
                                    <div className="flex flex-col border-t border-gray-100">
                                        <button 
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                const path = listing.type === 'job' 
                                                    ? `/listing/job/${listing.id}/applications`
                                                    : `/listing/room/${listing.id}/applications`;
                                                router.push(path);
                                            }}
                                            className="w-full py-3 text-center text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-all border-b border-indigo-700/20"
                                        >
                                            👥 View Applications
                                        </button>
                                        <div className="grid grid-cols-2">
                                            <button 
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    router.push(`/post?edit=${listing.id}&type=${listing.type}`);
                                                }}
                                                className="py-3 text-center text-sm font-bold text-gray-600 bg-gray-50 hover:bg-gray-100 transition-all border-r border-gray-100"
                                            >
                                                ✏️ Edit Listing
                                            </button>
                                            <button 
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    const newStatus = !listing.is_active;
                                                    const action = newStatus ? "Re-open" : "Close";
                                                    if (confirm(`${action} this listing?`)) {
                                                        const token = localStorage.getItem('access_token');
                                                        const endpoint = listing.type === 'job' ? 'jobs' : 'rooms';
                                                        axios.patch(`${process.env.NEXT_PUBLIC_API_URL}/api/${endpoint}/${listing.id}/`, 
                                                            { is_active: newStatus },
                                                            { headers: { Authorization: `Bearer ${token}` } }
                                                        ).then(() => {
                                                            setListings(listings.map(l => l.id === listing.id ? { ...l, is_active: newStatus } : l));
                                                            setStatusMessage({ type: 'success', text: `Listing ${newStatus ? 'opened' : 'closed'} successfully.` });
                                                        });
                                                    }
                                                }}
                                                className={`py-3 text-center text-sm font-bold bg-gray-50 transition-all ${listing.is_active ? 'text-rose-400 hover:bg-rose-50 hover:text-rose-600' : 'text-emerald-500 hover:bg-emerald-50 hover:text-emerald-700'}`}
                                            >
                                                {listing.is_active ? '🔒 Close Listing' : '🔓 Re-open Listing'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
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
