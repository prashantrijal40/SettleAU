"use client";
import { useState, useEffect } from 'react';
import { MapPin, X, Loader2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';

interface LocationBannerProps {
    onLocationDetected: (locationName: string, lat?: number | null, lon?: number | null) => void;
}

export default function LocationBanner({ onLocationDetected }: LocationBannerProps) {
    const [showBanner, setShowBanner] = useState(false);
    const [loading, setLoading] = useState(false);
    const [detectedLocation, setDetectedLocation] = useState('');
    const [dismissed, setDismissed] = useState(false);
    const { showToast } = useToast();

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
            showToast('Geolocation is not supported by your browser.', 'error');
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
                localStorage.setItem('user_geolocation_lat', latitude.toString());
                localStorage.setItem('user_geolocation_lon', longitude.toString());
                onLocationDetected(locationName, latitude, longitude);
                setShowBanner(false);
            })
            .catch((error) => {
                if (error.code === error.PERMISSION_DENIED) {
                    showToast('Location permission was denied. You can still search by typing a location.', 'warning');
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
        localStorage.removeItem('user_geolocation_lat');
        localStorage.removeItem('user_geolocation_lon');
        setDetectedLocation('');
        onLocationDetected('', null, null);
    };

    if (!showBanner || dismissed || detectedLocation) return null;

    return (
        <div className="fixed top-20 md:top-24 right-4 sm:right-8 w-[calc(100vw-2rem)] sm:w-96 bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-700 text-white p-5 rounded-2xl shadow-2xl z-[999] border border-white/10 animate-in fade-in slide-in-from-top-4 duration-300">
            {/* Subtle pattern */}
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_30%_50%,white_1px,transparent_1px)] bg-[length:20px_20px] rounded-2xl" />
            
            <div className="relative z-10 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="bg-white/20 p-2.5 rounded-full backdrop-blur-sm shrink-0">
                            <MapPin className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="font-bold text-sm">Find jobs & rooms near you</p>
                            <p className="text-white/80 text-xs mt-0.5">Enable location to see listings in your area</p>
                        </div>
                    </div>
                    <button
                        onClick={handleDismiss}
                        aria-label="Dismiss banner"
                        className="text-white/60 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-all shrink-0"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
                
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleEnableLocation}
                        disabled={loading}
                        className="flex-grow bg-white text-indigo-700 hover:bg-indigo-50 font-bold py-2.5 rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 text-xs uppercase tracking-wider"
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
                </div>
            </div>
        </div>
    );
}
