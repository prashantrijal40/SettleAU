"use client";
import { SWRConfig } from 'swr';
import axios from 'axios';

const API = process.env.NEXT_PUBLIC_API_URL;

// Global Axios Interceptor to handle 401 Unauthorized errors gracefully
if (typeof window !== 'undefined') {
    axios.interceptors.response.use(
        (response) => response,
        (error) => {
            if (error.response?.status === 401) {
                const token = localStorage.getItem('access_token');
                if (token) {
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('refresh_token');
                    window.location.reload();
                }
            }
            return Promise.reject(error);
        }
    );
}

/**
 * Global SWR fetcher that automatically attaches auth headers.
 * The `key` passed to useSWR should be the full URL or a path starting with `/api/...`.
 * If the key starts with `/`, it's prefixed with the API base URL.
 */
const fetcher = async (key: string) => {
    const url = key.startsWith('http') ? key : `${API}${key}`;
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await axios.get(url, { headers });
    return res.data;
};

export default function SWRProvider({ children }: { children: React.ReactNode }) {
    return (
        <SWRConfig
            value={{
                fetcher,
                revalidateOnFocus: true,
                revalidateOnReconnect: true,
                dedupingInterval: 5000,
                errorRetryCount: 2,
                keepPreviousData: true,
            }}
        >
            {children}
        </SWRConfig>
    );
}
