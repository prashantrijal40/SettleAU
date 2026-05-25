import useSWR from 'swr';

const EMPTY_ARRAY: any[] = [];

/**
 * Hook for home/marketplace listings.
 * The SWR key includes filter params so different filter combinations are cached independently.
 * Call `mutateListings()` to force a refresh.
 */
export function useListings(
    location: string, 
    activeFilter: string, 
    currentType: string, 
    locationReady: boolean,
    lat?: number | null,
    lon?: number | null
) {
    // Build a stable cache key that includes all filter dimensions
    const API = process.env.NEXT_PUBLIC_API_URL;
    let url = `${API}/api/listings/?limit=50`;

    if (currentType) {
        url += `&type=${currentType}`;
    }

    if (lat !== undefined && lat !== null && lon !== undefined && lon !== null) {
        url += `&lat=${lat}&lon=${lon}`;
    }

    const searchLocation = location.includes(',')
        ? location.split(',')[0].trim()
        : location;

    if (searchLocation) url += `&location=${encodeURIComponent(searchLocation)}`;
    if (activeFilter && activeFilter !== 'ALL') {
        if (currentType === 'job') url += `&job_type=${activeFilter}`;
        if (currentType === 'room') url += `&room_type=${activeFilter}`;
    }

    const { data, error, isLoading, mutate } = useSWR(
        locationReady ? url : null,
        {
            revalidateOnFocus: false,
            dedupingInterval: 5000,
        }
    );

    return {
        listings: data ?? EMPTY_ARRAY,
        listingsError: error,
        listingsLoading: isLoading,
        mutateListings: mutate,
    };
}
