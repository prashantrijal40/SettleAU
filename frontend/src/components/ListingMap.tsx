"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import 'leaflet/dist/leaflet.css';

const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });

import L from 'leaflet';

// A lightweight, compact card designed specifically for map popups to prevent vertical cutoff
function MapPopupCard({ listings }: { listings: any[] }) {
    const [index, setIndex] = useState(0);
    const listing = listings[index];
    const total = listings.length;

    const isJob = listing.type === 'job';
    const slugOrId = listing.slug || listing.id;
    const detailLink = `/listing/${isJob ? 'job' : 'room'}/${slugOrId}`;
    
    const placeholderImg = isJob ? '/placeholder-job-v2.png' : '/placeholder-room-v2.png';
    const getFullUrl = (url: string) => {
        if (!url) return '';
        if (url.startsWith('http')) return url;
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || '';
        return `${baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl}${url.startsWith('/') ? url : `/${url}`}`;
    };
    const imgSrc = listing.cover_image ? getFullUrl(listing.cover_image) : placeholderImg;

    const handleNext = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIndex((prev) => (prev + 1) % total);
    };

    const handlePrev = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIndex((prev) => (prev - 1 + total) % total);
    };

    return (
        <div className="w-64 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-xl border border-gray-100 dark:border-slate-800/80 flex flex-col pointer-events-auto">
            {/* Image Header with Price Badge & Pagination Overlay */}
            <div className="h-28 w-full relative bg-gray-100 dark:bg-slate-800 shrink-0">
                <img 
                    src={imgSrc} 
                    alt={listing.title} 
                    className="w-full h-full object-cover"
                />
                
                {/* Price Badge */}
                <div className="absolute top-2.5 right-2.5 z-10 px-2.5 py-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm text-[10px] font-extrabold rounded-md shadow-sm border border-gray-200/40 dark:border-slate-800/40">
                    <span className={isJob ? "text-blue-600 dark:text-blue-400" : "text-emerald-600 dark:text-emerald-400"}>
                        {isJob ? listing.salary_range : `$${listing.price_per_week}/wk`}
                    </span>
                </div>

                {/* Carousel Navigation Overlay */}
                {total > 1 && (
                    <div className="absolute inset-x-0 bottom-2.5 px-2.5 flex justify-between items-center z-10">
                        {/* Prev Button */}
                        <button 
                            type="button"
                            onClick={handlePrev}
                            className="w-6 h-6 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm flex items-center justify-center text-gray-700 dark:text-slate-200 shadow hover:bg-white transition-all cursor-pointer border border-gray-100 dark:border-slate-800"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                        </button>
                        
                        {/* Count Indicator */}
                        <span className="px-2.5 py-0.5 rounded-full bg-black/75 text-white text-[9px] font-black tracking-wider shadow-sm select-none">
                            {index + 1} / {total}
                        </span>

                        {/* Next Button */}
                        <button 
                            type="button"
                            onClick={handleNext}
                            className="w-6 h-6 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm flex items-center justify-center text-gray-700 dark:text-slate-200 shadow hover:bg-white transition-all cursor-pointer border border-gray-100 dark:border-slate-800"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                        </button>
                    </div>
                )}
            </div>
            {/* Info Body */}
            <div className="p-3.5 flex flex-col gap-1.5">
                <h3 className="text-xs font-bold text-gray-900 dark:text-slate-100 line-clamp-1 leading-snug">
                    {listing.title}
                </h3>
                <div className="flex items-center gap-1 text-[10px] text-gray-500 dark:text-slate-400 font-medium">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-3 text-indigo-500 shrink-0"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                    <span className="truncate">{listing.location}</span>
                </div>
                {/* View Details Link */}
                <Link 
                    href={detailLink} 
                    className={`mt-2.5 w-full py-2.5 rounded-xl text-center text-xs font-bold !text-white transition-all shadow-sm ${
                        isJob 
                            ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/10' 
                            : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/10'
                    }`}
                >
                    View Details
                </Link>
            </div>
        </div>
    );
}

