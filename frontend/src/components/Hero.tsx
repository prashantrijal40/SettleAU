"use client";
import { useState, useEffect, useRef } from 'react';
import { MapPin, X } from 'lucide-react';


const POPULAR_CITIES = [
    { display_name: "Sydney, NSW, Australia", name: "Sydney", lat: -33.8688, lon: 151.2093 },
    { display_name: "Melbourne, VIC, Australia", name: "Melbourne", lat: -37.8136, lon: 144.9631 },
    { display_name: "Brisbane, QLD, Australia", name: "Brisbane", lat: -27.4705, lon: 153.0260 },
    { display_name: "Perth, WA, Australia", name: "Perth", lat: -31.9505, lon: 115.8605 },
    { display_name: "Adelaide, SA, Australia", name: "Adelaide", lat: -34.9285, lon: 138.6007 },
    { display_name: "Darwin, NT, Australia", name: "Darwin", lat: -12.4637, lon: 130.8444 }
];

export default function Hero({ 
    onSearch, 
    initialLocation = '',
    initialLat = null,
    initialLon = null
}: { 
    onSearch: (query: string, type: string, location: string, lat?: number | null, lon?: number | null) => void, 
    initialLocation?: string,
    initialLat?: number | null,
    initialLon?: number | null
}) {
    const [view, setView] = useState('job');
    const [query, setQuery] = useState('');
    const [location, setLocation] = useState(initialLocation);
    const [lat, setLat] = useState<number | null>(initialLat);
    const [lon, setLon] = useState<number | null>(initialLon);
    
    useEffect(() => {
        setLocation(initialLocation);
        setLat(initialLat);
        setLon(initialLon);
    }, [initialLocation, initialLat, initialLon]);

    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

    const handleSearch = () => {
        onSearch(query, view, location, lat, lon);
    };

    const handleToggle = (newView: string) => {
        setView(newView);
        onSearch(query, newView, location, lat, lon);
    };

    const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setLocation(val);
        setLat(null);
        setLon(null);
        
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        
        if (val.trim().length > 2) {
            debounceTimeout.current = setTimeout(() => {
                fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}&limit=5`)
                    .then(res => res.json())
                    .then(data => {
                        setSuggestions(data);
                        setShowSuggestions(true);
                    })
                    .catch(console.error);
            }, 500); // 500ms debounce
        } else {
            setSuggestions([]);
            // Keep popular presets visible if empty, otherwise close if typing short string
            if (val.trim() === '') {
                setShowSuggestions(true);
            }
        }
    };

    const selectSuggestion = (placeName: string, latitude?: number | null, longitude?: number | null) => {
        setLocation(placeName);
        setLat(latitude ?? null);
        setLon(longitude ?? null);
        setShowSuggestions(false);
        setSuggestions([]);
        // Trigger search immediately when a suggestion is selected
        onSearch(query, view, placeName, latitude ?? null, longitude ?? null);
    };

    return (
        <div className="relative text-white px-6 py-12 sm:p-20 rounded-3xl shadow-2xl mb-12 flex flex-col items-center z-30 isolate">
            {/* Animated Gradient Background */}
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-indigo-500 via-purple-600 to-blue-500 bg-[length:200%_200%] animate-[gradient_8s_ease_infinite] rounded-3xl" />
            <div className="absolute inset-0 -z-10 bg-black/10 mix-blend-multiply rounded-3xl" />
            
            <h1 className="text-3xl sm:text-6xl font-black mb-6 md:mb-8 text-center drop-shadow-md tracking-tight leading-tight">
                Find your next <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-cyan-300">{view === 'job' ? 'Job' : 'Room'}</span>
            </h1>
            
            <div className="flex bg-white/20 backdrop-blur-md p-1 rounded-full mb-8 md:mb-10 shadow-inner border border-white/30">
                <button 
                    className={`px-5 sm:px-8 py-2.5 sm:py-3 rounded-full font-bold transition-all duration-300 text-xs sm:text-base ${view === 'job' ? 'bg-white text-indigo-900 shadow-lg scale-105' : 'text-white hover:bg-white/10'}`}
                    onClick={() => handleToggle('job')}
                >
                    Jobs
                </button>
                <button 
                    className={`px-5 sm:px-8 py-2.5 sm:py-3 rounded-full font-bold transition-all duration-300 text-xs sm:text-base ${view === 'room' ? 'bg-white text-indigo-900 shadow-lg scale-105' : 'text-white hover:bg-white/10'}`}
                    onClick={() => handleToggle('room')}
                >
                    Rooms
                </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-4xl bg-white/20 backdrop-blur-xl p-3 rounded-2xl shadow-xl border border-white/40 relative z-20 transition-all">
                <div className="flex-1 relative">
                    <input
                        type="text"
                        aria-label="Search jobs or rooms"
                        placeholder="Search titles, skills..."
                        className="w-full px-4 md:px-5 py-3 md:py-4 text-gray-900 dark:text-slate-100 placeholder-gray-500 dark:placeholder-slate-400 bg-white/95 dark:bg-slate-900/95 focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-xl font-medium shadow-sm transition-colors text-sm md:text-base"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                    />
                </div>

                <div className="relative flex-1 sm:flex-none sm:w-[420px]">
                    <input
                        type="text"
                        aria-label="Search location"
                        placeholder="Location (e.g. Darwin)..."
                        className="w-full pl-4 pr-10 md:pl-5 md:pr-12 py-3 md:py-4 text-gray-900 dark:text-slate-100 placeholder-gray-500 dark:placeholder-slate-400 bg-white/95 dark:bg-slate-900/95 focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-xl font-medium shadow-sm transition-colors text-sm md:text-base"
                        value={location}
                        onChange={handleLocationChange}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 250)}
                        onFocus={() => setShowSuggestions(true)}
                    />
                    {location && (
                        <button
                            type="button"
                            onClick={() => {
                                setLocation('');
                                if (typeof window !== 'undefined') {
                                    localStorage.removeItem('user_geolocation');
                                }
                                onSearch(query, view, '');
                            }}
                            aria-label="Clear location"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 p-1.5 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-all"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}

                    {/* Professional Suggestions Dropdown */}
                    {showSuggestions && (
                        <div className="absolute top-full left-0 right-0 lg:-left-10 lg:-right-10 bg-white dark:bg-slate-900 shadow-2xl rounded-2xl mt-3 overflow-hidden z-[100] border border-gray-100 dark:border-slate-800 animate-in fade-in slide-in-from-top-2 duration-200">
                            {/* Header */}
                            <div className="px-5 py-3 bg-gray-50/50 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800">
                                <span className="text-[10px] md:text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                                    {!location.trim() ? "Popular Cities" : "Suggested Locations"}
                                </span>
                            </div>

                            <div className="max-h-64 md:max-h-80 overflow-y-auto divide-y divide-gray-50 dark:divide-slate-800">
                                {suggestions.length > 0 ? (
                                    suggestions.map((s, idx) => (
                                        <div
                                            key={idx}
                                            className="px-5 py-3 md:py-4 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-800 dark:text-slate-200 cursor-pointer transition-all duration-200 flex items-center gap-3 md:gap-4 group"
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                selectSuggestion(
                                                    s.display_name, 
                                                    s.lat ? parseFloat(s.lat) : null, 
                                                    s.lon ? parseFloat(s.lon) : null
                                                );
                                            }}
                                        >
                                            <div className="bg-gray-100 dark:bg-slate-800 p-2 md:p-2.5 rounded-xl text-gray-500 dark:text-slate-400 group-hover:bg-white dark:group-hover:bg-slate-700 group-hover:shadow-sm transition-all shrink-0">
                                                <MapPin className="w-4 h-4 md:w-5 md:h-5" />
                                            </div>
                                            <div className="flex-1 overflow-hidden">
                                                <p className="text-xs md:text-sm font-semibold text-gray-900 dark:text-slate-100 truncate">
                                                    {s.display_name.split(',')[0]}
                                                </p>
                                                <p className="text-[10px] md:text-xs text-gray-500 dark:text-slate-400 truncate mt-0.5">
                                                    {s.display_name.split(',').slice(1).join(',').trim()}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                ) : !location.trim() ? (
                                    POPULAR_CITIES.map((c, idx) => (
                                        <div
                                            key={idx}
                                            className="px-5 py-3 md:py-4 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-800 dark:text-slate-200 cursor-pointer transition-all duration-200 flex items-center gap-3 md:gap-4 group"
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                selectSuggestion(c.display_name, c.lat, c.lon);
                                            }}
                                        >
                                            <div className="bg-gray-100 dark:bg-slate-800 p-2 md:p-2.5 rounded-xl text-gray-500 dark:text-slate-400 group-hover:bg-white dark:group-hover:bg-slate-700 group-hover:shadow-sm transition-all shrink-0">
                                                <MapPin className="w-4 h-4 md:w-5 md:h-5" />
                                            </div>
                                            <div className="flex-1 overflow-hidden">
                                                <p className="text-xs md:text-sm font-semibold text-gray-900 dark:text-slate-100 truncate">
                                                    {c.name}
                                                </p>
                                                <p className="text-[10px] md:text-xs text-gray-500 dark:text-slate-400 truncate mt-0.5">
                                                    Popular City, Australia
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="px-5 py-6 text-center text-gray-400 dark:text-slate-500 italic text-xs">
                                        Type more to find locations...
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            {location && (
                                <div className="px-5 py-3 bg-gray-50 dark:bg-slate-800/60 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-2 min-w-0">
                                    <span className="text-xs text-gray-600 dark:text-slate-300 truncate flex-1 min-w-0">
                                        Search: <strong className="text-gray-900 dark:text-slate-100">{location}</strong>
                                    </span>
                                    <div className="text-[10px] md:text-xs text-indigo-600 dark:text-indigo-300 font-bold hover:underline cursor-pointer shrink-0" onClick={() => handleSearch()}>
                                        Go &rarr;
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <button
                    onClick={handleSearch}
                    className="w-full sm:w-auto bg-gray-900 hover:bg-black dark:bg-slate-800 dark:hover:bg-slate-700 text-white px-8 md:px-10 py-3 md:py-4 rounded-xl font-bold transition-all shadow-md hover:shadow-xl active:scale-95"
                >
                    Search
                </button>
            </div>
            
            <style dangerouslySetInnerHTML={{__html: `
                @keyframes gradient {
                    0% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                    100% { background-position: 0% 50%; }
                }
                
                .animate-in {
                    animation-fill-mode: forwards;
                }
                
                .fade-in {
                    animation: fade-in 0.2s ease-out;
                }
                
                .slide-in-from-top-2 {
                    animation: slide-in-from-top 0.2s ease-out;
                }
                
                @keyframes fade-in {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                
                @keyframes slide-in-from-top {
                    from { transform: translateY(-8px); }
                    to { transform: translateY(0); }
                }
            `}} />
        </div>
    );
}
