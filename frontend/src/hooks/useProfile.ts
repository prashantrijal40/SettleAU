import useSWR from 'swr';

/**
 * Shared hook for the current user's profile.
 * Cached globally — navigating between pages won't re-fetch.
 * Call `mutate()` after profile updates to refresh the cache everywhere.
 */
export function useProfile() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    const { data, error, isLoading, mutate } = useSWR(
        token ? '/api/profile/' : null,
        { revalidateOnFocus: false }
    );
    return {
        profile: data ?? null,
        profileError: error,
        profileLoading: isLoading,
        mutateProfile: mutate,
        isLoggedIn: !!token,
    };
}
