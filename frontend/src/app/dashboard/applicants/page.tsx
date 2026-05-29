"use client";
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import axios from 'axios';
import Link from 'next/link';
import {
    Inbox, Layers, Clock, CheckCircle2, XCircle,
    BadgeCheck, MessageCircle, ChevronRight,
} from 'lucide-react';
import { useToast } from '../../../context/ToastContext';
import { Skeleton } from '../../../components/ui/Skeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { SectionToolbar, FilterChips } from '../_components/SectionToolbar';
import { useDashboardCounts } from '../_components/DashboardCountsContext';
import { matchesText, statusEq, statusBadgeClass, slugify, formatDate } from '../_components/section-utils';
import type { ReceivedApplication } from '../../../types';

const API = process.env.NEXT_PUBLIC_API_URL;
type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

export default function ApplicantsPage() {
    const { showToast } = useToast();
    const { refresh } = useDashboardCounts();
    const { data, isLoading, mutate } = useSWR<ReceivedApplication[]>('/api/listings/received-applications/');
    const apps = useMemo(() => data ?? [], [data]);

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState<StatusFilter>('all');

    const filtered = useMemo(() => apps.filter(a =>
        statusEq(status, a.status) && matchesText(search, a.applicant_name, a.applicant_email, a.listing_title)
    ), [apps, status, search]);

    const statusOptions = useMemo(() => ([
        { id: 'all' as const, label: 'All', icon: Layers, count: apps.length, activeBg: 'bg-indigo-600' },
        { id: 'pending' as const, label: 'Pending', icon: Clock, count: apps.filter(a => (a.status || '').toLowerCase() === 'pending').length, activeBg: 'bg-amber-500' },
        { id: 'approved' as const, label: 'Approved', icon: CheckCircle2, count: apps.filter(a => ['approved', 'accepted'].includes((a.status || '').toLowerCase())).length, activeBg: 'bg-emerald-500' },
        { id: 'rejected' as const, label: 'Rejected', icon: XCircle, count: apps.filter(a => ['rejected', 'declined'].includes((a.status || '').toLowerCase())).length, activeBg: 'bg-rose-500' },
    ]), [apps]);

    const handleStatusChange = async (app: ReceivedApplication, newStatus: string) => {
        const token = localStorage.getItem('access_token');
        if (!token) return;
        const endpoint = app.listing_type === 'job'
            ? `${API}/api/applications/${app.id}/status/`
            : `${API}/api/room-applications/${app.id}/status/`;
        try {
            await axios.put(endpoint, { status: newStatus }, { headers: { Authorization: `Bearer ${token}` } });
            showToast(`Application ${newStatus.toLowerCase()} successfully.`, 'success');
            mutate(); refresh();
        } catch { showToast('Failed to update status.', 'error'); }
    };

    return (
        <div>
            <SectionToolbar
                title="Applicants"
                subtitle={isLoading ? 'Loading…' : `${filtered.length} of ${apps.length} applicant${apps.length === 1 ? '' : 's'}`}
                searchValue={search}
                onSearch={setSearch}
                searchPlaceholder="Search name, email or listing…"
                filter={<FilterChips value={status} onChange={setStatus} options={statusOptions} />}
            />

            {isLoading ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 divide-y divide-gray-100 dark:divide-slate-800/80">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-4 p-5"><Skeleton className="w-11 h-11" rounded="md" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/2" /></div></div>
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <EmptyState
                    icon={<Inbox className="w-7 h-7" />}
                    title={apps.length === 0 ? 'No applicants yet' : 'No applicants match'}
                    description={apps.length === 0 ? 'When people apply to your job or room listings, they appear here.' : 'Try a different status or keyword.'}
                />
            ) : (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800/80">
                    {filtered.map(app => {
                        const isJob = app.listing_type === 'job';
                        const initials = (app.applicant_name || '').match(/\b\w/g)?.slice(0, 2).join('').toUpperCase() || '?';
                        const detailHref = `/listing/${app.listing_type}/${app.listing_slug || app.listing_id}/applications`;
                        const chatHref = `/chat/${slugify(app.listing_title || '')}--${app.listing_type}_${app.listing_slug || app.listing_id}_user_${app.applicant_id}`;
                        return (
                            <div key={`${app.listing_type}-${app.id}`} className="flex flex-col md:flex-row md:items-center gap-4 p-5 hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors">
                                <div className="flex items-center gap-4 flex-1 min-w-0">
                                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-sm shadow-sm shrink-0">{initials}</div>
                                    <div className="flex-grow min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-base font-black text-gray-900 dark:text-slate-100 truncate">{app.applicant_name || 'Anonymous'}</span>
                                            {app.applicant_is_verified && <BadgeCheck className="w-4 h-4 text-blue-500 shrink-0" />}
                                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest shrink-0 ${statusBadgeClass(app.status)}`}>{app.status || 'pending'}</span>
                                        </div>
                                        <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                                            <span className={`text-[9px] uppercase tracking-widest font-black px-1.5 py-0.5 rounded-md shrink-0 ${isJob ? 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300' : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'}`}>{isJob ? 'Job' : 'Room'}</span>
                                            <span className="truncate text-gray-700 dark:text-slate-300">{app.listing_title}</span>
                                        </p>
                                        <p className="flex items-center gap-1 text-[10px] text-gray-400 dark:text-slate-500 mt-1 font-semibold"><Clock className="w-3.5 h-3.5" /> Received {formatDate(app.applied_at || app.created_at)}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 md:shrink-0 flex-wrap">
                                    {(app.status || '').toLowerCase() === 'pending' && (
                                        <>
                                            <button onClick={() => handleStatusChange(app, 'Approved')} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors"><CheckCircle2 className="w-4 h-4" /> Approve</button>
                                            <button onClick={() => handleStatusChange(app, 'Rejected')} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors"><XCircle className="w-4 h-4" /> Reject</button>
                                        </>
                                    )}
                                    <Link href={chatHref} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"><MessageCircle className="w-4 h-4" /> Chat</Link>
                                    <Link href={detailHref} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors" title="Open full applicant detail"><ChevronRight className="w-4 h-4" /></Link>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
