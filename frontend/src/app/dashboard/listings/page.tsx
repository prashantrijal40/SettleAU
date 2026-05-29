"use client";
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import axios from 'axios';
import Link from 'next/link';
import {
    Layers, Briefcase, Home, ShoppingBag, Car, Wrench, Calendar,
    Trash2, FileText, Pencil, Lock, Unlock, PlusCircle,
} from 'lucide-react';
import ListingCard from '../../../components/ListingCard';
import { useToast } from '../../../context/ToastContext';
import { useConfirm } from '../../../context/ConfirmContext';
import { Skeleton } from '../../../components/ui/Skeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { SectionToolbar, FilterChips } from '../_components/SectionToolbar';
import { useDashboardCounts } from '../_components/DashboardCountsContext';
import { matchesText } from '../_components/section-utils';
import type { Listing } from '../../../types';

const API = process.env.NEXT_PUBLIC_API_URL;
type TypeFilter = 'all' | 'job' | 'room' | 'item' | 'vehicle' | 'service' | 'event';

const TYPE_OPTIONS: { id: TypeFilter; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'all', label: 'All', icon: Layers },
    { id: 'job', label: 'Jobs', icon: Briefcase },
    { id: 'room', label: 'Rooms', icon: Home },
    { id: 'item', label: 'Items', icon: ShoppingBag },
    { id: 'vehicle', label: 'Vehicles', icon: Car },
    { id: 'service', label: 'Services', icon: Wrench },
    { id: 'event', label: 'Events', icon: Calendar },
];

const hasApplications = (t: string) => t === 'job' || t === 'room';

