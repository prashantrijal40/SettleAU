"use client";
import { useState, useEffect } from 'react';
import { MapPin, X, Loader2 } from 'lucide-react';

interface LocationBannerProps {
    onLocationDetected: (locationName: string) => void;
}

export default function LocationBanner({ onLocationDetected }: LocationBannerProps) {
    const [showBanner, setShowBanner] = useState(false);
    const [loading, setLoading] = useState(false);
    const [detectedLocation, setDetectedLocation] = useState('');
    const [dismissed, setDismissed] = useState(false);

    useEffect(() => {
        // Check if user already dismissed or granted location
        const savedLocation = localStorage.getItem('user_geolocation');
        const bannerDismissed = localStorage.getItem('location_banner_dismissed');

        if (savedLocation) {
            // Page owner reads localStorage directly to seed currentLocation;
            // here we only mirror it for the chip UI (no parent callback to
            // avoid a duplicate fetch).
            setDetectedLocation(savedLocation);
            return;
        }

        if (bannerDismissed) {
            return;
        }

        // Show banner after a short delay for better UX
        const timer = setTimeout(() => setShowBanner(true), 1500);
        return () => clearTimeout(timer);
    }, []);

    const handleEnableLocation = () => {
        setLoading(true);
        
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser.');
            setLoading(false);
            return;
        }

        // Use a Promise to separate the native callback from our logic
        // This avoids ReferenceErrors when extensions interfere with the callback scope
        const getPosition = (): Promise<GeolocationPosition> => {
            return new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000
                });
            });
        };

        getPosition()
            .then(async (position) => {
                const { latitude, longitude } = position.coords;
                let locationName = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
                
                try {
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=12&addressdetails=1`
                    );
                    const data = await res.json();
                    
                    const addr = data.address;
                    const parts = [
                        addr.suburb || addr.neighbourhood || addr.town || '',
                        addr.city || addr.municipality || '',
                        addr.state || ''
                    ].filter(Boolean);
                    
                    const resolvedName = parts.join(', ') || data.display_name?.split(',').slice(0, 3).join(',');
                    if (resolvedName) {
                        locationName = resolvedName;
                    }
                } catch (geocodeErr) {
                    console.warn('Geocoding error:', geocodeErr);
                }
                
                setDetectedLocation(locationName);
                localStorage.setItem('user_geolocation', locationName);
                onLocationDetected(locationName);
                setShowBanner(false);
            })
            .catch((error) => {
                if (error.code === error.PERMISSION_DENIED) {
                    alert('Location permission was denied. You can still search by typing a location.');
                    handleDismiss();
                } else {
                    console.error('Geolocation error:', error);
                }
            })
            .finally(() => {
                setLoading(false);
            });
    };

    const handleDismiss = () => {
        setShowBanner(false);
        setDismissed(true);
        localStorage.setItem('location_banner_dismissed', 'true');
    };

    const handleClearLocation = () => {
        localStorage.removeItem('user_geolocation');
        setDetectedLocation('');
        onLocationDetected('');
    };

    // Show detected location chip
    if (detectedLocation && !showBanner) {
        return (
            <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-5 py-3 flex items-center justify-center gap-3 text-sm font-semibold shadow-md">
                <MapPin className="w-4 h-4 animate-bounce" />
                <span>Showing listings near <strong>{detectedLocation}</strong></span>
                <button
                    onClick={handleClearLocation}
                    className="ml-2 bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full text-xs font-bold transition-all"
                >
                    Clear
                </button>
            </div>
        );
    }

    if (!showBanner || dismissed) return null;

    return (
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 text-white px-6 py-4 shadow-lg relative overflow-hidden">
            {/* Subtle pattern */}
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_30%_50%,white_1px,transparent_1px)] bg-[length:20px_20px]" />
            
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
                <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-2.5 rounded-full backdrop-blur-sm">
                        <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="font-bold text-base">Find jobs & rooms near you</p>
                        <p className="text-white/80 text-sm">Enable location to see listings in your area</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleEnableLocation}
                        disabled={loading}
                        className="bg-white text-indigo-700 hover:bg-indigo-50 font-bold px-6 py-2.5 rounded-xl transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 flex items-center gap-2 disabled:opacity-70"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Detecting...
                            </>
                        ) : (
                            <>
                                <MapPin className="w-4 h-4" />
                                Enable Location
                            </>
                        )}
                    </button>
                    <button
                        onClick={handleDismiss}
                        className="text-white/60 hover:text-white p-2 rounded-full hover:bg-white/10 transition-all"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    );
}
