"use client";
import { useEffect, useState, Suspense } from 'react';
import axios from 'axios';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { MapPin, Briefcase, Home, CheckCircle2, MessageCircle, Image as ImageIcon, UserCircle, ArrowLeft, BadgeCheck, Mail, Phone, Eye, Trash2, Loader2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useToast } from '../../../../context/ToastContext';
import { useConfirm } from '../../../../context/ConfirmContext';
const MapComponent = dynamic(() => import('../../../../components/MapComponent'), { ssr: false });

function ListingDetailContent() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { showToast } = useToast();
    const { showConfirm } = useConfirm();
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
    // Application shape mirrors backend serializer; using any for parity with the rest of this page.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [myApplication, setMyApplication] = useState<any>(null);
    const [showApplication, setShowApplication] = useState(false);
    const [withdrawing, setWithdrawing] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (token) {
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, {
                headers: { Authorization: `Bearer ${token}` }
            }).then(res => setCurrentUser(res.data)).catch(() => {});

            // Has the current user applied to this listing already?
            axios.get(
                `${process.env.NEXT_PUBLIC_API_URL}/api/${type === 'job' ? 'jobs' : 'rooms'}/${id}/my-application/`,
                { headers: { Authorization: `Bearer ${token}` } },
            )
                .then(res => setMyApplication(res.data))
                .catch(() => setMyApplication(null));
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

    const handleWithdraw = async () => {
        if (!(await showConfirm({
            title: 'Withdraw Application',
            message: 'Withdraw your application? This cannot be undone.',
            confirmText: 'Withdraw',
            type: 'danger'
        }))) return;
        const token = localStorage.getItem('access_token');
        if (!token) return;
        setWithdrawing(true);
        try {
            await axios.delete(
                `${process.env.NEXT_PUBLIC_API_URL}/api/${type === 'job' ? 'jobs' : 'rooms'}/${id}/my-application/`,
                { headers: { Authorization: `Bearer ${token}` } },
            );
            setMyApplication(null);
            setShowApplication(false);
            setActionMessage('Application withdrawn.');
        } catch (err: unknown) {
            const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
            showToast(detail || 'Failed to withdraw application.', 'error');
        } finally {
            setWithdrawing(false);
        }
    };

    const formatDate = (s?: string | null) => {
        if (!s) return '—';
        const d = new Date(s);
        return isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
    };

    const statusBadgeClass = (status?: string) => {
        const s = (status || '').toLowerCase();
        if (s === 'approved' || s === 'accepted') return 'bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
        if (s === 'rejected' || s === 'declined') return 'bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
        return 'bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
    };

    const goToApply = () => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            router.push(`/login?redirect=/listing/${type}/${id}/apply`);
            return;
        }
        router.push(`/listing/${type}/${id}/apply`);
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
            showToast('You must be logged in to chat!', 'warning');
            router.push(`/login?redirect=/listing/${type}/${id}`);
            return;
        }

        if (!currentUser) {
            showToast('Please wait while we load your profile...', 'info');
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
        <>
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
                        <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 px-4 py-1.5 md:py-2 rounded-full font-bold text-xs md:text-sm tracking-wide uppercase self-start">
                            {isJob ? 'Job' : 'Room'}
                        </span>
                    </div>

                    <div className="flex flex-wrap gap-3 md:gap-4 mb-8">
                        {isJob ? (
                            <>
                                <div className="bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 px-4 py-2.5 md:py-3 rounded-xl flex items-center shadow-sm text-sm md:text-base">
                                    <Briefcase className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                                    <span className="font-semibold">{listing.salary_range}</span>
                                </div>
                                <div className="bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-4 py-2.5 md:py-3 rounded-xl font-semibold shadow-sm text-sm md:text-base">
                                    {listing.job_type === 'FT' ? 'Full-time' : listing.job_type === 'PT' ? 'Part-time' : 'Contract'}
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 px-4 py-2.5 md:py-3 rounded-xl flex items-center shadow-sm text-sm md:text-base">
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
                            <h3 className="font-black text-gray-900 dark:text-slate-100 mb-3 border-b border-gray-100 dark:border-slate-800 pb-2 uppercase tracking-widest text-[10px] md:text-xs">Description</h3>
                            <div 
                                dangerouslySetInnerHTML={{ __html: listing.description?.replace(/\u00A0/g, ' ').replace(/&nbsp;/g, ' ') }} 
                                className="prose max-w-none text-gray-700 dark:text-slate-300 leading-relaxed text-sm md:text-lg break-words overflow-hidden" 
                            />
                        </div>
                        <div className="w-full lg:w-80 shrink-0">
                            <h3 className="font-black text-gray-900 dark:text-slate-100 mb-3 border-b border-gray-100 dark:border-slate-800 pb-2 uppercase tracking-widest text-[10px] md:text-xs">Location</h3>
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
                                    <span key={i} className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full text-xs md:text-sm font-medium">
                                        {amenity.trim()}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Contact Information Section */}
                    {(() => {
                        const od = listing.owner_details || {};
                        const fullName = od.company_name || [od.first_name, od.last_name].filter(Boolean).join(' ') || od.display_name || 'Anonymous User';
                        const initials = (fullName.match(/\b\w/g) || []).slice(0, 2).join('').toUpperCase();
                        return (
                            <div className="mb-10 bg-gradient-to-br from-indigo-50/40 to-white dark:from-indigo-500/5 dark:to-slate-950/50 rounded-2xl md:rounded-3xl p-5 md:p-6 border border-gray-100 dark:border-slate-800">
                                <div className="flex items-start gap-4 mb-5">
                                    <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-lg md:text-xl shadow-lg shadow-indigo-200 dark:shadow-indigo-900/40 shrink-0">
                                        {initials || <UserCircle className="w-7 h-7" />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-0.5">Posted by</p>
                                        <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 flex items-center gap-2 flex-wrap">
                                            <span className="break-words">{fullName}</span>
                                            {od.is_verified && (
                                                <span title="Verified user" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-black uppercase tracking-wider">
                                                    <BadgeCheck className="w-3.5 h-3.5" /> Verified
                                                </span>
                                            )}
                                        </h3>
                                        {od.company_name && (od.first_name || od.display_name) && (
                                            <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium mt-0.5">
                                                {[od.first_name, od.last_name].filter(Boolean).join(' ') || od.display_name}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {od.contact_email ? (
                                        <a
                                            href={`mailto:${od.contact_email}`}
                                            className="flex items-center gap-3 p-3 md:p-3.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:bg-indigo-50/30 dark:hover:bg-indigo-500/10 transition-colors group min-w-0"
                                        >
                                            <span className="w-9 h-9 rounded-lg bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                                                <Mail className="w-4 h-4" />
                                            </span>
                                            <span className="flex-1 min-w-0">
                                                <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Email</span>
                                                <span className="block text-sm font-bold text-gray-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors truncate">{od.contact_email}</span>
                                            </span>
                                        </a>
                                    ) : (
                                        <div className="flex items-center gap-3 p-3 md:p-3.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl min-w-0">
                                            <span className="w-9 h-9 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 flex items-center justify-center shrink-0">
                                                <Mail className="w-4 h-4" />
                                            </span>
                                            <span className="flex-1 min-w-0">
                                                <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Email</span>
                                                <span className="block text-xs font-medium text-gray-400 dark:text-slate-500 italic">Not shared — message instead</span>
                                            </span>
                                        </div>
                                    )}

                                    {od.phone_number ? (
                                        <a
                                            href={`tel:${od.phone_number}`}
                                            className="flex items-center gap-3 p-3 md:p-3.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:bg-indigo-50/30 dark:hover:bg-indigo-500/10 transition-colors group min-w-0"
                                        >
                                            <span className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                                                <Phone className="w-4 h-4" />
                                            </span>
                                            <span className="flex-1 min-w-0">
                                                <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Phone</span>
                                                <span className="block text-sm font-bold text-gray-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors truncate">{od.phone_number}</span>
                                            </span>
                                        </a>
                                    ) : (
                                        <div className="flex items-center gap-3 p-3 md:p-3.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl min-w-0">
                                            <span className="w-9 h-9 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 flex items-center justify-center shrink-0">
                                                <Phone className="w-4 h-4" />
                                            </span>
                                            <span className="flex-1 min-w-0">
                                                <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Phone</span>
                                                <span className="block text-xs font-medium text-gray-400 dark:text-slate-500 italic">Not shared — message instead</span>
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })()}

                    <div className="border-t border-gray-100 dark:border-slate-800 pt-8 flex flex-col md:flex-row items-stretch md:items-center justify-center gap-3 md:gap-4">
                        {myApplication ? (
                            <>
                                <button
                                    onClick={() => setShowApplication(true)}
                                    className={`w-full md:w-auto px-8 md:px-10 py-3.5 md:py-4 rounded-xl font-black text-base md:text-lg text-white shadow-lg transition transform active:scale-95 ${isJob ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'} flex items-center justify-center gap-2`}
                                >
                                    <Eye className="w-5 h-5" /> View your application
                                </button>
                                <button
                                    onClick={handleWithdraw}
                                    disabled={withdrawing}
                                    className="w-full md:w-auto px-8 md:px-10 py-3.5 md:py-4 rounded-xl font-black text-base md:text-lg shadow-sm transition transform active:scale-95 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/20 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {withdrawing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                                    {withdrawing ? 'Withdrawing...' : 'Withdraw application'}
                                </button>
                            </>
                        ) : (
                            <button
                                onClick={goToApply}
                                className={`w-full md:w-auto px-8 md:px-10 py-3.5 md:py-4 rounded-xl font-black text-base md:text-lg text-white shadow-lg transition transform active:scale-95 ${isJob ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'} flex items-center justify-center gap-2`}
                            >
                                <CheckCircle2 className="w-5 h-5" /> {isJob ? 'Apply for this job' : 'Apply for this room'}
                            </button>
                        )}
                        <button
                            onClick={handleChatNavigation}
                            className={`w-full md:w-auto px-8 md:px-10 py-3.5 md:py-4 rounded-xl font-black text-base md:text-lg shadow-sm transition transform active:scale-95 ${isJob ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 hover:bg-indigo-100 dark:hover:bg-indigo-500/20' : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20'
                                } flex items-center justify-center gap-2`}
                        >
                            <MessageCircle className="w-5 h-5" /> Message owner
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

        {showApplication && myApplication && (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center px-4 py-8 bg-black/50 backdrop-blur-sm" onClick={() => setShowApplication(false)}>
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 max-w-lg w-full max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                    <div className="px-5 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
                        <div>
                            <h3 className="text-lg font-black text-gray-900 dark:text-slate-100">Your application</h3>
                            <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">Submitted on {formatDate(myApplication.applied_at)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${statusBadgeClass(myApplication.status)}`}>
                                {myApplication.status || 'pending'}
                            </span>
                            <button onClick={() => setShowApplication(false)} aria-label="Close" className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                <ArrowLeft className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <div className="p-5 space-y-3 text-sm">
                        {myApplication.contact_email && (
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Email</p>
                                <p className="font-bold text-gray-900 dark:text-slate-100 break-all">{myApplication.contact_email}</p>
                            </div>
                        )}
                        {myApplication.phone && (
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Phone</p>
                                <p className="font-bold text-gray-900 dark:text-slate-100">{myApplication.phone}</p>
                            </div>
                        )}
                        {isJob ? (
                            <>
                                {myApplication.years_experience && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Experience</p>
                                        <p className="font-bold text-gray-900 dark:text-slate-100">{myApplication.years_experience}</p>
                                    </div>
                                )}
                                {myApplication.available_start && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Available to start</p>
                                        <p className="font-bold text-gray-900 dark:text-slate-100">{formatDate(myApplication.available_start)}</p>
                                    </div>
                                )}
                                {myApplication.cover_letter && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Cover letter</p>
                                        <p className="text-gray-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed bg-gray-50 dark:bg-slate-950 rounded-xl border border-gray-100 dark:border-slate-800 p-3">{myApplication.cover_letter}</p>
                                    </div>
                                )}
                                {myApplication.resume_url && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Resume</p>
                                        <a href={myApplication.resume_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-indigo-600 dark:text-indigo-300 font-bold hover:underline">
                                            View resume
                                        </a>
                                    </div>
                                )}
                            </>
                        ) : (
                            <>
                                {myApplication.occupation && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Occupation</p>
                                        <p className="font-bold text-gray-900 dark:text-slate-100">{myApplication.occupation}</p>
                                    </div>
                                )}
                                {myApplication.monthly_income && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Monthly income</p>
                                        <p className="font-bold text-gray-900 dark:text-slate-100">{myApplication.monthly_income}</p>
                                    </div>
                                )}
                                {myApplication.move_in_date && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Move-in date</p>
                                        <p className="font-bold text-gray-900 dark:text-slate-100">{formatDate(myApplication.move_in_date)}</p>
                                    </div>
                                )}
                                {myApplication.message && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Message</p>
                                        <p className="text-gray-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed bg-gray-50 dark:bg-slate-950 rounded-xl border border-gray-100 dark:border-slate-800 p-3">{myApplication.message}</p>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    <div className="px-5 py-4 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2 sticky bottom-0 bg-white dark:bg-slate-900">
                        <button onClick={() => setShowApplication(false)} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-black bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors">
                            Close
                        </button>
                        <button onClick={handleWithdraw} disabled={withdrawing} className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-black bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors">
                            {withdrawing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                            Withdraw
                        </button>
                    </div>
                </div>
            </div>
        )}
        </>
    );
}

export default function ListingDetail() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-gray-500 dark:text-slate-400 font-bold">Loading listing details...</div>}>
            <ListingDetailContent />
        </Suspense>
    );
}
