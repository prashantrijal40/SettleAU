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
            if (!locationString) return;
            setLoading(true);
            setError(false);
            
            try {
                // Nominatim is sensitive to headers. Using a standard browser-like User-Agent helps.
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 10000); // Increased to 10s

                const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationString)}&limit=1`, {
                    headers: {
                        'Accept': 'application/json',
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                    },
                    signal: controller.signal
                });
                
                clearTimeout(timeoutId);

                if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
                const data = await res.json();
                
                if (data && data.length > 0) {
                    setCoords([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
                } else {
                    console.warn(`No results found for: ${locationString}`);
                    setError(true);
                }
            } catch (err: any) {
                if (err.name === 'AbortError') {
                    console.error("Geocoding timed out after 10s");
                } else {
                    console.error("Geocoding fetch error:", err);
                }
                setError(true);
            } finally {
                setLoading(false);
            }
        };
        geocode();
    }, [locationString]);

    if (loading) return <div className="h-64 w-full bg-gray-100 flex items-center justify-center rounded-xl text-gray-500 animate-pulse font-medium">Locating on map...</div>;
    
    if (error || !coords) return (
        <div className="h-64 w-full bg-gray-50 flex flex-col items-center justify-center rounded-xl text-gray-400 border border-dashed border-gray-200">
            <MapPin className="w-8 h-8 mb-2 opacity-20" />
            <span className="text-xs font-bold uppercase tracking-widest">Map Unavailable</span>
            <span className="text-[10px] mt-1">{locationString}</span>
        </div>
    );

    return (
        <div className="h-64 w-full rounded-xl overflow-hidden shadow-inner border border-gray-200 relative z-0">
            <MapContainer center={coords} zoom={13} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution="&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors"
                />
                <Marker position={coords}>
                    <Popup>{locationString}</Popup>
                </Marker>
            </MapContainer>
        </div>
    );
}
