"use client";
import { useEffect, useState, Suspense } from 'react';
import axios from 'axios';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { MapPin, Briefcase, Home, CheckCircle2, MessageCircle, Image as ImageIcon, UserCircle, ArrowLeft, BadgeCheck } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';

const MapComponent = dynamic(() => import('../../../../components/MapComponent'), { ssr: false });

function ListingDetailContent() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const type = params.type;
    const id = params.id;
    const from = searchParams.get('from');

    let backText = "Back";
    if (from === 'applications') backText = "Back to Job Applied";
    else if (from === 'room-applications') backText = "Back to Room Applied";
    else if (from === 'saved') backText = "Back to Saved";
    else if (from === 'listings') backText = "Back to My Listings";
    else if (from === 'dashboard') backText = "Back to Dashboard";

    const handleBack = () => {
        if (from && ['applications', 'room-applications', 'saved', 'listings'].includes(from)) {
            router.push(`/profile?tab=${from}`);
        } else {
            router.back();
        }
    };

    const [currentUser, setCurrentUser] = useState<any>(null);
    const [listing, setListing] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [actionMessage, setActionMessage] = useState('');

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (token) {
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, {
                headers: { Authorization: `Bearer ${token}` }
            }).then(res => setCurrentUser(res.data)).catch(() => {});
        }

        const endpoint = type === 'job'
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/rooms/${id}/`;

        axios.get(endpoint)
            .then(res => {
                setListing(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, [type, id]);

    const handleAction = async () => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            alert('You must be logged in to apply or message!');
            router.push(`/login?redirect=/listing/${type}/${id}`);
            return;
        }

        if (type === 'room') {
            try {
                await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/rooms/${id}/apply/`, {}, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setActionMessage('Application submitted successfully!');
            } catch (err: any) {
                setActionMessage(err.response?.data?.detail || 'Failed to apply.');
            }
        } else {
            try {
                await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}/apply/`, {}, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setActionMessage('Application submitted successfully!');
            } catch (err: any) {
                setActionMessage(err.response?.data?.detail || 'Failed to apply.');
            }
        }
    };

    const slugify = (text: string) => {
        return text
            .toLowerCase()
            .replace(/[^\w ]+/g, '')
            .replace(/ +/g, '-');
    };

    const handleChatNavigation = () => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            alert('You must be logged in to chat!');
            router.push(`/login?redirect=/listing/${type}/${id}`);
            return;
        }

        if (!currentUser) {
            alert('Please wait while we load your profile...');
            return;
        }

        const titleSlug = slugify(listing.title);
        const technicalRoomName = `${type}_${listing.slug || listing.id}_user_${currentUser.id}`;
        const prettyRoomName = `${titleSlug}--${technicalRoomName}`;
        
        router.push(`/chat/${prettyRoomName}`);
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-500 dark:text-slate-400">Loading...</div>;
    if (!listing) return <div className="min-h-screen flex items-center justify-center text-gray-500 dark:text-slate-400">Listing not found</div>;

    const isJob = type === 'job';

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-12 px-4">
            <div className="max-w-4xl mx-auto">
                <button 
                    onClick={handleBack}
                    className="mb-6 flex items-center text-indigo-600 hover:text-indigo-800 font-bold transition-colors group"
                >
                    <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
                    {backText}
                </button>
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl overflow-hidden">
                {(() => {
                    const placeholderImg = isJob ? '/placeholder-job-v2.png' : '/placeholder-room-v2.png';
                    const getFullUrl = (url: string) => {
                        if (!url) return '';
                        if (url.startsWith('http')) {
                            if (process.env.NEXT_PUBLIC_API_URL?.startsWith('https://') && url.startsWith('http://')) {
                                return url.replace('http://', 'https://');
                            }
                            return url;
                        }
                        const baseUrl = process.env.NEXT_PUBLIC_API_URL || '';
                        const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
                        const cleanPath = url.startsWith('/') ? url : `/${url}`;
                        return `${cleanBase}${cleanPath}`;
                    };
                    const coverSrc = listing.cover_image ? getFullUrl(listing.cover_image) : placeholderImg;
                    return (
                        <div className="w-full h-80 md:h-96 relative bg-gray-200 dark:bg-slate-700">
                            <Image src={coverSrc} alt={listing.title} fill className="object-cover" priority />
                        </div>
                    );
                })()}

                <div className="p-6 md:p-10">
                    <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
                        <div className="flex-1">
                            <h1 className="text-2xl md:text-4xl font-black text-gray-900 dark:text-slate-100 mb-2 leading-tight">{listing.title}</h1>
                            <div className="flex items-center text-gray-500 dark:text-slate-400 text-sm md:text-lg">
                                <MapPin className="w-4 h-4 md:w-5 md:h-5 mr-1" />
                                <span>{listing.location}</span>
                            </div>
                        </div>
                        <span className="bg-indigo-50 text-indigo-700 px-4 py-1.5 md:py-2 rounded-full font-bold text-xs md:text-sm tracking-wide uppercase self-start">
                            {isJob ? 'Job' : 'Room'}
                        </span>
                    </div>

                    <div className="flex flex-wrap gap-3 md:gap-4 mb-8">
                        {isJob ? (
                            <>
                                <div className="bg-blue-50 text-blue-800 px-4 py-2.5 md:py-3 rounded-xl flex items-center shadow-sm text-sm md:text-base">
                                    <Briefcase className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                                    <span className="font-semibold">{listing.salary_range}</span>
                                </div>
                                <div className="bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-4 py-2.5 md:py-3 rounded-xl font-semibold shadow-sm text-sm md:text-base">
                                    {listing.job_type === 'FT' ? 'Full-time' : listing.job_type === 'PT' ? 'Part-time' : 'Contract'}
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="bg-emerald-50 text-emerald-800 px-4 py-2.5 md:py-3 rounded-xl flex items-center shadow-sm text-sm md:text-base">
                                    <Home className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                                    <span className="font-semibold">${listing.price_per_week} / wk</span>
                                </div>
                                <div className="bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-4 py-2.5 md:py-3 rounded-xl font-semibold shadow-sm text-sm md:text-base">
                                    {listing.room_type === 'ST' ? 'Studio' : listing.room_type === 'PR' ? 'Private' : 'Shared'}
                                </div>
                            </>
                        )}
                    </div>

                    <div className="flex flex-col lg:flex-row gap-10 mb-10">
                        <div className="flex-1 min-w-0">
                            <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-3 border-b border-gray-100 dark:border-slate-800 pb-2 uppercase tracking-widest text-[10px] md:text-xs">Description</h3>
                            <div 
                                dangerouslySetInnerHTML={{ __html: listing.description?.replace(/\u00A0/g, ' ').replace(/&nbsp;/g, ' ') }} 
                                className="prose max-w-none text-gray-700 dark:text-slate-300 leading-relaxed text-sm md:text-lg break-words overflow-hidden" 
                            />
                        </div>
                        <div className="w-full lg:w-80 shrink-0">
                            <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-3 border-b border-gray-100 dark:border-slate-800 pb-2 uppercase tracking-widest text-[10px] md:text-xs">Location</h3>
                            <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-100 dark:border-slate-800 h-64">
                                <MapComponent locationString={listing.location} />
                            </div>
                        </div>
                    </div>

                    {listing.gallery && listing.gallery.length > 0 && (
                        <div className="mb-10">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-3 flex items-center border-b pb-2">
                                <ImageIcon className="w-5 h-5 mr-2 text-indigo-500" /> Gallery
                            </h3>
                            <div className="flex gap-4 overflow-x-auto pb-4 pt-2 no-scrollbar">
                                 {listing.gallery.map((img: string, idx: number) => {
                                    const getFullUrl = (url: string) => {
                                        if (!url) return '';
                                        if (url.startsWith('http')) {
                                            if (process.env.NEXT_PUBLIC_API_URL?.startsWith('https://') && url.startsWith('http://')) {
                                                return url.replace('http://', 'https://');
                                            }
                                            return url;
                                        }
                                        const baseUrl = process.env.NEXT_PUBLIC_API_URL || '';
                                        const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
                                        const cleanPath = url.startsWith('/') ? url : `/${url}`;
                                        return `${cleanBase}${cleanPath}`;
                                    };
                                    const fullImgUrl = getFullUrl(img);
                                    return (
                                        <div key={idx} className="h-40 md:h-48 w-64 md:w-72 relative shrink-0 hover:scale-[1.02] transition-transform duration-300">
                                            <Image src={fullImgUrl} fill className="rounded-2xl shadow-md border border-gray-100 dark:border-slate-800 object-cover" alt="Gallery" />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {isJob && listing.requirements && (
                        <div className="mb-10">
                            <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-slate-100 mb-3">Requirements</h3>
                            <p className="text-sm md:text-base text-gray-700 dark:text-slate-300 whitespace-pre-wrap bg-gray-50 dark:bg-slate-950 p-4 rounded-xl border border-gray-100 dark:border-slate-800 leading-relaxed">
                                {listing.requirements?.replace(/\u00A0/g, ' ')}
                            </p>
                        </div>
                    )}

                    {!isJob && listing.amenities && (
                        <div className="mb-10">
                            <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-slate-100 mb-3">Amenities</h3>
                            <div className="flex flex-wrap gap-2">
                                {listing.amenities.split(',').map((amenity: string, i: number) => (
                                    <span key={i} className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs md:text-sm font-medium">
                                        {amenity.trim()}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Contact Information Section */}
                    <div className="mb-10 bg-gray-50/50 dark:bg-slate-950/50 rounded-3xl p-6 md:p-8 border border-gray-100 dark:border-slate-800">
                        <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mb-6 flex items-center">
                            <UserCircle className="w-6 h-6 mr-2 text-indigo-600" /> 
                            Contact Info
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <div>
                                    <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1">Posted By</p>
                                    <p className="text-base md:text-lg font-bold text-gray-900 dark:text-slate-100 flex items-center">
                                        {listing.owner_details?.company_name || `${listing.owner_details?.first_name} ${listing.owner_details?.last_name}` || listing.owner_details?.display_name || 'Anonymous User'}
                                        {listing.owner_details?.is_verified && (
                                            <span title="Verified user" className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">
                                                <BadgeCheck className="w-3.5 h-3.5" />
                                            </span>
                                        )}
                                    </p>
                                </div>
                                {listing.owner_details?.company_name && (
                                    <div>
                                        <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1">Company</p>
                                        <p className="text-base md:text-lg font-bold text-gray-900 dark:text-slate-100">{listing.owner_details.company_name}</p>
                                    </div>
                                )}
                            </div>
                            <div className="space-y-4">
                                <div>
                                    <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1">Email</p>
                                    {listing.owner_details?.contact_email ? (
                                        <a href={`mailto:${listing.owner_details.contact_email}`} className="text-base md:text-lg font-bold text-indigo-600 hover:underline break-all">
                                            {listing.owner_details.contact_email}
                                        </a>
                                    ) : (
                                        <p className="text-gray-500 dark:text-slate-400 italic text-sm">Not shared</p>
                                    )}
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1">Phone</p>
                                    {listing.owner_details?.phone_number ? (
                                        <a href={`tel:${listing.owner_details.phone_number}`} className="text-base md:text-lg font-bold text-indigo-600 hover:underline">
                                            {listing.owner_details.phone_number}
                                        </a>
                                    ) : (
                                        <p className="text-gray-500 dark:text-slate-400 italic text-sm">Not shared</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-gray-100 dark:border-slate-800 pt-8 flex flex-col md:flex-row items-stretch md:items-center justify-center gap-4">
                        <button
                            onClick={handleAction}
                            className={`w-full md:w-auto px-10 py-4 rounded-xl font-bold text-base md:text-lg text-white shadow-lg transition transform active:scale-95 ${isJob ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/30' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'
                                } flex items-center justify-center`}
                        >
                            <CheckCircle2 className="w-5 h-5 mr-2" /> Apply Now
                        </button>
                        <button
                            onClick={handleChatNavigation}
                            className={`w-full md:w-auto px-10 py-4 rounded-xl font-bold text-base md:text-lg shadow-sm transition transform active:scale-95 ${isJob ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                } flex items-center justify-center`}
                        >
                            <MessageCircle className="w-5 h-5 mr-2" /> Live Chat
                        </button>
                    </div>
                    {actionMessage && (
                        <div className="mt-6 text-center animate-in fade-in slide-in-from-top-2">
                            <p className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 inline-flex flex-col md:flex-row items-center gap-3 px-6 py-4 rounded-2xl shadow-sm">
                                {actionMessage}
                                {(actionMessage.toLowerCase().includes('already applied')) && (
                                    <button
                                        onClick={() => router.push(`/profile?tab=${isJob ? 'applications' : 'room-applications'}`)}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-md hover:shadow-indigo-200"
                                    >
                                        View your application
                                    </button>
                                )}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    </div>
    );
}

export default function ListingDetail() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-gray-500 dark:text-slate-400 font-bold">Loading listing details...</div>}>
            <ListingDetailContent />
        </Suspense>
    );
}
