"use client";
import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';
import L from 'leaflet';

// Fix for default marker icon in react-leaflet
const DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

export default function MapComponent({ locationString }: { locationString: string }) {
    const [coords, setCoords] = useState<[number, number] | null>(null);
    const [error, setError] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const geocode = async () => {
            if (!locationString) {
                setLoading(false);
                setError(true);
                return;
            }
            setLoading(true);
            setError(false);
            
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 10000);

                // Append 'Australia' for better accuracy with short/ambiguous location names like 'darwin'
                const searchQuery = locationString.toLowerCase().includes('australia')
                    ? locationString
                    : `${locationString}, Australia`;

                const res = await fetch(
                    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1&countrycodes=au&email=info@settleau.com`,
                    {
                        headers: { 'Accept': 'application/json' },
                        signal: controller.signal
                    }
                );

                clearTimeout(timeoutId);

                if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
                const data = await res.json();

                if (data && data.length > 0) {
                    setCoords([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
                } else {
                    console.warn(`No geocoding results for: ${searchQuery}`);
                    setError(true);
                }
            } catch (err: any) {
                if (err.name === 'AbortError') {
                    console.warn("Geocoding timed out after 10s");
                } else {
                    console.warn("Geocoding fetch error (caught):", err);
                }
                setError(true);
            } finally {
                setLoading(false);
            }
        };
        geocode();
    }, [locationString]);

    if (loading) return <div className="h-64 w-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center rounded-xl text-gray-500 dark:text-slate-400 animate-pulse font-medium">Locating on map...</div>;
    
    if (error || !coords) return (
        <div className="h-64 w-full bg-gray-50 dark:bg-slate-950 flex flex-col items-center justify-center rounded-xl text-gray-400 dark:text-slate-500 border border-dashed border-gray-200 dark:border-slate-700">
            <MapPin className="w-8 h-8 mb-2 opacity-20" />
            <span className="text-xs font-bold uppercase tracking-widest">Map Unavailable</span>
            <span className="text-[10px] mt-1">{locationString}</span>
        </div>
    );

    return (
        <div className="h-64 w-full rounded-xl overflow-hidden shadow-inner border border-gray-200 dark:border-slate-700 relative z-0">
            <MapContainer center={coords} zoom={13} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                />
                <Marker position={coords}>
                    <Popup>{locationString}</Popup>
                </Marker>
            </MapContainer>
        </div>
    );
}
