"use client";
import { createContext, useContext } from 'react';
import type { KeyedMutator } from 'swr';
import { useDashboardSummary } from '../_hooks/useDashboardSummary';
import type { DashboardSummary } from '../../../types';

interface DashboardCountsValue {
    summary?: DashboardSummary;
    isLoading: boolean;
    /** Re-fetch the summary so nav badges + overview stay live after a mutating action. */
    refresh: KeyedMutator<DashboardSummary>;
}

const DashboardCountsContext = createContext<DashboardCountsValue | null>(null);

export function DashboardCountsProvider({ children }: { children: React.ReactNode }) {
    const { summary, isLoading, mutate } = useDashboardSummary();
    return (
        <DashboardCountsContext.Provider value={{ summary, isLoading, refresh: mutate }}>
            {children}
        </DashboardCountsContext.Provider>
    );
}

export function useDashboardCounts(): DashboardCountsValue {
    const ctx = useContext(DashboardCountsContext);
    if (!ctx) {
        // Safe fallback if used outside the provider (e.g. isolated render/tests).
        return { summary: undefined, isLoading: false, refresh: (async () => undefined) as KeyedMutator<DashboardSummary> };
    }
    return ctx;
}
