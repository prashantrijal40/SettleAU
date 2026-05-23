"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useRouter } from 'next/navigation';
import {
    MessageCircle, CheckCircle, XCircle, ArrowLeft, Mail, Phone, FileText,
    Download, Calendar, Clock, Briefcase, DollarSign, BadgeCheck, ChevronDown,
} from 'lucide-react';
import Link from 'next/link';
import { useToast } from '../../../../../context/ToastContext';

const slugify = (text: string) =>
    text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/[-\s]+/g, '-').trim();

const statusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'approved' || s === 'accepted')
        return 'bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
    if (s === 'rejected' || s === 'declined')
        return 'bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
    return 'bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
};

const formatDate = (iso?: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString();
};

export default function ListingApplications() {
    const params = useParams();
    const type = params.type as string;
    const id = params.id as string;
    const isJob = type === 'job';
    const [applications, setApplications] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState<Set<number>>(new Set());
    const router = useRouter();
    const { showToast } = useToast();

    useEffect(() => {
        if (type !== 'job' && type !== 'room') {
            router.push('/profile');
            return;
        }

        const token = localStorage.getItem('access_token');
        if (!token) {
            router.push('/login');
            return;
        }

        const endpoint = isJob
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}/applications/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/rooms/${id}/applications/`;

        axios.get(endpoint, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => {
                setApplications(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, [id, type, isJob, router]);

    const handleStatusChange = (appId: number, status: string) => {
        const token = localStorage.getItem('access_token');
        const endpoint = isJob
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/applications/${appId}/status/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/room-applications/${appId}/status/`;

        axios.put(endpoint, { status }, { headers: { Authorization: `Bearer ${token}` } })
            .then(() => {
                setApplications(applications.map(app => app.id === appId ? { ...app, status } : app));
            })
            .catch(() => showToast('Failed to update status', 'error'));
    };

    const toggleExpanded = (appId: number) => {
        setExpanded(prev => {
            const next = new Set(prev);
            if (next.has(appId)) next.delete(appId);
            else next.add(appId);
            return next;
        });
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400">Loading applications...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-12 px-4 font-sans">
            <div className="max-w-5xl mx-auto">
                <Link href="/profile?tab=listings" className="inline-flex items-center text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 mb-6 font-bold transition">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back to My Listings
                </Link>

                <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 p-5 md:p-8 mb-6">
                    <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                            isJob
                                ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                                : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                        }`}>
                            {isJob ? <Briefcase className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                                {isJob ? 'Job' : 'Room'} listing
                            </p>
                            <h1 className="text-xl md:text-3xl font-black text-gray-900 dark:text-slate-100 leading-tight">
                                Applications ({applications.length})
                            </h1>
                            <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium mt-1">
                                Review the candidates who applied to this listing.
                            </p>
                        </div>
                    </div>
                </div>

                {applications.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-12 text-center shadow-sm">
                        <p className="text-gray-500 dark:text-slate-400 text-base font-medium">No one has applied to this {type} yet.</p>
                    </div>
                ) : (
                    <div className="space-y-3 md:space-y-4">
                        {applications.map(app => {
                            const isOpen = expanded.has(app.id);
                            const initials = (app.applicant_name || '').match(/\b\w/g)?.slice(0, 2).join('').toUpperCase() || '?';
                            return (
                                <div key={app.id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden">
                                    {/* Summary row (always visible) */}
                                    <div className="flex flex-col md:flex-row md:items-center gap-4 p-4 md:p-5">
                                        <button
                                            onClick={() => toggleExpanded(app.id)}
                                            className="flex items-center gap-3 md:gap-4 flex-1 min-w-0 text-left group"
                                        >
                                            <div className="w-11 h-11 md:w-12 md:h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-sm md:text-base shadow-sm shrink-0">
                                                {initials}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="font-black text-gray-900 dark:text-slate-100 text-sm md:text-base truncate">{app.applicant_name || 'Anonymous'}</span>
                                                    {app.applicant_is_verified && (
                                                        <span title="Verified" className="inline-flex items-center text-blue-600 dark:text-blue-400">
                                                            <BadgeCheck className="w-4 h-4" />
                                                        </span>
                                                    )}
                                                    <span className={`px-2 py-0.5 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest ${statusBadge(app.status)}`}>
                                                        {app.status || 'Pending'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2 text-[11px] md:text-xs text-gray-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                                                    <Clock className="w-3 h-3 shrink-0" />
                                                    <span>Applied {formatDate(app.applied_at)}</span>
                                                    {app.applicant_email && <span className="truncate">• {app.applicant_email}</span>}
                                                </div>
                                            </div>
                                            <ChevronDown className={`w-5 h-5 text-gray-400 dark:text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                        </button>

                                        <div className="flex items-center gap-2 md:shrink-0">
                                            {(app.status || '').toLowerCase() === 'pending' && (
                                                <>
                                                    <button onClick={() => handleStatusChange(app.id, 'Approved')} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors">
                                                        <CheckCircle className="w-4 h-4" /> Approve
                                                    </button>
                                                    <button onClick={() => handleStatusChange(app.id, 'Rejected')} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors">
                                                        <XCircle className="w-4 h-4" /> Reject
                                                    </button>
                                                </>
                                            )}
                                            <Link
                                                href={`/chat/${slugify(app.listing_title || '')}--${type}_${app.listing_slug || id}_user_${app.applicant_id}`}
                                                className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                                            >
                                                <MessageCircle className="w-4 h-4" /> Chat
                                            </Link>
                                        </div>
                                    </div>

                                    {/* Expanded detail */}
                                    {isOpen && (
                                        <div className="border-t border-gray-100 dark:border-slate-800 p-4 md:p-5 bg-gray-50/50 dark:bg-slate-950/40 space-y-4 animate-in fade-in slide-in-from-top-1 duration-150">
                                            {/* Contact */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                {app.contact_email ? (
                                                    <a href={`mailto:${app.contact_email}`} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-colors min-w-0">
                                                        <span className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                                                            <Mail className="w-4 h-4" />
                                                        </span>
                                                        <span className="flex-1 min-w-0">
                                                            <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Email</span>
                                                            <span className="block text-xs font-bold text-gray-900 dark:text-slate-100 truncate">{app.contact_email}</span>
                                                        </span>
                                                    </a>
                                                ) : null}
                                                {app.phone ? (
                                                    <a href={`tel:${app.phone}`} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-colors min-w-0">
                                                        <span className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                                                            <Phone className="w-4 h-4" />
                                                        </span>
                                                        <span className="flex-1 min-w-0">
                                                            <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Phone</span>
                                                            <span className="block text-xs font-bold text-gray-900 dark:text-slate-100 truncate">{app.phone}</span>
                                                        </span>
                                                    </a>
                                                ) : null}
                                            </div>

                                            {/* Job-specific */}
                                            {isJob && (
                                                <>
                                                    {(app.years_experience || app.available_start) && (
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                            {app.years_experience && (
                                                                <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl">
                                                                    <span className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                                                                        <Clock className="w-4 h-4" />
                                                                    </span>
                                                                    <span>
                                                                        <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Experience</span>
                                                                        <span className="block text-xs font-bold text-gray-900 dark:text-slate-100">{app.years_experience}</span>
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {app.available_start && (
                                                                <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl">
                                                                    <span className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-500/15 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                                                                        <Calendar className="w-4 h-4" />
                                                                    </span>
                                                                    <span>
                                                                        <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Available from</span>
                                                                        <span className="block text-xs font-bold text-gray-900 dark:text-slate-100">{formatDate(app.available_start)}</span>
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    {app.cover_letter && (
                                                        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-3 md:p-4">
                                                            <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                                                <FileText className="w-3.5 h-3.5" /> Cover letter
                                                            </p>
                                                            <p className="text-xs md:text-sm text-gray-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed break-words">{app.cover_letter}</p>
                                                        </div>
                                                    )}

                                                    {app.resume_url && (
                                                        <a
                                                            href={app.resume_url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="flex items-center gap-3 p-3 md:p-4 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:bg-indigo-50/30 dark:hover:bg-indigo-500/10 transition-colors group"
                                                        >
                                                            <span className="w-9 h-9 rounded-lg bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                                                <Download className="w-4 h-4" />
                                                            </span>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Resume</p>
                                                                <p className="text-xs font-bold text-indigo-600 dark:text-indigo-300 truncate">View / Download</p>
                                                            </div>
                                                        </a>
                                                    )}
                                                </>
                                            )}

                                            {/* Room-specific */}
                                            {!isJob && (
                                                <>
                                                    {(app.occupation || app.monthly_income || app.move_in_date) && (
                                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                                            {app.occupation && (
                                                                <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl">
                                                                    <span className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                                                                        <Briefcase className="w-4 h-4" />
                                                                    </span>
                                                                    <span className="min-w-0">
                                                                        <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Occupation</span>
                                                                        <span className="block text-xs font-bold text-gray-900 dark:text-slate-100 truncate">{app.occupation}</span>
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {app.monthly_income && (
                                                                <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl">
                                                                    <span className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                                                                        <DollarSign className="w-4 h-4" />
                                                                    </span>
                                                                    <span className="min-w-0">
                                                                        <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Monthly income</span>
                                                                        <span className="block text-xs font-bold text-gray-900 dark:text-slate-100 truncate">{app.monthly_income}</span>
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {app.move_in_date && (
                                                                <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl">
                                                                    <span className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-500/15 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                                                                        <Calendar className="w-4 h-4" />
                                                                    </span>
                                                                    <span>
                                                                        <span className="block text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Move-in</span>
                                                                        <span className="block text-xs font-bold text-gray-900 dark:text-slate-100">{formatDate(app.move_in_date)}</span>
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    {app.message && (
                                                        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-3 md:p-4">
                                                            <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                                                <FileText className="w-3.5 h-3.5" /> About the applicant
                                                            </p>
                                                            <p className="text-xs md:text-sm text-gray-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed break-words">{app.message}</p>
                                                        </div>
                                                    )}
                                                </>
                                            )}

                                            {!app.cover_letter && !app.message && !app.resume_url && !app.phone && !app.contact_email && (
                                                <p className="text-xs text-gray-400 dark:text-slate-500 italic text-center py-2">
                                                    The applicant didn't provide additional details.
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
