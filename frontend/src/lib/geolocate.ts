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
 * Reverse-geocode coordinates into a readable "Suburb, City, State" string.
 */
async function reverseGeocode(latitude: number, longitude: number): Promise<string> {
    let name = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
    try {
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(), 4500);
        const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=12&addressdetails=1`,
            { signal: ac.signal },
        );
        clearTimeout(timer);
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
    return name;
}

/**
 * Request the browser's current position and reverse-geocode it to a readable
 * "Suburb, City, State" name via Nominatim. Caches the result to localStorage.
 *
 * Uses the same simple Promise + .then/.catch pattern as LocationBanner to
 * avoid interference from browser extensions (e.g. location-spoofing) that
 * parse and eval closure variable names from callback source code.
 */
export function detectCurrentLocation(): Promise<DetectedLocation> {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
        return Promise.reject(new Error('Geolocation is not supported by your browser.'));
    }

    // Simple wrapper — matches the pattern in LocationBanner which works
    // even when location-spoofing extensions are active.
    const getPosition = (): Promise<GeolocationPosition> => {
        return new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 300000,
            });
        });
    };

    return getPosition()
        .then(async (position) => {
            const { latitude, longitude } = position.coords;
            const name = await reverseGeocode(latitude, longitude);
            try {
                localStorage.setItem(CACHE_NAME, name);
                localStorage.setItem(CACHE_LAT, String(latitude));
                localStorage.setItem(CACHE_LON, String(longitude));
            } catch { /* ignore quota */ }
            return { name, lat: latitude, lon: longitude } as DetectedLocation;
        });
}
