"use client";
import { SWRConfig, useSWRConfig } from 'swr';
import { useEffect } from 'react';
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const API = process.env.NEXT_PUBLIC_API_URL;
const AUTH_EXPIRED_EVENT = 'settleau:auth-expired';

declare global {
    interface Window { __settleauAuthInterceptor?: boolean }
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Single-flight refresh: concurrent 401s share one refresh call. This is required
// because the backend rotates + blacklists refresh tokens (ROTATE_REFRESH_TOKENS),
// so firing multiple refreshes in parallel would invalidate one another.
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
    const refresh = localStorage.getItem('refresh_token');
    if (!refresh) return null;
    try {
        // No custom headers here — keeps the request CORS-preflight-free.
        // A timeout is essential: without it a hung refresh would stall every
        // request awaiting it (and any page gated on that data) indefinitely.
        const res = await axios.post(`${API}/api/token/refresh/`, { refresh }, { timeout: 12000 });
        const newAccess: string | undefined = res.data?.access;
        const newRefresh: string | undefined = res.data?.refresh; // present due to token rotation
        if (newAccess) localStorage.setItem('access_token', newAccess);
        if (newRefresh) localStorage.setItem('refresh_token', newRefresh);
        return newAccess ?? null;
    } catch {
        return null;
    }
}

// Global Axios interceptor: on a 401, try to silently refresh the access token and
// replay the request. Only log out when the refresh itself fails (refresh token
// expired/invalid) — not merely because the short-lived access token expired.
if (typeof window !== 'undefined' && !window.__settleauAuthInterceptor) {
    window.__settleauAuthInterceptor = true;
    axios.interceptors.response.use(
        (response) => response,
        async (error: AxiosError) => {
            const original = error.config as RetriableConfig | undefined;
            const isRefreshCall = !!original?.url && original.url.includes('/api/token/refresh');

            if (
                error.response?.status === 401 &&
                original &&
                !original._retry &&
                !isRefreshCall &&
                localStorage.getItem('access_token')
            ) {
                original._retry = true;

                if (!refreshPromise) {
                    refreshPromise = refreshAccessToken().finally(() => { refreshPromise = null; });
                }
                const newAccess = await refreshPromise;

                if (newAccess) {
                    original.headers.Authorization = `Bearer ${newAccess}`;
                    return axios(original);
                }

                // Refresh failed — session is genuinely over. Clear tokens and notify the
                // app to re-render in its logged-out state. We intentionally avoid a hard
                // window.location.reload() here: on public pages (feed, marketplace) a
                // reload blanks the page and, mid-navigation, can leave it stuck loading.
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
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

/**
 * When the session expires (refresh failed), drop the cached profile so every
 * component reading it re-renders into the logged-out state — without a full reload.
 * Public data (feed, marketplace listings) is left untouched.
 */
function AuthExpiryReset() {
    const { mutate } = useSWRConfig();
    useEffect(() => {
        const onExpired = () => {
            mutate(
                (key) => typeof key === 'string' && key.includes('/api/profile'),
                undefined,
                { revalidate: false },
            );
        };
        window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
        return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
    }, [mutate]);
    return null;
}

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
            <AuthExpiryReset />
            {children}
        </SWRConfig>
    );
}
