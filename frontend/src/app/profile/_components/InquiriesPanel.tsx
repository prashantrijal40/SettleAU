"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import {
    Inbox, Search, X, Mail, Phone, CheckCircle2, Clock, ExternalLink,
    Layers, Briefcase, Home, ShoppingBag, Car, Wrench, Calendar,
} from 'lucide-react';
import { useToast } from '../../../context/ToastContext';
import type { MarketplaceInquiry } from '../../../types';

const API = process.env.NEXT_PUBLIC_API_URL;

/** Backend `listing_type` is the Django model name (lower-case). */
const TYPE_META: Record<string, {
    label: string;
    detail: string;
    Icon: React.ComponentType<{ className?: string }>;
    accent: string;
}> = {
    joblisting:     { label: 'Job',     detail: 'job',     Icon: Briefcase,  accent: 'bg-sky-100 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300' },
    roomlisting:    { label: 'Room',    detail: 'room',    Icon: Home,       accent: 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
    itemlisting:    { label: 'Item',    detail: 'item',    Icon: ShoppingBag, accent: 'bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300' },
    vehiclelisting: { label: 'Vehicle', detail: 'vehicle', Icon: Car,        accent: 'bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300' },
    servicelisting: { label: 'Service', detail: 'service', Icon: Wrench,     accent: 'bg-violet-100 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300' },
    eventlisting:   { label: 'Event',   detail: 'event',   Icon: Calendar,   accent: 'bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300' },
};

const slugify = (text: string) =>
    text.toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/[-\s]+/g, '-')
        .trim();

type ReadFilter = 'all' | 'unread' | 'read';

interface Props {
    inquiries: MarketplaceInquiry[];
    setInquiries: React.Dispatch<React.SetStateAction<MarketplaceInquiry[]>>;
    loading: boolean;
    fetchInquiries: () => Promise<void>;
}

