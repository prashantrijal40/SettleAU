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

    return (
        <>
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-12 px-4 sm:px-6">
            <div className="max-w-6xl mx-auto">
                <button
                    onClick={handleBack}
                    className="mb-6 flex items-center text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-bold transition-colors group"
                >
                    <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
                    {backText}
                </button>
                
                <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl overflow-hidden border border-gray-100 dark:border-slate-800">
                    {/* Cover Banner */}
                    {listing.cover_image ? (
                        <div className="w-full h-64 md:h-80 relative bg-gray-200 dark:bg-slate-800">
                            <Image src={getFullUrl(listing.cover_image)} alt={listing.title} fill className="object-cover" priority />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 to-transparent" />
                        </div>
                    ) : (
                        <div className="w-full h-64 md:h-80 relative bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 overflow-hidden flex items-center justify-center">
                            {/* Subtle mesh background design */}
                            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_30%,#4f46e5_0,transparent_50%),radial-gradient(circle_at_70%_70%,#06b6d4_0,transparent_50%)]" />
                            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] bg-[length:24px_24px]" />
                            
                            {/* Glassmorphic card */}
                            <div className="relative bg-white/10 dark:bg-slate-950/40 backdrop-blur-xl border border-white/20 p-6 md:p-8 rounded-3xl shadow-2xl flex flex-col items-center gap-3 transition-transform hover:scale-[1.02] duration-500">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-cyan-400 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
                                    {isJob ? <Briefcase className="w-7 h-7" /> : <Home className="w-7 h-7" />}
                                </div>
                                <span className="text-[10px] md:text-xs font-black tracking-widest text-indigo-200 uppercase mt-1">
                                    {isJob ? 'Job Listing' : 'Room Listing'}
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="p-6 md:p-8">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                            
                            {/* Left Content Column (2/3 width) */}
                            <div className="lg:col-span-2 space-y-8">
                                {/* Title and Category Badges */}
                                <div>
                                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                                        <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full font-bold text-[10px] tracking-wider uppercase border border-indigo-100 dark:border-indigo-900/30">
                                            {isJob ? 'Job' : 'Room'}
                                        </span>
                                        {listing.is_active ? (
                                            <span className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-3 py-1 rounded-full font-bold text-[10px] tracking-wider uppercase border border-emerald-100 dark:border-emerald-900/30">
                                                Active
                                            </span>
                                        ) : (
                                            <span className="bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-3 py-1 rounded-full font-bold text-[10px] tracking-wider uppercase border border-rose-100 dark:border-rose-900/30">
                                                Closed
                                            </span>
                                        )}
                                    </div>
                                    
                                    <h1 className="text-2xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 mb-3 tracking-tight leading-tight">
                                        {listing.title}
                                    </h1>
                                    
                                    <div className="flex items-center text-gray-500 dark:text-slate-400 text-sm font-medium">
                                        <MapPin className="w-4 h-4 mr-1.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
                                        <span>{listing.location}</span>
                                    </div>
                                </div>

                                {/* Detail Pills */}
                                <div className="flex flex-wrap gap-2.5">
                                    {isJob ? (
                                        <>
                                            <div className="bg-blue-50/40 dark:bg-blue-950/20 text-blue-800 dark:text-blue-300 px-3.5 py-2 rounded-xl flex items-center border border-blue-100/50 dark:border-blue-900/30 text-xs font-bold shadow-sm">
                                                <Briefcase className="w-3.5 h-3.5 mr-2 text-blue-500 shrink-0" />
                                                <span>{listing.salary_range}</span>
                                            </div>
                                            <div className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3.5 py-2 rounded-xl font-bold border border-slate-200/50 dark:border-slate-700 text-xs shadow-sm">
                                                {listing.job_type === 'FT' ? 'Full-time' : listing.job_type === 'PT' ? 'Part-time' : listing.job_type === 'CS' ? 'Casual' : listing.job_type === 'CT' ? 'Contract' : listing.job_type}
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 px-3.5 py-2 rounded-xl flex items-center border border-emerald-100/50 dark:border-emerald-900/30 text-xs font-bold shadow-sm">
                                                <Home className="w-3.5 h-3.5 mr-2 text-emerald-500 shrink-0" />
                                                <span>${listing.price_per_week} / week</span>
                                            </div>
                                            <div className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3.5 py-2 rounded-xl font-bold border border-slate-200/50 dark:border-slate-700 text-xs shadow-sm">
                                                {listing.room_type === 'ST' ? 'Studio' : listing.room_type === 'PR' ? 'Private' : listing.room_type === 'SH' ? 'Shared' : listing.room_type}
                                            </div>
                                        </>
                                    )}
                                </div>

                                {/* Description Section */}
                                <div>
                                    <h2 className="text-[10px] md:text-xs font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-widest border-l-4 border-indigo-500 pl-3 mb-4">
                                        Description
                                    </h2>
                                    <div 
                                        dangerouslySetInnerHTML={{ __html: listing.description?.replace(/\u00A0/g, ' ').replace(/&nbsp;/g, ' ') }} 
                                        className="prose dark:prose-invert max-w-none text-gray-700 dark:text-slate-300 leading-relaxed text-sm md:text-base break-words space-y-4" 
                                    />
                                </div>

                                {/* Requirements (Job Only) */}
                                {isJob && listing.requirements && (() => {
                                    const reqs = listing.requirements
                                        .split('\n')
                                        .map((r: string) => r.trim())
                                        .filter((r: string) => r.length > 0);
                                    
                                    if (reqs.length === 0) return null;

                                    return (
                                        <div>
                                            <h2 className="text-[10px] md:text-xs font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-widest border-l-4 border-indigo-500 pl-3 mb-4">
                                                Requirements
                                            </h2>
                                            <div className="bg-slate-50/50 dark:bg-slate-950/40 rounded-2xl border border-gray-100 dark:border-slate-800/80 p-5 shadow-sm space-y-3">
                                                {reqs.map((req: string, idx: number) => {
                                                    const cleanReq = req.replace(/^[-*•\d.]+\s*/, '').trim();
                                                    return (
                                                        <div key={idx} className="flex items-start gap-3">
                                                            <div className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center shrink-0 mt-0.5">
                                                                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                                                            </div>
                                                            <span className="text-sm md:text-base text-gray-700 dark:text-slate-300 leading-relaxed">
                                                                {cleanReq}
                                                            </span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })()}

                                {/* Amenities (Room Only) */}
                                {!isJob && listing.amenities && (
                                    <div>
                                        <h2 className="text-[10px] md:text-xs font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-widest border-l-4 border-indigo-500 pl-3 mb-4">
                                            Amenities
                                        </h2>
                                        <div className="flex flex-wrap gap-2">
                                            {listing.amenities.split(',').map((amenity: string, i: number) => (
                                                <span key={i} className="bg-indigo-50/55 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300 px-3.5 py-1.5 rounded-xl text-xs font-bold border border-indigo-100/40 dark:border-indigo-900/20 shadow-sm">
                                                    {amenity.trim()}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Gallery Section */}
                                {listing.gallery && listing.gallery.length > 0 && (
                                    <div>
                                        <h2 className="text-[10px] md:text-xs font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-widest border-l-4 border-indigo-500 pl-3 mb-4">
                                            Gallery
                                        </h2>
                                        <div className="flex gap-4 overflow-x-auto pb-4 pt-1 no-scrollbar scroll-smooth snap-x snap-mandatory">
                                            {listing.gallery.map((img: string, idx: number) => {
                                                const fullImgUrl = getFullUrl(img);
                                                return (
                                                    <div key={idx} className="h-44 md:h-52 w-72 md:w-80 relative shrink-0 hover:scale-[1.01] hover:shadow-lg transition-all duration-300 snap-start">
                                                        <Image src={fullImgUrl} fill className="rounded-2xl border border-gray-100 dark:border-slate-800 object-cover shadow-sm" alt={`Gallery ${idx + 1}`} />
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Right Sticky Sidebar (1/3 width) */}
                            <div className="space-y-6 lg:sticky lg:top-24 self-start">
                                {/* Primary Action Card */}
                                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-lg p-6">
                                    <div className="mb-6">
                                        <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">
                                            {isJob ? 'Salary / Compensation' : 'Weekly Rent'}
                                        </span>
                                        <div className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight leading-none">
                                            {isJob ? listing.salary_range : `$${listing.price_per_week}`}
                                            {!isJob && <span className="text-xs text-gray-500 dark:text-slate-400 font-bold ml-1">/ week</span>}
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        {myApplication ? (
                                            <>
                                                <button
                                                    onClick={() => setShowApplication(true)}
                                                    className={`w-full px-5 py-3.5 rounded-xl font-bold text-sm text-white shadow-md hover:shadow-lg transition transform active:scale-95 ${isJob ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'} flex items-center justify-center gap-2`}
                                                >
                                                    <Eye className="w-4 h-4" /> View your application
                                                </button>
                                                <button
                                                    onClick={handleWithdraw}
                                                    disabled={withdrawing}
                                                    className="w-full px-5 py-3.5 rounded-xl font-bold text-sm shadow-sm transition transform active:scale-95 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/20 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                                >
                                                    {withdrawing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                                    {withdrawing ? 'Withdrawing...' : 'Withdraw application'}
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                onClick={goToApply}
                                                className={`w-full px-5 py-3.5 rounded-xl font-bold text-sm text-white shadow-md hover:shadow-lg transition transform active:scale-95 ${isJob ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'} flex items-center justify-center gap-2`}
                                            >
                                                <CheckCircle2 className="w-4 h-4" /> {isJob ? 'Apply for this job' : 'Apply for this room'}
                                            </button>
                                        )}
                                        <button
                                            onClick={handleChatNavigation}
                                            className={`w-full px-5 py-3.5 rounded-xl font-bold text-sm shadow-sm transition transform active:scale-95 ${isJob ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-500/20 hover:bg-indigo-100/50 dark:hover:bg-indigo-500/20' : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-500/20 hover:bg-emerald-100/50 dark:hover:bg-emerald-500/20'
                                                } flex items-center justify-center gap-2`}
                                        >
                                            <MessageCircle className="w-4 h-4" /> Message owner
                                        </button>
                                    </div>
                                    
                                    {actionMessage && (
                                        <div className="mt-4 animate-in fade-in slide-in-from-top-2">
                                            <div className="text-center font-bold text-xs text-indigo-700 bg-indigo-50 border border-indigo-100/80 p-3.5 rounded-xl shadow-sm">
                                                <p>{actionMessage}</p>
                                                {(actionMessage.toLowerCase().includes('already applied')) && (
                                                    <button
                                                        onClick={() => router.push(`/profile?tab=${isJob ? 'applications' : 'room-applications'}`)}
                                                        className="mt-2 w-full bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all shadow-md"
                                                    >
                                                        View application
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Map Card */}
                                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-lg p-5">
                                    <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-3">
                                        Location Map
                                    </span>
                                    <div className="rounded-xl overflow-hidden border border-gray-100 dark:border-slate-800 h-52 relative shadow-inner">
                                        <MapComponent locationString={listing.location} />
                                    </div>
                                </div>

                                {/* Profile Card */}
                                {(() => {
                                    const od = listing.owner_details || {};
                                    const fullName = od.company_name || [od.first_name, od.last_name].filter(Boolean).join(' ') || od.display_name || 'Anonymous User';
                                    const initials = (fullName.match(/\b\w/g) || []).slice(0, 2).join('').toUpperCase();
                                    return (
                                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-lg p-5">
                                            <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-3">
                                                Listing Host
                                            </span>
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-extrabold text-sm shadow-md shrink-0">
                                                    {initials || <UserCircle className="w-6 h-6" />}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <h4 className="text-sm font-extrabold text-gray-900 dark:text-slate-100 flex items-center gap-1.5 leading-snug">
                                                        <span className="truncate">{fullName}</span>
                                                        {od.is_verified && (
                                                            <BadgeCheck className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />
                                                        )}
                                                    </h4>
                                                    {od.company_name && (od.first_name || od.display_name) && (
                                                        <p className="text-[10px] text-gray-500 dark:text-slate-400 font-semibold truncate mt-0.5">
                                                            {[od.first_name, od.last_name].filter(Boolean).join(' ') || od.display_name}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="space-y-2 text-xs">
                                                {od.contact_email ? (
                                                    <a
                                                        href={`mailto:${od.contact_email}`}
                                                        className="flex items-center gap-2.5 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl hover:border-indigo-200 dark:hover:border-indigo-500/20 hover:bg-indigo-50/20 dark:hover:bg-indigo-500/10 transition-colors group min-w-0"
                                                    >
                                                        <Mail className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                                        <span className="text-gray-700 dark:text-slate-300 font-bold group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors truncate">{od.contact_email}</span>
                                                    </a>
                                                ) : (
                                                    <div className="flex items-center gap-2.5 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl text-gray-400 dark:text-slate-500 italic">
                                                        <Mail className="w-3.5 h-3.5 shrink-0" />
                                                        <span>Email not shared</span>
                                                    </div>
                                                )}

                                                {od.phone_number ? (
                                                    <a
                                                        href={`tel:${od.phone_number}`}
                                                        className="flex items-center gap-2.5 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl hover:border-emerald-200 dark:hover:border-emerald-500/20 hover:bg-emerald-50/20 dark:hover:bg-emerald-500/10 transition-colors group min-w-0"
                                                    >
                                                        <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                                        <span className="text-gray-700 dark:text-slate-300 font-bold group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors truncate">{od.phone_number}</span>
                                                    </a>
                                                ) : (
                                                    <div className="flex items-center gap-2.5 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl text-gray-400 dark:text-slate-500 italic">
                                                        <Phone className="w-3.5 h-3.5 shrink-0" />
                                                        <span>Phone not shared</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                            
                        </div>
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