export default function ListingsPage() {
    const { showToast } = useToast();
    const { showConfirm } = useConfirm();
    const { refresh } = useDashboardCounts();
    const { data, isLoading, mutate } = useSWR<Listing[]>('/api/listings/my/');
    const listings = useMemo(() => data ?? [], [data]);

    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

    const filtered = useMemo(() => listings.filter(l =>
        (typeFilter === 'all' || l.type === typeFilter) && matchesText(search, l.title, l.location)
    ), [listings, typeFilter, search]);

    // Always show the full category filter set (with live counts) so users can switch
    // between any listing type, not just the ones they currently have.
    const typeOptions = useMemo(() => TYPE_OPTIONS.map(o => ({
        ...o,
        count: o.id === 'all' ? listings.length : listings.filter(l => l.type === o.id).length,
    })), [listings]);

    const afterMutation = () => { mutate(); refresh(); };

    const handleDelete = async (id: string | number, type: string, e: React.MouseEvent) => {
        e.preventDefault(); e.stopPropagation();
        if (!(await showConfirm({ title: 'Delete Listing', message: 'Are you sure you want to delete this listing?', confirmText: 'Delete', type: 'danger' }))) return;
        const token = localStorage.getItem('access_token');
        const endpoint = type === 'job' ? 'jobs' : type === 'room' ? 'rooms' : `${type}s`;
        try {
            await axios.delete(`${API}/api/${endpoint}/${id}/`, { headers: { Authorization: `Bearer ${token}` } });
            showToast('Listing deleted successfully.', 'success');
            afterMutation();
        } catch { showToast('Failed to delete listing.', 'error'); }
    };

    const handleToggleStatus = async (id: string | number, type: string, isActive: boolean) => {
        const newStatus = !isActive;
        const action = newStatus ? 'Re-open' : 'Close';
        if (!(await showConfirm({ title: 'Update Status', message: `${action} this listing?`, confirmText: action, type: 'info' }))) return;
        const token = localStorage.getItem('access_token');
        const endpoint = type === 'job' ? 'jobs' : type === 'room' ? 'rooms' : `${type}s`;
        try {
            await axios.patch(`${API}/api/${endpoint}/${id}/`, { is_active: newStatus }, { headers: { Authorization: `Bearer ${token}` } });
            showToast(`Listing ${newStatus ? 're-opened' : 'closed'} successfully.`, 'success');
            afterMutation();
        } catch { showToast(`Failed to ${action.toLowerCase()} listing.`, 'error'); }
    };

    return (
        <div>
            <SectionToolbar
                title="My Listings"
                subtitle={isLoading ? 'Loading…' : `${filtered.length} of ${listings.length} listing${listings.length === 1 ? '' : 's'}`}
                searchValue={search}
                onSearch={setSearch}
                searchPlaceholder="Search your listings…"
                filter={<FilterChips value={typeFilter} onChange={setTypeFilter} options={typeOptions} />}
                actions={(
                    <Link href="/post" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 active:scale-95 transition-all shadow-sm">
                        <PlusCircle className="w-4 h-4" /> <span className="hidden sm:inline">Post</span>
                    </Link>
                )}
            />

            {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="rounded-3xl border border-gray-100 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
                            <Skeleton className="h-52 w-full" rounded="md" />
                            <div className="p-6 space-y-3"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-3 w-1/2" /><Skeleton className="h-8 w-full" /></div>
                        </div>
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <EmptyState
                    icon={<Layers className="w-7 h-7" />}
                    title={search || typeFilter !== 'all' ? 'No listings match' : 'No listings yet'}
                    description={search || typeFilter !== 'all' ? 'Try a different search or filter.' : 'Create job, room or marketplace listings to reach people settling in Australia.'}
                    action={search || typeFilter !== 'all'
                        ? <Button variant="secondary" onClick={() => { setSearch(''); setTypeFilter('all'); }}>Reset</Button>
                        : <Link href="/post" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 transition-all shadow-md"><PlusCircle className="w-4 h-4" /> Post a listing</Link>}
                />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {filtered.map(listing => (
                        <div key={`${listing.type}-${listing.id}`} className="relative group rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-lg overflow-hidden flex flex-col transition-all duration-300 md:hover:-translate-y-0.5 bg-white dark:bg-slate-900">
                            <span className={`absolute top-3 left-3 z-20 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm ${listing.is_active ? 'bg-emerald-500 text-white' : 'bg-gray-700 text-white'}`}>
                                {listing.is_active ? 'Active' : 'Closed'}
                            </span>
                            <button
                                onClick={(e) => handleDelete(listing.id, listing.type, e)}
                                className="absolute top-3 right-3 z-20 p-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-rose-500 rounded-full shadow-md md:opacity-0 md:group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all duration-200 active:scale-90"
                                title="Delete listing"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>

                            <ListingCard listing={listing} showButton={false} showSaveButton={false} from="listings" />

                            <div className="flex flex-col border-t border-gray-100 dark:border-slate-800/85 mt-auto">
                                {hasApplications(listing.type) && (
                                    <Link href={`/listing/${listing.type}/${listing.slug || listing.id}/applications`} className="w-full flex items-center justify-center gap-1.5 py-3 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-colors">
                                        <FileText className="w-4 h-4" /> View Applications
                                    </Link>
                                )}
                                <div className={`grid grid-cols-2 divide-x divide-gray-100 dark:divide-slate-800 ${hasApplications(listing.type) ? 'border-t border-gray-100 dark:border-slate-800' : ''}`}>
                                    <Link href={`/post?edit=${listing.id}&type=${listing.type}`} className="flex items-center justify-center gap-1.5 py-3 text-xs font-black text-gray-700 dark:text-slate-300 bg-gray-50/50 dark:bg-slate-800/40 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                        <Pencil className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" /> Edit
                                    </Link>
                                    <button
                                        onClick={() => handleToggleStatus(listing.id, listing.type, listing.is_active)}
                                        className={`flex items-center justify-center gap-1.5 py-3 text-xs font-black transition-colors ${listing.is_active ? 'text-rose-600 dark:text-rose-400 bg-rose-50/20 dark:bg-rose-950/10 hover:bg-rose-100/50 dark:hover:bg-rose-950/30' : 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/20 dark:bg-emerald-950/10 hover:bg-emerald-100/50 dark:hover:bg-emerald-950/30'}`}
                                    >
                                        {listing.is_active ? (<><Lock className="w-3.5 h-3.5" /> Close</>) : (<><Unlock className="w-3.5 h-3.5" /> Re-open</>)}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
