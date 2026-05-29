"use client";
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { InquiriesPanel } from '../_components/InquiriesPanel';
import { useDashboardCounts } from '../_components/DashboardCountsContext';
import type { MarketplaceInquiry } from '../../../types';

const API = process.env.NEXT_PUBLIC_API_URL;

export default function InquiriesPage() {
    const { refresh } = useDashboardCounts();
    const [inquiries, setInquiries] = useState<MarketplaceInquiry[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchInquiries = useCallback(async () => {
        const token = localStorage.getItem('access_token');
        if (!token) return;
        try {
            const res = await axios.get<{ total: number; results: MarketplaceInquiry[] }>(
                `${API}/api/marketplace/inquiries/mine/`,
                { headers: { Authorization: `Bearer ${token}` } },
            );
            setInquiries(res.data.results || []);
        } catch (err) {
            console.error('Failed to load inquiries:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchInquiries();
    }, [fetchInquiries]);

    // Keep the left-rail unread badge in sync as inquiries get marked read here.
    useEffect(() => { refresh(); }, [inquiries, refresh]);

    return (
        <div>
            <div className="mb-4 md:mb-5">
                <h1 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight">Inquiries</h1>
                <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium mt-0.5">
                    Messages from buyers, renters and attendees about your marketplace listings.
                </p>
            </div>
            <InquiriesPanel
                inquiries={inquiries}
                setInquiries={setInquiries}
                loading={loading}
            />
        </div>
    );
}
