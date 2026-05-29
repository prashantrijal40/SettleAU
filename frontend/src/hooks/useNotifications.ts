import useSWR from 'swr';

const EMPTY_ARRAY: any[] = [];

/**
 * Hook for the notification bell in AuthNav.
 * Caches notifications so they don't re-fetch on every route change.
 * WebSocket pushes are handled separately — they should call mutateNotifications()
 * or update local state directly.
 */
export function useNotifications() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    const { data, error, isLoading, mutate } = useSWR(
        token ? '/api/notifications/' : null,
        {
            revalidateOnFocus: true,
            dedupingInterval: 10000,
            refreshInterval: 15000,
        }
    );
    return {
        notifications: data ?? EMPTY_ARRAY,
        notificationsError: error,
        notificationsLoading: isLoading,
        mutateNotifications: mutate,
    };
}