// Parses coordinates and returns a user-friendly condensed tag
const getGroupTag = (listings: any[]) => {
    if (listings.length === 1) {
        const l = listings[0];
        const isJob = l.type === 'job';
        if (isJob) {
            const salary = l.salary_range || '';
            const isYearly = salary.toLowerCase().includes('year') || salary.toLowerCase().includes('yr');
            const match = salary.match(/\$\d+k?/);
            return match ? `${match[0]}${isYearly ? '/y' : '/h'}` : 'Job';
        } else {
            return l.price_per_week ? `$${l.price_per_week}/w` : 'Room';
        }
    }
    
    // Multiple listings: find the minimum price and append '+'
    const isJob = listings[0].type === 'job';
    let minPrice = Infinity;
    let hasK = false;
    let isYearly = false;
    
    for (const l of listings) {
        if (isJob) {
            const salary = l.salary_range || '';
            if (salary.toLowerCase().includes('year') || salary.toLowerCase().includes('yr')) {
                isYearly = true;
            }
            if (salary.toLowerCase().includes('k')) {
                hasK = true;
            }
            const match = salary.match(/\d+/);
            if (match) {
                const val = parseInt(match[0]);
                if (val < minPrice) minPrice = val;
            }
        } else {
            const val = parseInt(l.price_per_week);
            if (!isNaN(val)) {
                if (val < minPrice) minPrice = val;
            }
        }
    }
    
    if (minPrice === Infinity) {
        return isJob ? 'Jobs' : 'Rooms';
    }
    
    if (isJob) {
        return `$${minPrice}${hasK ? 'k' : ''}+${isYearly ? '/y' : '/h'}`;
    }
    return `$${minPrice}+/w`;
};

const createCustomIcon = (listings: any[]) => {
    const first = listings[0];
    const isJob = first.type === 'job';
    const isMultiple = listings.length > 1;
    
    // Parse tag
    const shortTag = getGroupTag(listings);

    // Set colors: Job = Blue/Indigo, Room = Emerald/Teal
    const bgGradient = isJob
        ? 'from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-500 shadow-indigo-500/35'
        : 'from-emerald-600 to-teal-600 dark:from-emerald-500 dark:to-teal-500 shadow-teal-500/35';
    
    const pointerBg = isJob
        ? 'bg-indigo-600 dark:bg-indigo-500'
        : 'bg-teal-600 dark:bg-teal-500';

    // SVG icon templates
    const iconSvg = isJob
        ? `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/></svg>`
        : `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`;

    return L.divIcon({
        className: '!border-0 !bg-transparent',
        html: `
            <div class="relative flex flex-col items-center group">
                <div class="flex items-center gap-1.5 px-3 py-2 rounded-full bg-gradient-to-r ${bgGradient} text-white font-black text-xs shadow-md border border-white/20 whitespace-nowrap transition-transform duration-150 transform hover:scale-105 active:scale-95">
                    ${iconSvg}
                    <span>${shortTag}</span>
                    ${isMultiple ? `<span class="ml-1 bg-white/25 text-[9px] px-1.5 py-0.5 rounded-full font-black select-none">${listings.length}</span>` : ''}
                </div>
                <!-- Pointer -->
                <div class="w-2 h-2 -mt-1 rotate-45 ${pointerBg} border-r border-b border-white/10 shadow-sm"></div>
            </div>
        `,
        iconSize: [110, 38],
        iconAnchor: [55, 38],
        popupAnchor: [0, -38]
    });
};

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

    // Group overlapping markers dynamically in render phase (within ~1.1 meters)
    const groupedMarkers = useMemo(() => {
        const groups: Record<string, { lat: number; lon: number; listings: any[] }> = {};
        for (const m of markers) {
            const key = `${m.lat.toFixed(5)},${m.lon.toFixed(5)}`;
            if (!groups[key]) {
                groups[key] = { lat: m.lat, lon: m.lon, listings: [] };
            }
            groups[key].listings.push(m);
        }
        return Object.values(groups);
    }, [markers]);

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
                <MapContainer center={[defaultLat, defaultLon]} zoom={12} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
                    <TileLayer 
                        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    />
                    <div className="absolute inset-0 z-[10] flex items-center justify-center pointer-events-none">
                        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-6 py-3 rounded-full shadow-xl border border-gray-100 dark:border-slate-800 animate-pulse">
                            <span className="text-gray-600 dark:text-slate-300 font-medium">Loading map listings...</span>
                        </div>
                    </div>
                </MapContainer>
            </div>
        );
    }

    const centerLat = groupedMarkers[0].lat;
    const centerLon = groupedMarkers[0].lon;

    return (
        <div className="h-[600px] w-full rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-slate-700 relative z-0">
            <MapContainer center={[centerLat, centerLon]} zoom={12} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
                <TileLayer 
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                />
                {groupedMarkers.map((group, idx) => (
                    <Marker key={idx} position={[group.lat, group.lon]} icon={createCustomIcon(group.listings)}>
                        <Popup className="custom-popup" autoPanPadding={[50, 50]}>
                            <MapPopupCard listings={group.listings} />
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
        </div>
    );
}
