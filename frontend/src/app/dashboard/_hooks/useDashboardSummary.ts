"use client";
import useSWR from 'swr';
import type { DashboardSummary } from '../../../types';

/**
 * Single source of truth for the dashboard overview + the left-rail count badges.
 * Uses the global SWR fetcher (auth headers attached automatically).
 */
export function useDashboardSummary() {
    const { data, error, isLoading, mutate } = useSWR<DashboardSummary>(
        '/api/dashboard/summary/',
        { revalidateOnFocus: true, dedupingInterval: 10_000 },
    );
    return { summary: data, error, isLoading, mutate };
}
