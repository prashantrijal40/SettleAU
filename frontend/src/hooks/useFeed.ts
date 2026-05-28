import useSWR from 'swr';
import type { FeedPost, FeedSort, FeedView, FeedCategory } from '../types';

const EMPTY_ARRAY: FeedPost[] = [];

interface FeedListResponse {
    total: number;
    limit: number;
    offset: number;
    results: FeedPost[];
}

interface UseFeedOpts {
    sort?: FeedSort;
    view?: FeedView;
    category?: FeedCategory | null;
    tag?: string | null;
}

function buildQuery(opts?: UseFeedOpts) {
    const params = new URLSearchParams();
    if (opts?.sort && opts.sort !== 'latest') params.set('sort', opts.sort);
    if (opts?.view) params.set('view', opts.view);
    if (opts?.category) params.set('category', opts.category);
    if (opts?.tag) params.set('tag', opts.tag);
    const qs = params.toString();
    return qs ? `?${qs}` : '';
}

/**
 * Hook for community feed posts.
 * Caches the post list so navigating away and back shows posts instantly.
 * Call `mutateFeed()` after creating/deleting posts to refresh.
 */
export function useFeed(opts?: UseFeedOpts) {
    const key = `/api/feed/${buildQuery(opts)}`;
    const { data, error, isLoading, mutate } = useSWR<FeedListResponse | FeedPost[]>(
        key,
        {
            revalidateOnFocus: false,
            dedupingInterval: 3000,
        },
    );
    const posts: FeedPost[] = Array.isArray(data)
        ? data
        : (data?.results ?? EMPTY_ARRAY);
    const total: number = Array.isArray(data)
        ? data.length
        : (data?.total ?? 0);
    return {
        posts,
        total,
        feedError: error,
        feedLoading: isLoading,
        mutateFeed: mutate,
    };
}
