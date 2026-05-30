"use client";
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { PostChooser } from './_components/PostChooser';
import { UnifiedPostForm } from './_components/UnifiedPostForm';
import { MARKETPLACE_CATEGORY_ORDER } from '../marketplace/_components/marketplace-registry';
import type { MarketplaceCategory } from '../../types';

// Back-compat: edit links and older cards use the SINGULAR listing type
// (?type=job|room|item|vehicle|service|event), while categories are plural.
// Map every singular alias so editing any listing type resolves correctly
// (previously only job/room were mapped → "Unknown listing type" for the rest).
const LEGACY_TO_CATEGORY: Record<string, MarketplaceCategory> = {
    job: 'jobs',
    room: 'rooms',
    item: 'items',
    vehicle: 'vehicles',
    service: 'services',
    event: 'events',
};

function isCategory(v: string | null): v is MarketplaceCategory {
    return !!v && MARKETPLACE_CATEGORY_ORDER.includes(v as MarketplaceCategory);
}

function PostPageInner() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const rawType = searchParams.get('type');
    const editId = searchParams.get('edit');
    const draftId = searchParams.get('draft');
    const isEdit = !!editId;

    // Resolve the category, supporting both new (jobs/rooms/items/...) and legacy (job/room) URL values.
    const category: MarketplaceCategory | null =
        rawType && isCategory(rawType)
            ? rawType
            : rawType && LEGACY_TO_CATEGORY[rawType]
                ? LEGACY_TO_CATEGORY[rawType]
                : null;

    const [checkingAuth, setCheckingAuth] = useState(true);
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const token = localStorage.getItem('access_token');
        if (!token) {
            const back = window.location.pathname + window.location.search;
            // replace (not push) so the back button returns to the page the user came
            // from (e.g. the feed) instead of bouncing back here and re-redirecting.
            router.replace(`/login?redirect=${encodeURIComponent(back)}`);
        } else {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setCheckingAuth(false);
        }
    }, [router]);

    if (checkingAuth) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-indigo-600 dark:text-indigo-300 font-bold bg-gray-50 dark:bg-slate-950">
                <Loader2 className="w-10 h-10 animate-spin mb-4" /> Verifying authentication…
            </div>
        );
    }

    if (!isEdit && !category) {
        return <PostChooser onPick={(cat) => router.push(`/post?type=${cat}`)} />;
    }

    if (!category) {
        // editing but no resolvable type — surface a friendly error
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400 font-bold">
                Unknown listing type. Please return to your profile and try again.
            </div>
        );
    }

    return (
        <UnifiedPostForm
            category={category}
            editId={editId}
            draftId={draftId}
            isEdit={isEdit}
        />
    );
}

export default function PostPage() {
    return (
        <Suspense fallback={(
            <div className="min-h-screen flex flex-col items-center justify-center text-indigo-600 dark:text-indigo-300 font-bold bg-gray-50 dark:bg-slate-950">
                <Loader2 className="w-10 h-10 animate-spin mb-4" /> Loading…
            </div>
        )}>
            <PostPageInner />
        </Suspense>
    );
}
