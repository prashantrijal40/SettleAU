"use client";
import { useState, useEffect } from 'react';
import { MapPin, X, Loader2, ShieldCheck } from 'lucide-react';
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
        const savedLocation = localStorage.getItem('user_geolocation');
        const bannerDismissed = localStorage.getItem('location_banner_dismissed');

        if (savedLocation) {
            setDetectedLocation(savedLocation);
            return;
        }

        if (bannerDismissed) {
            return;
        }

        // Show banner after 1.5 seconds for a premium, non-intrusive flow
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
                showToast(`Location detected: ${locationName}`, 'success');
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

    if (!showBanner || dismissed || detectedLocation) return null;

    return (
        <>
            <style>{`
                @keyframes slideDown {
                    0% {
                        transform: translateY(-2rem) scale(0.95);
                        opacity: 0;
                    }
                    100% {
                        transform: translateY(0) scale(1);
                        opacity: 1;
                    }
                }
                .banner-animate-in {
                    animation: slideDown 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                }
            `}</style>
            <div className="fixed top-24 right-4 sm:right-8 w-[calc(100vw-2rem)] sm:w-[380px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/60 dark:border-slate-800/80 rounded-3xl p-5 md:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] z-[9999] banner-animate-in flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex gap-4">
                        <div className="relative shrink-0">
                            <div className="absolute inset-0 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 animate-ping opacity-60" />
                            <div className="relative w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-inner border border-indigo-100/50 dark:border-indigo-900/20">
                                <MapPin className="w-5 h-5" />
                            </div>
                        </div>
                        <div>
                            <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 tracking-tight leading-snug">
                                Find Jobs & Rooms Near You
                            </h3>
                            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
                                Enable location access to show listings and calculate distances in your immediate area.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleDismiss}
                        aria-label="Dismiss banner"
                        className="text-slate-400 hover:text-slate-650 dark:hover:text-slate-200 p-1.5 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
                
                <div className="flex flex-col gap-3">
                    <button
                        onClick={handleEnableLocation}
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-black py-3 rounded-2xl transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70 text-xs uppercase tracking-wider cursor-pointer border-none"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin text-white" />
                                Detecting Your Location...
                            </>
                        ) : (
                            <>
                                <MapPin className="w-4 h-4 text-white" />
                                Enable Location Access
                            </>
                        )}
                    </button>
                    
                    <div className="flex items-center gap-1.5 border-t border-slate-100 dark:border-slate-800/60 pt-2.5 mt-0.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="text-[10px] text-slate-455 dark:text-slate-500 font-semibold leading-none">
                            Your precise coordinates are never stored on our servers.
                        </span>
                    </div>
                </div>
            </div>
        </>
    );
}