export function InquiriesPanel({ inquiries, setInquiries, loading, fetchInquiries }: Props) {
    const { showToast } = useToast();
    const [search, setSearch] = useState('');
    const [readFilter, setReadFilter] = useState<ReadFilter>('all');
    const [expandedId, setExpandedId] = useState<number | null>(null);

    const unreadCount = useMemo(() => inquiries.filter(i => !i.is_read).length, [inquiries]);

    const handleMarkRead = async (id: number) => {
        const token = localStorage.getItem('access_token');
        if (!token) return;
        try {
            await axios.post(
                `${API}/api/marketplace/inquiries/${id}/read/`,
                {},
                { headers: { Authorization: `Bearer ${token}` } },
            );
            setInquiries(prev => prev.map(i => i.id === id ? { ...i, is_read: true } : i));
        } catch (err) {
            console.error('Mark-read failed:', err);
            showToast('Couldn’t mark as read. Try again.', 'error');
        }
    };

    const handleMarkAllRead = async () => {
        const unread = inquiries.filter(i => !i.is_read);
        if (unread.length === 0) return;
        const token = localStorage.getItem('access_token');
        if (!token) return;
        try {
            await Promise.all(unread.map(i =>
                axios.post(
                    `${API}/api/marketplace/inquiries/${i.id}/read/`,
                    {},
                    { headers: { Authorization: `Bearer ${token}` } },
                ),
            ));
            setInquiries(prev => prev.map(i => ({ ...i, is_read: true })));
            showToast(`Marked ${unread.length} inquiries as read.`, 'success');
        } catch (err) {
            console.error('Mark-all-read failed:', err);
            showToast('Some inquiries could not be marked as read.', 'error');
        }
    };

    const filtered = useMemo(() => {
        const needle = search.trim().toLowerCase();
        return inquiries.filter(i => {
            if (readFilter === 'unread' && i.is_read) return false;
            if (readFilter === 'read' && !i.is_read) return false;
            if (!needle) return true;
            return (
                (i.sender_name || '').toLowerCase().includes(needle) ||
                (i.contact_email || '').toLowerCase().includes(needle) ||
                (i.listing_title || '').toLowerCase().includes(needle) ||
                (i.message || '').toLowerCase().includes(needle)
            );
        });
    }, [inquiries, search, readFilter]);

    if (loading) {
        return (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-16 text-center shadow-sm">
                <Inbox className="w-12 h-12 text-gray-300 dark:text-slate-700 mx-auto mb-3 animate-pulse" />
                <p className="text-sm font-bold text-gray-500 dark:text-slate-400">Loading inquiries…</p>
            </div>
        );
    }

    if (inquiries.length === 0) {
        return (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-16 text-center shadow-sm animate-in fade-in duration-300">
                <div className="w-16 h-16 bg-slate-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Inbox className="w-8 h-8 text-gray-300 dark:text-slate-700" />
                </div>
                <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No inquiries yet</h3>
                <p className="text-gray-500 dark:text-slate-400 font-medium max-w-md mx-auto">
                    When buyers, renters or attendees contact you about an item, vehicle, service or event listing, their messages will appear here.
                </p>
            </div>
        );
    }

    return (
        <div className="animate-in fade-in duration-300">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                <div className="relative flex-1 min-w-0 sm:max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search sender, email, listing or message…"
                        className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                    />
                    {search && (
                        <button type="button" onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
                <div className="flex items-center gap-2 sm:ml-auto flex-wrap">
                    <div className="grid grid-cols-3 sm:flex items-stretch sm:items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                        {([
                            { id: 'all',    label: 'All',    Icon: Layers,       count: inquiries.length, activeBg: 'bg-indigo-600' },
                            { id: 'unread', label: 'Unread', Icon: Inbox,        count: unreadCount,      activeBg: 'bg-amber-500' },
                            { id: 'read',   label: 'Read',   Icon: CheckCircle2, count: inquiries.length - unreadCount, activeBg: 'bg-emerald-500' },
                        ] as const).map(({ id, label, Icon, count, activeBg }) => {
                            const active = readFilter === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setReadFilter(id)}
                                    aria-pressed={active}
                                    className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all min-w-0 ${
                                        active ? `${activeBg} text-white shadow-sm` : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                    }`}
                                >
                                    <Icon className="w-3.5 h-3.5 shrink-0" />
                                    <span className="hidden sm:inline truncate">{label}</span>
                                    <span className={`text-[9px] px-1 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                </button>
                            );
                        })}
                    </div>
                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors"
                        >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Mark all read
                        </button>
                    )}
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-8 text-center shadow-sm">
                    <h3 className="text-base font-black text-gray-900 dark:text-slate-100 mb-1">No inquiries match</h3>
                    <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">Try a different keyword or filter.</p>
                </div>
            ) : (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800/80">
                    {filtered.map((inq) => (
                        <InquiryRow
                            key={inq.id}
                            inquiry={inq}
                            expanded={expandedId === inq.id}
                            onToggleExpand={() => setExpandedId(prev => prev === inq.id ? null : inq.id)}
                            onMarkRead={() => handleMarkRead(inq.id)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

function InquiryRow({ inquiry, expanded, onToggleExpand, onMarkRead }: {
    inquiry: MarketplaceInquiry;
    expanded: boolean;
    onToggleExpand: () => void;
    onMarkRead: () => void;
}) {
    const meta = TYPE_META[inquiry.listing_type] ?? TYPE_META.itemlisting;
    const initials = (inquiry.sender_name || inquiry.contact_email || '?').match(/\b\w/g)?.slice(0, 2).join('').toUpperCase() || '?';
    const replyHref = `mailto:${inquiry.contact_email}?subject=${encodeURIComponent('Re: ' + (inquiry.listing_title || 'your inquiry'))}`;
    const messagePreview = (inquiry.message || '').length > 160
        ? inquiry.message.slice(0, 160).trim() + '…'
        : inquiry.message;

    return (
        <div
            className={`flex flex-col md:flex-row md:items-start gap-4 p-5 transition-colors ${
                inquiry.is_read ? 'hover:bg-gray-50 dark:hover:bg-slate-800/30' : 'bg-indigo-50/30 dark:bg-indigo-500/5 hover:bg-indigo-50 dark:hover:bg-indigo-500/10'
            }`}
        >
            <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="relative shrink-0">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
                        {initials}
                    </div>
                    {!inquiry.is_read && (
                        <span
                            aria-label="Unread"
                            className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900"
                        />
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-sm md:text-base font-black text-gray-900 dark:text-slate-100 truncate">
                            {inquiry.sender_name || inquiry.contact_email || 'Anonymous'}
                        </span>
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider ${meta.accent}`}>
                            <meta.Icon className="w-2.5 h-2.5" />
                            {meta.label}
                        </span>
                        {!inquiry.is_read && (
                            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                New
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mb-2 truncate flex items-center gap-1.5">
                        <span className="text-gray-400 dark:text-slate-500">re:</span>
                        <span className="font-bold text-gray-700 dark:text-slate-300 truncate">{inquiry.listing_title || '(deleted listing)'}</span>
                    </p>
                    <p className={`text-sm text-gray-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap ${expanded ? '' : 'line-clamp-3'}`}>
                        {expanded ? inquiry.message : messagePreview}
                    </p>
                    {inquiry.message.length > 160 && (
                        <button
                            type="button"
                            onClick={onToggleExpand}
                            className="mt-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-300 hover:underline"
                        >
                            {expanded ? 'Show less' : 'Show full message'}
                        </button>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-[11px] text-gray-500 dark:text-slate-400 font-medium">
                        <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            <a href={`mailto:${inquiry.contact_email}`} className="hover:text-indigo-600 dark:hover:text-indigo-300 break-all">
                                {inquiry.contact_email}
                            </a>
                        </span>
                        {inquiry.contact_phone && (
                            <span className="inline-flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                <a href={`tel:${inquiry.contact_phone}`} className="hover:text-indigo-600 dark:hover:text-indigo-300">
                                    {inquiry.contact_phone}
                                </a>
                            </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatTime(inquiry.created_at)}
                        </span>
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-2 md:shrink-0 flex-wrap md:justify-end">
                {inquiry.sender ? (
                    <Link
                        href={`/chat/${slugify(inquiry.listing_title || '')}--${meta.detail}_${inquiry.object_id}_user_${inquiry.sender}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                    >
                        <Mail className="w-4 h-4" /> Reply
                    </Link>
                ) : (
                    <a
                        href={replyHref}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                    >
                        <Mail className="w-4 h-4" /> Reply (Email)
                    </a>
                )}
                <Link
                    href={`/listing/${meta.detail}/${inquiry.object_id}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors"
                    title="View the listing"
                >
                    <ExternalLink className="w-3.5 h-3.5" /> Listing
                </Link>
                {!inquiry.is_read && (
                    <button
                        type="button"
                        onClick={onMarkRead}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors"
                    >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark read
                    </button>
                )}
            </div>
        </div>
    );
}

function formatTime(iso: string): string {
    if (!iso) return '';
    const t = new Date(iso).getTime();
    if (isNaN(t)) return '';
    const diff = Math.max(0, Date.now() - t);
    const min = Math.floor(diff / 60_000);
    if (min < 1) return 'now';
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day}d ago`;
    return new Date(iso).toLocaleDateString();
}
