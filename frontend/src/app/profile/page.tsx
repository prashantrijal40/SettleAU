"use client";
import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

/**
 * Legacy redirect shim. The profile dashboard moved to /dashboard with dedicated
 * section pages; this maps the old `?tab=` deep links so bookmarks + in-app links
 * (listing back-nav, post-apply redirect, notifications) keep working.
 */
const TAB_TO_ROUTE: Record<string, string> = {
    listings: '/dashboard/listings',
    received: '/dashboard/applicants',
    applications: '/dashboard/applications',
    'room-applications': '/dashboard/applications',
    inquiries: '/dashboard/inquiries',
    saved: '/dashboard/saved',
    reports: '/dashboard/reports',
};

function ProfileRedirect() {
    const router = useRouter();
    const searchParams = useSearchParams();

    useEffect(() => {
        const tab = searchParams.get('tab') || '';
        router.replace(TAB_TO_ROUTE[tab] || '/dashboard');
    }, [router, searchParams]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin" />
        </div>
    );
}

export default function ProfilePage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-gray-50 dark:bg-slate-950" />}>
            <ProfileRedirect />
        </Suspense>
    );
}
