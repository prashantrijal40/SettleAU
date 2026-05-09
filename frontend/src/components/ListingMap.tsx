"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';

const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });
const ListingCard = dynamic(() => import('./ListingCard'), { ssr: false });

import L from 'leaflet';
const icon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

const GEO_CACHE_KEY = 'settleau_geocode_cache_v1';
const GEO_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

type GeoCache = Record<string, { lat: number; lon: number; t: number } | { miss: true; t: number }>;

const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

const loadCache = (): GeoCache => {
    if (typeof window === 'undefined') return {};
    try {
        const raw = localStorage.getItem(GEO_CACHE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as GeoCache;
        const now = Date.now();
        // prune expired entries
        for (const k of Object.keys(parsed)) {
            if (now - parsed[k].t > GEO_CACHE_TTL_MS) delete parsed[k];
        }
        return parsed;
    } catch {
        return {};
    }
};

const saveCache = (cache: GeoCache) => {
    if (typeof window === 'undefined') return;
    try { localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cache)); } catch {}
};

export default function ListingMap({ listings }: { listings: any[] }) {
    const [markers, setMarkers] = useState<any[]>([]);
    const cacheRef = useRef<GeoCache>({});

    // Hydrate cache once and seed markers from anything we already know.
    useEffect(() => {
        cacheRef.current = loadCache();
    }, []);

    // Use server-provided lat/lon when available; only listings without server coords need client geocoding.
    const { preGeocoded, buckets } = useMemo(() => {
        const pre: any[] = [];
        const map = new Map<string, any[]>();
        for (const l of listings) {
            const lat = typeof l.latitude === 'number' ? l.latitude : parseFloat(l.latitude);
            const lon = typeof l.longitude === 'number' ? l.longitude : parseFloat(l.longitude);
            if (!isNaN(lat) && !isNaN(lon) && lat !== 0 && lon !== 0) {
                pre.push({ ...l, lat, lon });
                continue;
            }
            if (!l.location) continue;
            const key = normalize(l.location);
            const arr = map.get(key) || [];
            arr.push(l);
            map.set(key, arr);
        }
        return { preGeocoded: pre, buckets: map };
    }, [listings]);

    useEffect(() => {
        let active = true;

        const run = async () => {
            const cache = cacheRef.current;
            const seedMarkers: any[] = [...preGeocoded];
            const queue: { key: string; rawLocation: string; group: any[] }[] = [];

            for (const [key, group] of buckets.entries()) {
                const hit = cache[key];
                if (hit && 'lat' in hit) {
                    for (const l of group) seedMarkers.push({ ...l, lat: hit.lat, lon: hit.lon });
                } else if (hit && 'miss' in hit) {
                    // known miss within TTL — skip silently
                } else {
                    queue.push({ key, rawLocation: group[0].location, group });
                }
            }

            // Render anything cached or pre-geocoded immediately so the map populates instantly.
            if (active) setMarkers(seedMarkers);
            if (queue.length === 0) return;

            for (const { key, rawLocation, group } of queue) {
                if (!active) break;
                try {
                    const searchQuery = rawLocation.toLowerCase().includes('australia')
                        ? rawLocation
                        : `${rawLocation}, Australia`;
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1&countrycodes=au&email=info@settleau.com`,
                        { headers: { 'Accept': 'application/json' } }
                    );
                    if (res.ok) {
                        const data = await res.json();
                        if (data && data.length > 0) {
                            const lat = parseFloat(data[0].lat);
                            const lon = parseFloat(data[0].lon);
                            cache[key] = { lat, lon, t: Date.now() };
                            if (active) {
                                setMarkers(prev => {
                                    const existing = new Set(prev.map(m => m.id));
                                    const additions = group
                                        .filter(l => !existing.has(l.id))
                                        .map(l => ({ ...l, lat, lon }));
                                    return additions.length ? [...prev, ...additions] : prev;
                                });
                            }
                        } else {
                            cache[key] = { miss: true, t: Date.now() };
                        }
                    }
                } catch (e) {
                    console.warn('Geocoding failed:', rawLocation, e);
                }
                // Persist after each successful call so partial progress survives reloads.
                saveCache(cache);
                // Nominatim usage policy: ~1 req/sec for misses only.
                if (active) await new Promise(r => setTimeout(r, 1000));
            }
        };

        run();
        return () => { active = false; };
    }, [buckets, preGeocoded]);

    if (markers.length === 0) {
        let defaultLat = -12.4634;
        let defaultLon = 130.8456;

        if (typeof window !== 'undefined') {
            const savedLoc = localStorage.getItem('user_geolocation');
            if (savedLoc && savedLoc.includes(',')) {
                const parts = savedLoc.split(',');
                if (parts.length === 2 && !isNaN(parseFloat(parts[0])) && !isNaN(parseFloat(parts[1]))) {
                    defaultLat = parseFloat(parts[0]);
                    defaultLon = parseFloat(parts[1]);
                }
            }
        }

        return (
            <div className="h-[600px] w-full rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-slate-700 relative z-0">
                <MapContainer center={[defaultLat, defaultLon]} zoom={12} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <div className="absolute inset-0 z-[10] flex items-center justify-center pointer-events-none">
                        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-6 py-3 rounded-full shadow-xl border border-gray-100 dark:border-slate-800 animate-pulse">
                            <span className="text-gray-600 dark:text-slate-300 font-medium">Loading map listings...</span>
                        </div>
                    </div>
                </MapContainer>
            </div>
        );
    }

    const centerLat = markers[0].lat;
    const centerLon = markers[0].lon;

    return (
        <div className="h-[600px] w-full rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-slate-700 relative z-0">
            <MapContainer center={[centerLat, centerLon]} zoom={12} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {markers.map(marker => (
                    <Marker key={marker.id} position={[marker.lat, marker.lon]} icon={icon}>
                        <Popup className="custom-popup">
                            <div className="w-64">
                                <ListingCard listing={marker} />
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
        </div>
    );
}
