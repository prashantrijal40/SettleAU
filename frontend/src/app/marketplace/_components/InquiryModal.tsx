"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import { X, Send } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { MARKETPLACE_REGISTRY } from './marketplace-registry';
import type { AnyMarketplaceListing, UserProfile, MarketplaceCategory } from '../../../types';

const API = process.env.NEXT_PUBLIC_API_URL;

/** Map a plural category slug ("items") to the singular URL slug ("item") used by the inquire endpoint. */
const CATEGORY_TO_INQUIRE_SLUG: Record<MarketplaceCategory, string> = {
    jobs: 'job',
    rooms: 'room',
    items: 'item',
    vehicles: 'vehicle',
    services: 'service',
    events: 'event',
};

interface Props {
    listing: AnyMarketplaceListing;
    me: UserProfile | null;
    onClose: () => void;
    onSent: () => void;
    showToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export function InquiryModal({ listing, me, onClose, onSent, showToast }: Props) {
    const cat = listing.category || 'items';
    const reg = MARKETPLACE_REGISTRY[cat];
    const [senderName, setSenderName] = useState(me?.display_name || `${me?.first_name || ''} ${me?.last_name || ''}`.trim());
    const [email, setEmail] = useState(me?.email || '');
    const [phone, setPhone] = useState(me?.phone_number || '');
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!message.trim()) return;
        if (!email.trim()) {
            showToast('Please add an email so the owner can reply.', 'warning');
            return;
        }
        setSubmitting(true);
        try {
            const slug = CATEGORY_TO_INQUIRE_SLUG[cat];
            const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
            await axios.post(
                `${API}/api/marketplace/${slug}/${listing.id}/inquire/`,
                {
                    sender_name: senderName,
                    contact_email: email,
                    contact_phone: phone,
                    message: message.trim(),
                },
                { headers: token ? { Authorization: `Bearer ${token}` } : {} },
            );
            showToast('Inquiry sent! The owner will reach out.', 'success');
            onSent();
            onClose();
        } catch (err) {
            const apiMsg = axios.isAxiosError(err) && (err.response?.data?.error || err.response?.data?.message);
            showToast(typeof apiMsg === 'string' ? apiMsg : 'Failed to send inquiry.', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inquiry-title"
            onClick={onClose}
            className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg bg-white dark:bg-slate-900 border border-white/30 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden"
            >
                <div className={`px-6 py-4 bg-gradient-to-r ${reg.accent.gradient} text-white flex items-start justify-between gap-3`}>
                    <div className="min-w-0">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
                            Contact {reg.label.toLowerCase()} owner
                        </p>
                        <h2 id="inquiry-title" className="font-black text-base md:text-lg leading-tight truncate">
                            {listing.title}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={submit} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <label className="block">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                                Your name
                            </span>
                            <input
                                type="text"
                                value={senderName}
                                onChange={(e) => setSenderName(e.target.value)}
                                maxLength={120}
                                placeholder="Sam Newcomer"
                                className="mt-1 w-full px-3 py-2 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                            />
                        </label>
                        <label className="block">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                                Email <span className="text-rose-500">*</span>
                            </span>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                placeholder="you@example.com"
                                className="mt-1 w-full px-3 py-2 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                            />
                        </label>
                    </div>

                    <label className="block">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                            Phone (optional)
                        </span>
                        <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            maxLength={32}
                            placeholder="04xx xxx xxx"
                            className="mt-1 w-full px-3 py-2 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                        />
                    </label>

                    <label className="block">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                            Message <span className="text-rose-500">*</span>
                        </span>
                        <textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            required
                            rows={4}
                            maxLength={2000}
                            placeholder={`Hi! I'm interested in this ${reg.label.toLowerCase()}. Is it still available?`}
                            className="mt-1 w-full px-3 py-2 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 resize-y transition-all"
                        />
                        <span className="text-[11px] text-gray-400 dark:text-slate-500 tabular-nums">
                            {message.length} / 2000
                        </span>
                    </label>

                    <div className="flex items-center justify-end gap-3 pt-2">
                        <Button variant="ghost" onClick={onClose} type="button">Cancel</Button>
                        <Button
                            type="submit"
                            variant="primary"
                            loading={submitting}
                            disabled={!message.trim() || !email.trim()}
                            leftIcon={!submitting ? <Send className="w-4 h-4" /> : undefined}
                        >
                            Send inquiry
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
