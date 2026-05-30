"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useProfile } from '../../hooks/useProfile';
import { DashboardCountsProvider } from './_components/DashboardCountsContext';
import { DashboardSidebar } from './_components/DashboardSidebar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const { isLoggedIn, profileLoading } = useProfile();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMounted(true);
    }, []);

    useEffect(() => {
        if (mounted && !profileLoading && !isLoggedIn) {
            router.replace('/login?redirect=/dashboard');
        }
    }, [mounted, profileLoading, isLoggedIn, router]);

    // Auth state is client-only (SWR), so the server and the first client paint must
    // render the SAME stable shell — otherwise the layout's className differs between
    // them and React throws a hydration mismatch. Apply auth-gated UI only after mount.
    if (!mounted || profileLoading || !isLoggedIn) {
        return <div className="min-h-screen bg-gray-50 dark:bg-slate-950" />;
    }

    return (
        <DashboardCountsProvider>
            <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-4 md:py-6 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[256px_1fr] gap-4 md:gap-6 items-start">
                    <DashboardSidebar />
                    <main className="min-w-0">{children}</main>
                </div>
            </div>
        </DashboardCountsProvider>
    );
}
