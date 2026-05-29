"use client";
import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { useToast } from '../../../context/ToastContext';
import { useConfirm } from '../../../context/ConfirmContext';
import { useProfile } from '../../../hooks/useProfile';
import { Skeleton } from '../../../components/ui/Skeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { SectionToolbar } from '../_components/SectionToolbar';
import { useDashboardCounts } from '../_components/DashboardCountsContext';
import { matchesText, timeAgo } from '../_components/section-utils';

const API = process.env.NEXT_PUBLIC_API_URL;

interface ReportRow {
    id: number;
    post_id: number;
    post_content: string;
    reporter_email: string;
    author_email: string;
    reason: string;
    created_at: string;
}

const ACTIONS: { action: string; label: string; cls: string }[] = [
    { action: 'hide_post', label: 'Hide Post', cls: 'text-orange-700 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/20 dark:hover:bg-orange-950/40' },
    { action: 'delete_post', label: 'Delete Post', cls: 'text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/40' },
    { action: 'ban_user', label: 'Ban Author', cls: 'text-red-700 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40' },
    { action: 'dismiss', label: 'Dismiss Report', cls: 'text-gray-600 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300' },
];

export default function ReportsPage() {
    const router = useRouter();
    const { showToast } = useToast();
    const { showConfirm } = useConfirm();
    const { profile, profileLoading } = useProfile();
    const { refresh } = useDashboardCounts();

    // Staff guard
    useEffect(() => {
        if (!profileLoading && profile && !profile.is_staff) {
            router.replace('/dashboard');
        }
    }, [profileLoading, profile, router]);

    const { data, isLoading, mutate } = useSWR<ReportRow[]>(profile?.is_staff ? '/api/feed/reports/' : null);
    const reports = useMemo(() => data ?? [], [data]);
    const [search, setSearch] = useState('');
    const filtered = useMemo(() => reports.filter(r => matchesText(search, r.reason, r.post_content, r.reporter_email, r.author_email)), [reports, search]);

    const handleAction = async (reportId: number, action: string) => {
        if (!(await showConfirm({ title: 'Confirm Action', message: `Perform action: ${action.replace('_', ' ')}?`, confirmText: 'Confirm', type: 'warning' }))) return;
        try {
            await axios.post(`${API}/api/feed/reports/${reportId}/action/`, { action }, { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } });
            showToast('Action performed successfully.', 'success');
            mutate(); refresh();
        } catch (err) {
            const msg = axios.isAxiosError(err) && (err.response?.data?.error as string);
            showToast(msg || 'Failed to perform action.', 'error');
        }
    };

    if (!profileLoading && profile && !profile.is_staff) return null;

    return (
        <div>
            <SectionToolbar
                title="Reports"
                subtitle={isLoading ? 'Loading…' : `${filtered.length} flagged post${filtered.length === 1 ? '' : 's'} awaiting review`}
                searchValue={search}
                onSearch={setSearch}
                searchPlaceholder="Search reason, content or email…"
            />

            {isLoading ? (
                <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-5 space-y-3"><Skeleton className="h-4 w-1/4" /><Skeleton className="h-16 w-full" /></div>
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <EmptyState
                    icon={<CheckCircle2 className="w-7 h-7 text-emerald-500" />}
                    title={reports.length === 0 ? 'Clean slate!' : 'No reports match'}
                    description={reports.length === 0 ? 'There are no pending reports to review.' : 'Try a different keyword.'}
                />
            ) : (
                <div className="space-y-4">
                    {filtered.map(report => (
                        <div key={report.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-100 dark:border-rose-950/40 shadow-sm overflow-hidden p-5">
                            <div className="flex flex-col md:flex-row md:items-start gap-4">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                                        <span className="px-2.5 py-0.5 bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 text-xs font-black rounded-lg uppercase tracking-wider">Report #{report.id}</span>
                                        <span className="text-xs text-gray-400 dark:text-slate-500 tabular-nums font-semibold">{timeAgo(report.created_at)}</span>
                                    </div>
                                    <h4 className="text-xs font-black uppercase text-gray-400 dark:text-slate-500 mb-1">Reason for report</h4>
                                    <p className="text-sm text-rose-600 dark:text-rose-400 font-bold mb-3">{report.reason}</p>
                                    <h4 className="text-xs font-black uppercase text-gray-400 dark:text-slate-500 mb-1">Post content</h4>
                                    <p className="text-sm text-gray-700 dark:text-slate-300 bg-gray-50 dark:bg-slate-950 p-4 rounded-xl border border-gray-100 dark:border-slate-800 break-words leading-relaxed">{report.post_content || '(No text content)'}</p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs font-medium">
                                        <div className="bg-gray-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-gray-100/50 dark:border-slate-800"><span className="block text-[10px] uppercase font-black text-gray-400 dark:text-slate-500 mb-0.5">Reporter</span><span className="text-gray-900 dark:text-slate-200 font-bold break-all">{report.reporter_email}</span></div>
                                        <div className="bg-gray-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-gray-100/50 dark:border-slate-800"><span className="block text-[10px] uppercase font-black text-gray-400 dark:text-slate-500 mb-0.5">Author</span><span className="text-gray-900 dark:text-slate-200 font-bold break-all">{report.author_email}</span></div>
                                    </div>
                                </div>
                                <div className="w-full md:w-48 shrink-0 flex flex-col gap-2 border-t md:border-t-0 md:border-l border-gray-100 dark:border-slate-800 pt-4 md:pt-0 md:pl-4">
                                    <span className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-1">Actions</span>
                                    {ACTIONS.map(({ action, label, cls }) => (
                                        <button key={action} onClick={() => handleAction(report.id, action)} className={`w-full text-left px-3 py-2 text-xs font-black rounded-xl transition-colors ${cls}`}>{label}</button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
