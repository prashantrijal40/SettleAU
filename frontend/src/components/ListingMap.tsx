"use client";
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';

const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });
const ListingCard = dynamic(() => import('./ListingCard'), { ssr: false });

// Custom icon hack for leaflet in nextjs
import L from 'leaflet';
const icon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

export default function ListingMap({ listings }: { listings: any[] }) {
    const [markers, setMarkers] = useState<any[]>([]);

    useEffect(() => {
        let active = true;

        const fetchCoordinates = async () => {
            // Clear existing markers if listings change
            setMarkers([]);
            
            for (const listing of listings) {
                if (!active) break;

                if (listing.location) {
                    try {
                        const searchQuery = listing.location.toLowerCase().includes('australia')
                            ? listing.location
                            : `${listing.location}, Australia`;

                        const res = await fetch(
                            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1&countrycodes=au&email=info@settleau.com`,
                            { headers: { 'Accept': 'application/json' } }
                        );
                        
                        if (res.ok) {
                            const data = await res.json();
                            if (data && data.length > 0) {
                                const newMarker = {
                                    ...listing,
                                    lat: parseFloat(data[0].lat),
                                    lon: parseFloat(data[0].lon)
                                };
                                // Update markers incrementally for better UX
                                if (active) {
                                    setMarkers(prev => {
                                        // prevent duplicates based on ID
                                        if (prev.some(m => m.id === newMarker.id)) return prev;
                                        return [...prev, newMarker];
                                    });
                                }
                            }
                        }
                        
                        // Nominatim usage policy: maximum 1 request per second
                        if (active) {
                            await new Promise(resolve => setTimeout(resolve, 1000));
                        }
                    } catch (e) {
                        console.warn("Geocoding failed for listing:", listing.id, e);
                    }
                }
            }
        };
        fetchCoordinates();

        return () => {
            active = false;
        };
    }, [listings]);

    if (markers.length === 0) {
        // Try to get detected location from localStorage for a better default center
        let defaultLat = -12.4634; // Darwin
        let defaultLon = 130.8456;
        
        if (typeof window !== 'undefined') {
            const savedLoc = localStorage.getItem('user_geolocation');
            if (savedLoc && savedLoc.includes(',')) {
                // If it's lat,lon format (as saved in some cases in LocationBanner)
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
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <div className="absolute inset-0 z-[10] flex items-center justify-center pointer-events-none">
                        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-6 py-3 rounded-full shadow-xl border border-gray-100 dark:border-slate-800 animate-pulse">
                            <span className="text-gray-600 dark:text-slate-300 font-medium">No listings found in this area</span>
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
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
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
