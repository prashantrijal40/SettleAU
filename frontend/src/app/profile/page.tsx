"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import ListingCard from '../../components/ListingCard';
import { PlusCircle, UserCircle, MessageCircle, Trash2 } from 'lucide-react';
import Link from 'next/link';

export default function ProfileDashboard() {
    const [listings, setListings] = useState<any[]>([]);
    const [applications, setApplications] = useState<any[]>([]);
    const [savedListings, setSavedListings] = useState<any[]>([]);
    const [chats, setChats] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<'listings' | 'applications' | 'saved' | 'messages' | 'settings'>('listings');
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<any>({});
    const [newLocation, setNewLocation] = useState('');
    const router = useRouter();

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
            })
        ])
        .then(([listingsRes, appsRes, chatsRes, profRes, savedRes]) => {
            setListings(listingsRes.data);
            setApplications(appsRes.data);
            setChats(chatsRes.data);
            setProfile(profRes.data);
            setSavedListings(savedRes.data);
            setNewLocation(profRes.data.location || '');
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

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500">Loading your profile...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 font-sans">
            <div className="max-w-6xl mx-auto">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 mb-10 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <UserCircle className="w-16 h-16 text-indigo-600" />
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">Welcome, {profile.display_name || 'User'}</h1>
                            <p className="text-gray-500">Manage your active listings and profile</p>
                        </div>
                    </div>
                    <Link href="/post" className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold transition shadow-md hover:shadow-lg flex items-center">
                        <PlusCircle className="w-5 h-5 mr-2" /> Add New Post
                    </Link>
                </div>

                <div className="flex border-b border-gray-200 mb-6">
                    <button 
                        onClick={() => setActiveTab('listings')}
                        className={`px-6 py-3 font-bold text-lg border-b-2 transition ${activeTab === 'listings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        My Listings ({listings.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('applications')}
                        className={`px-6 py-3 font-bold text-lg border-b-2 transition ${activeTab === 'applications' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        Jobs Applied ({applications.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('saved')}
                        className={`px-6 py-3 font-bold text-lg border-b-2 transition ${activeTab === 'saved' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        Saved ({savedListings.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('messages')}
                        className={`px-6 py-3 font-bold text-lg border-b-2 transition flex items-center ${activeTab === 'messages' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        <MessageCircle className="w-5 h-5 mr-2" /> Messages ({chats.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`px-6 py-3 font-bold text-lg border-b-2 transition ${activeTab === 'settings' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        Settings
                    </button>
                </div>
                
                {activeTab === 'settings' ? (
                    <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
                        <h2 className="text-2xl font-bold mb-4">Profile Settings</h2>
                        <div className="mb-4">
                            <label className="block text-gray-700 font-bold mb-2">Location</label>
                            <input type="text" value={newLocation} onChange={e => setNewLocation(e.target.value)} className="w-full p-2 border border-gray-300 rounded" />
                            <p className="text-sm text-gray-500 mt-1">Ads and listings will be shown based on your location.</p>
                        </div>
                        <button onClick={() => {
                            axios.put(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, { location: newLocation }, { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } })
                                .then(() => alert("Profile updated!"));
                        }} className="bg-indigo-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700 transition">Save Changes</button>
                    </div>
                ) : activeTab === 'messages' ? (
                    chats.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
                            <p className="text-gray-500 mb-6 text-lg">You have no active conversations yet.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4">
                            {chats.map((chat: any) => (
                                <Link href={`/chat/${chat.room_name}`} key={chat.room_name} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex items-center justify-between hover:shadow-md transition">
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900">{chat.title}</h3>
                                        <p className="text-gray-500 mt-1 line-clamp-1"><span className="font-semibold">{chat.sender}:</span> {chat.last_message}</p>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-xs font-semibold text-gray-400 block mb-2">{new Date(chat.last_message_time).toLocaleString()}</span>
                                        <span className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg text-sm font-bold">Open Chat</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )
                ) : activeTab === 'listings' ? (
                    listings.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
                            <p className="text-gray-500 mb-6 text-lg">You haven't posted any jobs or rooms yet.</p>
                            <Link href="/post" className="text-indigo-600 font-bold hover:underline">Create your first listing now &rarr;</Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {listings.map(listing => (
                                <div key={`${listing.type}-${listing.id}`} className="flex flex-col space-y-3">
                                    <div className="relative">
                                        <div className="absolute top-4 right-4 z-10 bg-black/50 backdrop-blur-md text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
                                            Your {listing.type === 'job' ? 'Job' : 'Room'}
                                        </div>
                                        <ListingCard listing={listing} isOwner={true} />
                                    </div>
                                    <button 
                                        onClick={() => {
                                            if (confirm("Are you sure you want to delete this listing? This action cannot be undone.")) {
                                                axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/api/${listing.type}s/${listing.id}/`, { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } })
                                                    .then(() => setListings(listings.filter(l => l.id !== listing.id || l.type !== listing.type)));
                                            }
                                        }}
                                        className="w-full bg-white border-2 border-rose-100 hover:bg-rose-50 text-rose-600 hover:text-rose-700 px-4 py-3 rounded-xl text-sm font-bold shadow-sm transition-all flex items-center justify-center"
                                    >
                                        <Trash2 className="w-5 h-5 mr-2" /> Delete This Listing
                                    </button>
                                </div>
                            ))}
                        </div>
                    )
                ) : activeTab === 'saved' ? (
                    savedListings.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
                            <p className="text-gray-500 mb-6 text-lg">You haven't saved any listings to your watchlist yet.</p>
                            <Link href="/" className="text-indigo-600 font-bold hover:underline">Explore Marketplace &rarr;</Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {savedListings.map(listing => (
                                <div key={`${listing.type}-${listing.id}`} className="relative group">
                                    <ListingCard listing={listing} />
                                </div>
                            ))}
                        </div>
                    )
                ) : (
                    applications.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
                            <p className="text-gray-500 mb-6 text-lg">You haven't applied to any jobs yet.</p>
                            <Link href="/" className="text-indigo-600 font-bold hover:underline">Browse jobs now &rarr;</Link>
                        </div>
                    ) : (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Job Title</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Location</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Type</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Applied On</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {applications.map(app => (
                                        <tr key={app.id} className="hover:bg-gray-50 transition">
                                            <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                                                <Link href={`/listing/job/${app.job}`} className="hover:text-indigo-600 transition">
                                                    {app.job_title}
                                                </Link>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{app.job_location}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{app.job_type}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(app.applied_at).toLocaleDateString()}</td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                                    {app.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <Link href={`/chat/job_${app.job}`} className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 px-3 py-1.5 rounded-lg transition border border-indigo-100 hover:bg-indigo-100 inline-flex items-center">
                                                    <MessageCircle className="w-4 h-4 mr-1" /> Chat
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )
                )}
            </div>
        </div>
    );
}
