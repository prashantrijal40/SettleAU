import { MapPin, Briefcase, Home, Heart, BadgeCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import axios from 'axios';
import Image from 'next/image';
import { useToast } from '../context/ToastContext';

export default function ListingCard({
    listing,
    isOwner = false,
    showButton = true,
    showSaveButton = true,
    from
}: {
    listing: any,
    isOwner?: boolean,
    showButton?: boolean,
    showSaveButton?: boolean,
    from?: string
}) {
    const isJob = listing.type === 'job';
    const slugOrId = listing.slug || listing.id;
    const { showToast } = useToast();

    // Build detail link with 'from' parameter if provided
    let detailLink = isOwner ? `/listing/${isJob ? 'job' : 'room'}/${slugOrId}/applications` : `/listing/${isJob ? 'job' : 'room'}/${slugOrId}`;
    if (from) {
        detailLink += `?from=${from}`;
    }

    const [isSaved, setIsSaved] = useState(listing.is_saved || false);

    const handleLinkClick = () => {
        // Save scroll position for homepage restoration
        if (typeof window !== 'undefined' && window.location.pathname === '/') {
            sessionStorage.setItem('home_scroll_pos', window.scrollY.toString());
        }
    };

    const handleSave = async (e: React.MouseEvent) => {
        e.preventDefault();
        const token = localStorage.getItem('access_token');
        if (!token) {
            showToast('Please login to save listings!', 'warning');
            return;
        }
        try {
            await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/${isJob ? 'job' : 'room'}/${listing.id}/save/`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setIsSaved(!isSaved);
        } catch (error) {
            console.error('Error saving', error);
        }
    };

    const jobTypeMap: Record<string, string> = { FT: 'Full-time', PT: 'Part-time', CT: 'Contract', CS: 'Casual' };
    const roomTypeMap: Record<string, string> = {
        ST: 'Studio',
        SH: 'Shared',
        PR: 'Private Room',
        UN: 'Unit',
        AP: 'Apartment',
        HO: 'House'
    };

    const stripHtml = (html: string): string => {
        if (!html) return "";
        let text = "";
        if (typeof document !== 'undefined') {
            const tmp = document.createElement('div');
            tmp.innerHTML = html;
            text = tmp.textContent || tmp.innerText || '';
        } else {
            // Fallback for SSR
            text = html
                .replace(/<[^>]+>/g, ' ')
                .replace(/&amp;/g, '&')
                .replace(/&nbsp;/g, ' ')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&quot;/g, '"')
                .replace(/&#39;/g, "'")
                .replace(/&rsquo;/g, "'")
                .replace(/&lsquo;/g, "'")
                .replace(/&ldquo;/g, '"')
                .replace(/&rdquo;/g, '"');
        }
        // Normalize ALL whitespace (newlines, tabs, and non-breaking spaces \u00A0) to a single space
        return text.replace(/[\s\u00A0]+/g, ' ').trim();
    };
    const plainDesc = listing.description ? stripHtml(listing.description) : "";

    // Handle Absolute vs Relative URL for images
    const placeholderImg = isJob ? '/placeholder-job-v2.png' : '/placeholder-room-v2.png';
    const getFullUrl = (url: string) => {
        if (!url) return '';
        if (url.startsWith('http')) {
            // Force https if the API URL is https to prevent mixed content & 301 redirects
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
    const imgSrc = listing.cover_image ? getFullUrl(listing.cover_image) : placeholderImg;

    return (
        <Link href={detailLink} onClick={handleLinkClick} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm hover:shadow-2xl dark:shadow-black/50 transition-all duration-300 flex flex-col h-full border border-gray-100 dark:border-slate-800 cursor-pointer overflow-hidden group">
            <div className="h-52 w-full bg-gray-100 dark:bg-slate-800 relative overflow-hidden">
                <Image src={imgSrc} alt={listing.title} fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-700" priority={false} />
                {!listing.is_active && from !== 'listings' && (
                    <div className="absolute top-4 left-4 z-20 px-3 py-1 bg-rose-600 text-white text-xs font-black rounded-full shadow-lg flex items-center gap-1.5 animate-pulse">
                        <span className="w-1.5 h-1.5 bg-white rounded-full"></span>
                        CLOSED
                    </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                {showSaveButton && (
                    <button
                        onClick={handleSave}
                        className="absolute top-4 right-4 z-20 p-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-full shadow-md hover:scale-110 transition-transform"
                    >
                        <Heart className={`w-5 h-5 ${isSaved ? 'fill-rose-500 text-rose-500' : 'text-gray-500 dark:text-slate-400'}`} />
                    </button>
                )}
            </div>
            <div className="p-6 flex-grow flex flex-col bg-white dark:bg-slate-900">
                <div className="flex justify-between items-start mb-3 gap-2 min-w-0">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100 leading-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors flex items-start gap-2 min-w-0 flex-1">
                        <span className="line-clamp-2 break-words min-w-0">{listing.title}</span>
                        {listing.owner_is_verified && <BadgeCheck className="text-blue-500 dark:text-blue-400 w-5 h-5 shrink-0 mt-0.5" />}
                    </h2>
                </div>

                <div className="flex items-center text-gray-500 dark:text-slate-400 text-sm mb-4 font-medium min-w-0 flex-wrap gap-y-1">
                    <div className="flex items-center min-w-0 truncate">
                        <MapPin className="w-4 h-4 mr-1 text-indigo-500 dark:text-indigo-400 shrink-0" />
                        <span className="truncate min-w-0">{listing.location}</span>
                    </div>
                    {listing.distance !== undefined && listing.distance !== null && (
                        <span className="ml-2 px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold rounded-full border border-indigo-100 dark:border-indigo-900/30 shrink-0 whitespace-nowrap">
                            {listing.distance < 1 
                                ? `${(listing.distance * 1000).toFixed(0)}m away` 
                                : `${listing.distance.toFixed(1)}km away`}
                        </span>
                    )}
                </div>

                <p className="text-gray-600 dark:text-slate-300 mb-6 line-clamp-2 text-sm leading-relaxed break-words whitespace-normal overflow-hidden">{plainDesc}</p>

                <div className="flex flex-wrap gap-2 text-xs font-bold mt-auto">
                    {isJob ? (
                        <>
                            <span className="flex items-center bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-lg border border-blue-100 dark:border-blue-900/50"><Briefcase className="w-3.5 h-3.5 mr-1.5" /> {listing.salary_range}</span>
                            <span className="bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-700 px-3 py-1.5 rounded-lg">{jobTypeMap[listing.job_type] || listing.job_type}</span>
                        </>
                    ) : (
                        <>
                            <span className="flex items-center bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 rounded-lg border border-emerald-100 dark:border-emerald-900/50"><Home className="w-3.5 h-3.5 mr-1.5" /> ${listing.price_per_week}/wk</span>
                            <span className="bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-700 px-3 py-1.5 rounded-lg">{roomTypeMap[listing.room_type] || listing.room_type}</span>
                        </>
                    )}
                </div>

                {showButton && (
                    <div className="mt-5 relative overflow-hidden transition-all duration-300">
                        <div className={`w-full py-2.5 rounded-xl font-bold transition-all duration-300 text-center text-sm shadow-sm group-hover:shadow-lg relative z-10 ${isOwner ? 'bg-indigo-600 text-white group-hover:bg-indigo-700' : (isJob ? 'bg-blue-600 text-white group-hover:bg-blue-700' : 'bg-emerald-600 text-white group-hover:bg-emerald-700')} md:opacity-0 md:translate-y-2 group-hover:md:opacity-100 group-hover:md:translate-y-0`}>
                            {isOwner ? 'View Applications' : (isJob ? 'View & Apply' : 'View & Message')}
                        </div>
                    </div>
                )}
            </div>
        </Link>
    );
}
