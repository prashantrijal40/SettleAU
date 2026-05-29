"use client";
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import axios from 'axios';
import Link from 'next/link';
import {
    SendHorizonal, Layers, Briefcase, Home, Clock, CheckCircle2, XCircle,
    Eye, MessageCircle,
} from 'lucide-react';
import { useToast } from '../../../context/ToastContext';
import { useConfirm } from '../../../context/ConfirmContext';
import { useProfile } from '../../../hooks/useProfile';
import { Skeleton } from '../../../components/ui/Skeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { SectionToolbar, FilterChips } from '../_components/SectionToolbar';
import { matchesText, statusEq, statusBadgeClass, formatDate, buildChatHref } from '../_components/section-utils';
import type { Application, RoomApplication } from '../../../types';

const API = process.env.NEXT_PUBLIC_API_URL;
type Kind = 'job' | 'room';
type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';
type TypeFilter = 'all' | Kind;

/** Normalised row so jobs + rooms render through one list. */
interface AppRow {
    key: string;
    kind: Kind;
    id: number;
    title: string;
    location: string;
    status: string;
    appliedAt?: string;
    slug?: string;
    listingId?: number;
}

export default function ApplicationsPage() {
    const { showToast } = useToast();
    const { showConfirm } = useConfirm();
    const { profile } = useProfile();
    const { data: jobApps, isLoading: l1, mutate: mJobs } = useSWR<Application[]>('/api/listings/my-applications/');
    const { data: roomApps, isLoading: l2, mutate: mRooms } = useSWR<RoomApplication[]>('/api/listings/my-room-applications/');
    const isLoading = l1 || l2;

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState<StatusFilter>('all');
    const [type, setType] = useState<TypeFilter>('all');

    const rows: AppRow[] = useMemo(() => {
        const j = (jobApps ?? []).map<AppRow>(a => ({ key: `job-${a.id}`, kind: 'job', id: a.id, title: a.job_title, location: a.job_location, status: a.status, appliedAt: a.applied_at || a.created_at, slug: a.job_slug, listingId: a.job }));
        const r = (roomApps ?? []).map<AppRow>(a => ({ key: `room-${a.id}`, kind: 'room', id: a.id, title: a.room_title, location: a.room_location, status: a.status, appliedAt: a.applied_at || a.created_at, slug: a.room_slug, listingId: a.room }));
        return [...j, ...r].sort((a, b) => new Date(b.appliedAt || 0).getTime() - new Date(a.appliedAt || 0).getTime());
    }, [jobApps, roomApps]);

    const filtered = useMemo(() => rows.filter(row =>
        (type === 'all' || row.kind === type) && statusEq(status, row.status) && matchesText(search, row.title, row.location)
    ), [rows, type, status, search]);

    const typeOptions = useMemo(() => ([
        { id: 'all' as const, label: 'All', icon: Layers, count: rows.length },
        { id: 'job' as const, label: 'Jobs', icon: Briefcase, count: rows.filter(r => r.kind === 'job').length },
        { id: 'room' as const, label: 'Rooms', icon: Home, count: rows.filter(r => r.kind === 'room').length },
    ]), [rows]);

    const statusOptions = useMemo(() => ([
        { id: 'all' as const, label: 'All', icon: Layers, count: rows.length, activeBg: 'bg-indigo-600' },
        { id: 'pending' as const, label: 'Pending', icon: Clock, count: rows.filter(r => (r.status || '').toLowerCase() === 'pending').length, activeBg: 'bg-amber-500' },
        { id: 'approved' as const, label: 'Approved', icon: CheckCircle2, count: rows.filter(r => ['approved', 'accepted'].includes((r.status || '').toLowerCase())).length, activeBg: 'bg-emerald-500' },
        { id: 'rejected' as const, label: 'Rejected', icon: XCircle, count: rows.filter(r => ['rejected', 'declined'].includes((r.status || '').toLowerCase())).length, activeBg: 'bg-rose-500' },
    ]), [rows]);

    const handleWithdraw = async (row: AppRow) => {
        if (!(await showConfirm({ title: 'Withdraw Application', message: 'Withdraw this application? This cannot be undone.', confirmText: 'Withdraw', type: 'danger' }))) return;
        const token = localStorage.getItem('access_token');
        if (!token) return;
        const slugOrId = row.slug || row.listingId;
        try {
            await axios.delete(`${API}/api/${row.kind === 'job' ? 'jobs' : 'rooms'}/${slugOrId}/my-application/`, { headers: { Authorization: `Bearer ${token}` } });
            showToast('Application withdrawn successfully.', 'success');
            if (row.kind === 'job') mJobs(); else mRooms();
        } catch (err) {
            const msg = axios.isAxiosError(err) && (err.response?.data?.detail as string);
            showToast(msg || 'Failed to withdraw application.', 'error');
        }
    };

    return (
        <div>
            <SectionToolbar
                title="Applications"
                subtitle={isLoading ? 'Loading…' : `${filtered.length} of ${rows.length} application${rows.length === 1 ? '' : 's'} you sent`}
                searchValue={search}
                onSearch={setSearch}
                searchPlaceholder="Search applied jobs & rooms…"
                filter={(
                    <div className="flex items-center gap-2">
                        <FilterChips value={type} onChange={setType} options={typeOptions} />
                        <FilterChips value={status} onChange={setStatus} options={statusOptions} />
                    </div>
                )}
            />

            {isLoading ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 divide-y divide-gray-100 dark:divide-slate-800/80">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-4 p-5"><Skeleton className="w-11 h-11" rounded="md" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/4" /></div></div>
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <EmptyState
                    icon={<SendHorizonal className="w-7 h-7" />}
                    title={rows.length === 0 ? "You haven't applied to anything yet" : 'No applications match'}
                    description={rows.length === 0 ? 'Browse jobs and rooms in the marketplace and apply — your applications will appear here.' : 'Try a different type, status or keyword.'}
                    action={rows.length === 0 ? <Link href="/marketplace" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 transition-all shadow-md">Browse marketplace</Link> : undefined}
                />
            ) : (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800/80">
                    {filtered.map(row => {
                        const isJob = row.kind === 'job';
                        return (
                            <div key={row.key} className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors">
                                <div className={`hidden sm:flex w-11 h-11 rounded-xl items-center justify-center shrink-0 shadow-sm border ${isJob ? 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border-sky-100/30' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100/30'}`}>
                                    {isJob ? <Briefcase className="w-5 h-5" /> : <Home className="w-5 h-5" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 mb-0.5 min-w-0">
                                        <h4 className="text-base font-black text-gray-900 dark:text-slate-100 truncate min-w-0 max-w-full">{row.title}</h4>
                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest shrink-0 ${statusBadgeClass(row.status)}`}>{row.status || 'pending'}</span>
                                    </div>
                                    <p className="text-xs text-gray-400 dark:text-slate-500 font-semibold">{row.location}</p>
                                    <p className="flex items-center gap-1.5 text-gray-400 dark:text-slate-500 font-medium text-[10px] mt-1"><Clock className="w-3.5 h-3.5" /> Applied {formatDate(row.appliedAt)}</p>
                                </div>
                                <div className="flex items-center gap-2 sm:shrink-0 flex-wrap">
                                    <Link href={`/listing/${row.kind}/${row.slug || row.listingId}`} className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors"><Eye className="w-4 h-4" /> View</Link>
                                    {profile?.id != null && (
                                        <Link href={buildChatHref(row.kind, row.slug, row.listingId, row.title, profile.id)} className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"><MessageCircle className="w-4 h-4" /> Chat</Link>
                                    )}
                                    <button onClick={() => handleWithdraw(row)} className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-rose-600 bg-rose-50 hover:bg-rose-100/60 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 transition-colors">Withdraw</button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
