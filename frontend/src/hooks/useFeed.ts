import useSWR from 'swr';

const EMPTY_ARRAY: any[] = [];

/**
 * Hook for community feed posts.
 * Caches the post list so navigating away and back shows posts instantly.
 * Call `mutateFeed()` after creating/deleting posts to refresh.
 */
export function useFeed() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    const { data, error, isLoading, mutate } = useSWR(
        '/api/feed/',
        {
            revalidateOnFocus: false,
            dedupingInterval: 3000,
        }
    );
    return {
        posts: data?.results ?? (Array.isArray(data) ? data : EMPTY_ARRAY),
        total: data?.total ?? (Array.isArray(data) ? data.length : 0),
        feedError: error,
        feedLoading: isLoading,
        mutateFeed: mutate,
    };
}
