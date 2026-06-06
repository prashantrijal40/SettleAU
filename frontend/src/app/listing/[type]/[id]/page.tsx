"use client";
import { useEffect, useState, Suspense } from 'react';
import axios from 'axios';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { MapPin, Briefcase, Home, CheckCircle2, MessageCircle, Image as ImageIcon, UserCircle, ArrowLeft, BadgeCheck, Mail, Phone, Eye, Trash2, Loader2, Share2, X, Copy, Check, Pencil } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import DOMPurify from 'dompurify';
import { useToast } from '../../../../context/ToastContext';
import { useConfirm } from '../../../../context/ConfirmContext';
import { safeBack } from '../../../../components/BackNavigation';
import { MarketplaceListingDetail } from './_components/MarketplaceListingDetail';
import { ListingBreadcrumb } from './_components/ListingBreadcrumb';
const MapComponent = dynamic(() => import('../../../../components/MapComponent'), { ssr: false });

const MARKETPLACE_DETAIL_TYPES = new Set(['item', 'vehicle', 'service', 'event']);

function sanitizeListingHtml(html: string | undefined): string {
    if (!html) return '';
    const cleaned = html.replace(/ /g, ' ').replace(/&nbsp;/g, ' ');
    if (typeof window === 'undefined') return cleaned;
    return DOMPurify.sanitize(cleaned, {
        ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 's', 'b', 'i', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'blockquote', 'a', 'span'],
        ALLOWED_ATTR: ['href', 'title', 'rel', 'class'],
    });
}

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
            // Deep-linked/shared listing has no in-app history — fall back to the
            // home browse instead of bouncing the visitor off the site.
            safeBack(router, '/');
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
    const [showShareModal, setShowShareModal] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);

    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const shareTitle = listing ? `Check out this listing on SettleAU: ${listing.title}` : 'SettleAU Listing';

    const handleCopyLink = () => {
        navigator.clipboard.writeText(shareUrl);
        showToast('Listing link copied to clipboard!', 'success');
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
    };

    const sharePlatforms = [
        {
            name: 'Facebook',
            url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
            color: 'bg-[#1877F2] text-white',
            icon: (
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
            )
        },
        {
            name: 'X',
            url: `https://x.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareTitle)}`,
            color: 'bg-black text-white dark:bg-white dark:text-black border dark:border-slate-800',
            icon: (
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
            )
        },
        {
            name: 'LinkedIn',
            url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
            color: 'bg-[#0A66C2] text-white',
            icon: (
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
            )
        },
        {
            name: 'WhatsApp',
            url: `https://api.whatsapp.com/send?text=${encodeURIComponent(shareTitle + ' ' + shareUrl)}`,
            color: 'bg-[#25D366] text-white',
            icon: (
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.456L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.42 9.864-9.864.002-2.637-1.023-5.116-2.887-6.98C16.576 1.897 14.1 1.071 11.463 1.071 6.025 1.071 1.6 5.496 1.596 10.939c-.001 1.758.465 3.479 1.348 5.008L1.82 22.089l6.236-1.635zM17.89 14.5c-.29-.145-1.72-.85-1.985-.95-.268-.1-.463-.145-.66.15-.195.295-.758.95-.928 1.15-.17.195-.34.22-.63.075-1.18-.585-2.07-1.04-2.89-2.455-.215-.37-.04-.57.14-.75.163-.16.34-.37.51-.555.17-.19.225-.32.34-.535.11-.22.05-.415-.025-.565s-.66-1.595-.905-2.18c-.24-.575-.48-.495-.66-.505-.185-.005-.395-.005-.605-.005s-.555.08-.845.395c-.29.315-1.11 1.085-1.11 2.65s1.14 3.075 1.3 3.29c.16.22 2.24 3.42 5.43 4.8 1.77.765 2.62.89 3.56.75.56-.085 1.72-.7 1.96-1.375.24-.68.24-1.27.17-1.375-.075-.1-.27-.2-.56-.34z"/>
                </svg>
            )
        }
    ];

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
    // The viewer owns this listing — show owner actions (Edit) instead of Apply/Message.
    const isMine = !!currentUser && !!listing && currentUser.id === listing.owner;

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
                {/* Contextual back-link when arriving from dashboard sections */}
                {from && (
                    <button
                        onClick={handleBack}
                        className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors group"
                    >
                        <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                        {backText}
                    </button>
                )}
                <div className="mb-5">
                    <ListingBreadcrumb type={type as string} location={listing.location} />
                </div>
                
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
                                    
                                    <h1 className="text-2xl md:text-4xl font-extrabold text-gray-900 dark:text-slate-100 mb-2 tracking-tight leading-tight">
                                        {listing.title}
                                    </h1>
                                </div>

                                {/* Specifications Grid Cards */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    {/* Location Card (Always Present) */}
                                    <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-gray-100 dark:border-slate-800/60 p-4 shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-center">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                <MapPin className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                                            </div>
                                            <div>
                                                <div className="text-[10px] font-extrabold text-gray-400 dark:text-slate-500 uppercase tracking-widest">
                                                    Area
                                                </div>
                                                <div className="text-sm font-bold text-gray-900 dark:text-slate-200 line-clamp-1">
                                                    {listing.location || 'Not Specified'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {isJob ? (
                                        <>
                                            {/* Salary Card */}
                                            <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-gray-100 dark:border-slate-800/60 p-4 shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-center">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                        <Briefcase className="w-5 h-5 text-blue-500 dark:text-blue-400" />
                                                    </div>
                                                    <div>
                                                        <div className="text-[10px] font-extrabold text-blue-400/80 dark:text-blue-500/80 uppercase tracking-widest">
                                                            Salary
                                                        </div>
                                                        <div className="text-sm font-bold text-gray-900 dark:text-slate-200 line-clamp-1">
                                                            {listing.salary_range || 'Negotiable'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            {/* Job Type Card */}
                                            <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-gray-100 dark:border-slate-800/60 p-4 shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-center">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                        <CheckCircle2 className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                                                    </div>
                                                    <div>
                                                        <div className="text-[10px] font-extrabold text-indigo-400/80 dark:text-indigo-500/80 uppercase tracking-widest">
                                                            Type
                                                        </div>
                                                        <div className="text-sm font-bold text-gray-900 dark:text-slate-200">
                                                            {listing.job_type === 'FT' ? 'Full-time' : listing.job_type === 'PT' ? 'Part-time' : listing.job_type === 'CS' ? 'Casual' : listing.job_type === 'CT' ? 'Contract' : listing.job_type}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            {/* Rent Card */}
                                            <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-gray-100 dark:border-slate-800/60 p-4 shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-center">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                        <Home className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                                                    </div>
                                                    <div>
                                                        <div className="text-[10px] font-extrabold text-emerald-400/80 dark:text-emerald-500/80 uppercase tracking-widest">
                                                            Rent
                                                        </div>
                                                        <div className="text-sm font-bold text-gray-900 dark:text-slate-200 line-clamp-1">
                                                            ${listing.price_per_week} / wk
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            {/* Room Type Card */}
                                            <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-gray-100 dark:border-slate-800/60 p-4 shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-center">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                        <CheckCircle2 className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                                                    </div>
                                                    <div>
                                                        <div className="text-[10px] font-extrabold text-indigo-400/80 dark:text-indigo-500/80 uppercase tracking-widest">
                                                            Type
                                                        </div>
                                                        <div className="text-sm font-bold text-gray-900 dark:text-slate-200">
                                                            {listing.room_type === 'ST' ? 'Studio' : listing.room_type === 'PR' ? 'Private Room' : listing.room_type === 'SH' ? 'Shared' : listing.room_type === 'UN' ? 'Unit' : listing.room_type === 'AP' ? 'Apartment' : listing.room_type === 'HO' ? 'House' : listing.room_type}
                                                        </div>
                                                    </div>
                                                </div>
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
                                        dangerouslySetInnerHTML={{ __html: sanitizeListingHtml(listing.description) }} 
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
                                                        <img src={fullImgUrl} className="w-full h-full rounded-2xl border border-gray-100 dark:border-slate-800 object-cover shadow-sm" alt={`Gallery ${idx + 1}`} />
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Right Sticky Sidebar (1/3 width) */}
                            <div className="space-y-6 lg:sticky lg:top-24 self-start z-10">
                                {/* Primary Action Card */}
                                <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-2xl rounded-3xl border border-white/60 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none p-6 relative overflow-hidden">
                                    {/* Subtle gradient glow inside card */}
                                    <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/10 dark:bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
                                    
                                    <div className="mb-6 relative z-10">
                                        <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">
                                            {isJob ? 'Salary / Compensation' : 'Weekly Rent'}
                                        </span>
                                        <div className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-slate-100 tracking-tight leading-none">
                                            {isJob ? listing.salary_range : `$${listing.price_per_week}`}
                                            {!isJob && <span className="text-xs text-gray-500 dark:text-slate-400 font-bold ml-1">/ week</span>}
                                        </div>
                                    </div>

                                    <div className="space-y-3 relative z-10">
                                        {isMine ? (
                                            <>
                                                <div className="rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-bold p-3.5 text-center">
                                                    This is your listing.
                                                </div>
                                                <button
                                                    onClick={() => router.push(`/post?edit=${listing.id}&type=${type}`)}
                                                    className={`w-full px-5 py-3.5 rounded-xl font-bold text-sm text-white shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 active:scale-95 ${isJob ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 shadow-indigo-600/30' : 'bg-gradient-to-r from-emerald-600 to-emerald-500 shadow-emerald-600/30'} flex items-center justify-center gap-2`}
                                                >
                                                    <Pencil className="w-4 h-4" /> Edit listing
                                                </button>
                                                <button
                                                    onClick={() => router.push(`/listing/${type}/${listing.slug || id}/applications`)}
                                                    className={`w-full px-5 py-3.5 rounded-xl font-bold text-sm shadow-sm transition transform active:scale-95 ${isJob ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-500/20 hover:bg-indigo-100/50 dark:hover:bg-indigo-500/20' : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-500/20 hover:bg-emerald-100/50 dark:hover:bg-emerald-500/20'} flex items-center justify-center gap-2`}
                                                >
                                                    <Eye className="w-4 h-4" /> View applications
                                                </button>
                                            </>
                                        ) : myApplication ? (
                                            <>
                                                <button
                                                    onClick={() => setShowApplication(true)}
                                                    className={`w-full px-5 py-3.5 rounded-xl font-bold text-sm text-white shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 active:scale-95 ${isJob ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 shadow-indigo-600/30' : 'bg-gradient-to-r from-emerald-600 to-emerald-500 shadow-emerald-600/30'} flex items-center justify-center gap-2`}
                                                >
                                                    <Eye className="w-4 h-4" /> View your application
                                                </button>
                                                <button
                                                    onClick={handleWithdraw}
                                                    disabled={withdrawing}
                                                    className="w-full px-5 py-3.5 rounded-xl font-bold text-sm shadow-sm transition-all transform hover:-translate-y-0.5 active:scale-95 bg-white dark:bg-rose-500/10 text-rose-600 dark:text-rose-300 border border-rose-100 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/20 hover:border-rose-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                                >
                                                    {withdrawing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                                    {withdrawing ? 'Withdrawing...' : 'Withdraw application'}
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                onClick={goToApply}
                                                className={`w-full px-5 py-3.5 rounded-xl font-bold text-sm text-white shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 active:scale-95 ${isJob ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 shadow-indigo-600/30' : 'bg-gradient-to-r from-emerald-600 to-emerald-500 shadow-emerald-600/30'} flex items-center justify-center gap-2`}
                                            >
                                                <CheckCircle2 className="w-4 h-4" /> {isJob ? 'Apply for this job' : 'Apply for this room'}
                                            </button>
                                        )}
                                        {!isMine && (
                                            <button
                                                onClick={handleChatNavigation}
                                                className={`w-full px-5 py-3.5 rounded-xl font-bold text-sm shadow-sm transition transform active:scale-95 ${isJob ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-500/20 hover:bg-indigo-100/50 dark:hover:bg-indigo-500/20' : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-500/20 hover:bg-emerald-100/50 dark:hover:bg-emerald-500/20'
                                                    } flex items-center justify-center gap-2`}
                                            >
                                                <MessageCircle className="w-4 h-4" /> Message owner
                                            </button>
                                        )}
                                        <button
                                            onClick={() => setShowShareModal(true)}
                                            className="w-full px-5 py-3.5 rounded-xl font-bold text-sm bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 transition transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            <Share2 className="w-4 h-4" /> Share listing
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

        {showShareModal && (
            <div 
                className="fixed inset-0 z-[2000] flex items-center justify-center px-4 py-8 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200" 
                onClick={() => setShowShareModal(false)}
            >
                <div 
                    className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-800 max-w-sm w-full p-6 relative overflow-hidden animate-in zoom-in-95 duration-200" 
                    onClick={e => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-lg font-black text-gray-900 dark:text-slate-100">Share this listing</h3>
                        <button 
                            onClick={() => setShowShareModal(false)} 
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Social Buttons Grid */}
                    <div className="grid grid-cols-4 gap-3 mb-6">
                        {sharePlatforms.map((platform) => (
                            <a
                                key={platform.name}
                                href={platform.url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => setShowShareModal(false)}
                                className="flex flex-col items-center gap-1.5 p-3 rounded-2xl hover:scale-105 transition-transform duration-200"
                            >
                                <div className={`w-11 h-11 ${platform.color} rounded-full flex items-center justify-center shadow-md`}>
                                    {platform.icon}
                                </div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">{platform.name}</span>
                            </a>
                        ))}
                    </div>

                    {/* Link Copy Bar */}
                    <div className="space-y-2">
                        <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest px-1">Or copy link</span>
                        <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 rounded-xl p-1.5 pl-3.5">
                            <span className="text-xs text-slate-400 dark:text-slate-500 truncate select-all flex-1 font-medium">
                                {shareUrl}
                            </span>
                            <button
                                onClick={handleCopyLink}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition transform active:scale-95 flex items-center gap-1.5 shrink-0 cursor-pointer"
                            >
                                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                {copiedLink ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )}
        </>
    );
}

function RoutedListingDetail() {
    const params = useParams();
    const type = typeof params.type === 'string' ? params.type : '';
    const id = String(params.id ?? '');

    // The 4 new marketplace categories use the dedicated detail view —
    // they have inquiries, not job/room-style applications.
    if (MARKETPLACE_DETAIL_TYPES.has(type)) {
        return (
            <MarketplaceListingDetail
                type={type as 'item' | 'vehicle' | 'service' | 'event'}
                idOrSlug={id}
            />
        );
    }
    return <ListingDetailContent />;
}

export default function ListingDetail() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-gray-500 dark:text-slate-400 font-bold">Loading listing details...</div>}>
            <RoutedListingDetail />
        </Suspense>
    );
}
