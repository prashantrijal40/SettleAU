// Shared browser-geolocation + reverse-geocode helper.
// Mirrors the flow in LocationBanner and reuses the same localStorage cache keys
// so a location detected anywhere in the app is available everywhere.

export interface DetectedLocation {
    name: string;
    lat: number;
    lon: number;
}

const CACHE_NAME = 'user_geolocation';
const CACHE_LAT = 'user_geolocation_lat';
const CACHE_LON = 'user_geolocation_lon';

/** Previously-detected location (from this or any other page), if the user has granted access before. */
export function getCachedLocation(): DetectedLocation | null {
    if (typeof window === 'undefined') return null;
    const name = localStorage.getItem(CACHE_NAME);
    const lat = parseFloat(localStorage.getItem(CACHE_LAT) || '');
    const lon = parseFloat(localStorage.getItem(CACHE_LON) || '');
    if (!name) return null;
    return { name, lat: Number.isFinite(lat) ? lat : NaN, lon: Number.isFinite(lon) ? lon : NaN };
}

/**
 * Request the browser's current position and reverse-geocode it to a readable
 * "Suburb, City, State" name via Nominatim. Caches the result to localStorage.
 * Rejects with a code-bearing GeolocationPositionError on denial/timeout.
 */
export function detectCurrentLocation(): Promise<DetectedLocation> {
    return new Promise((resolve, reject) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            reject(new Error('Geolocation is not supported by your browser.'));
            return;
        }

        // Settle-once guard + manual timeout. Some location-spoofing browser extensions
        // hijack getCurrentPosition and may throw or never invoke our callbacks; this
        // ensures the caller's UI (the "Use my location" spinner) can never hang.
        let settled = false;
        const settle = (fn: () => void) => { if (settled) return; settled = true; clearTimeout(guard); fn(); };
        const guard = setTimeout(
            () => settle(() => reject(new Error('Location request timed out.'))),
            13000,
        );

        const onSuccess = async (position: GeolocationPosition) => {
            const { latitude, longitude } = position.coords;
            let name = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
            try {
                const ac = new AbortController();
                const fetchTimer = setTimeout(() => ac.abort(), 4500);
                const res = await fetch(
                    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=12&addressdetails=1`,
                    { signal: ac.signal },
                );
                clearTimeout(fetchTimer);
                const data = await res.json();
                const addr = data.address || {};
                const parts = [
                    addr.suburb || addr.neighbourhood || addr.town || '',
                    addr.city || addr.municipality || '',
                    addr.state || '',
                ].filter(Boolean);
                const resolved = parts.join(', ') || data.display_name?.split(',').slice(0, 3).join(',');
                if (resolved) name = resolved;
            } catch {
                /* reverse-geocode failed/timed out — keep the coordinate fallback */
            }
            try {
                localStorage.setItem(CACHE_NAME, name);
                localStorage.setItem(CACHE_LAT, String(latitude));
                localStorage.setItem(CACHE_LON, String(longitude));
            } catch { /* ignore quota */ }
            settle(() => resolve({ name, lat: latitude, lon: longitude }));
        };

        try {
            navigator.geolocation.getCurrentPosition(
                onSuccess,
                (error) => settle(() => reject(error)),
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
            );
        } catch (err) {
            // A hijacked geolocation API can throw synchronously — surface it cleanly.
            settle(() => reject(err instanceof Error ? err : new Error('Location request failed.')));
        }
    });
}
