"use client";
import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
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

    useEffect(() => {
        // Simple geocoding using Nominatim
        if (!locationString) return;
        fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationString)}`)
            .then(res => res.json())
            .then(data => {
                if (data && data.length > 0) {
                    setCoords([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
                }
            })
            .catch(console.error);
    }, [locationString]);

    if (!coords) return <div className="h-64 w-full bg-gray-100 flex items-center justify-center rounded-xl text-gray-500">Loading map...</div>;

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
