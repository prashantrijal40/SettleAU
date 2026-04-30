"use client";
import { useState, useEffect, useRef } from 'react';
import { MapPin } from 'lucide-react';

export default function Hero({ onSearch, initialLocation = '' }: { onSearch: (query: string, type: string, location: string) => void, initialLocation?: string }) {
    const [view, setView] = useState('job');
    const [query, setQuery] = useState('');
    const [location, setLocation] = useState(initialLocation);
    
    useEffect(() => {
        setLocation(initialLocation);
    }, [initialLocation]);

    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

    const handleSearch = () => {
        onSearch(query, view, location);
    };

    const handleToggle = (newView: string) => {
        setView(newView);
        onSearch(query, newView, location);
    };

    const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setLocation(val);
        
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
            setShowSuggestions(false);
        }
    };

    const selectSuggestion = (placeName: string) => {
        setLocation(placeName);
        setShowSuggestions(false);
        setSuggestions([]);
        // Trigger search immediately when a suggestion is selected
        onSearch(query, view, placeName);
    };

    return (
        <div className="relative text-white px-6 py-12 sm:p-20 rounded-3xl shadow-2xl mb-12 flex flex-col items-center z-10 isolate">
            {/* Animated Gradient Background */}
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-indigo-500 via-purple-600 to-blue-500 bg-[length:200%_200%] animate-[gradient_8s_ease_infinite] rounded-3xl" />
            <div className="absolute inset-0 -z-10 bg-black/10 mix-blend-multiply rounded-3xl" />
            
            <h1 className="text-4xl sm:text-6xl font-black mb-8 text-center drop-shadow-md tracking-tight leading-tight">
                Find your next <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-cyan-300">{view === 'job' ? 'Job' : 'Room'}</span>
            </h1>
            
            <div className="flex bg-white/20 backdrop-blur-md p-1.5 rounded-full mb-10 shadow-inner border border-white/30">
                <button 
                    className={`px-6 sm:px-8 py-3 rounded-full font-bold transition-all duration-300 text-sm sm:text-base ${view === 'job' ? 'bg-white text-indigo-900 shadow-lg scale-105' : 'text-white hover:bg-white/10'}`}
                    onClick={() => handleToggle('job')}
                >
                    Jobs
                </button>
                <button 
                    className={`px-6 sm:px-8 py-3 rounded-full font-bold transition-all duration-300 text-sm sm:text-base ${view === 'room' ? 'bg-white text-indigo-900 shadow-lg scale-105' : 'text-white hover:bg-white/10'}`}
                    onClick={() => handleToggle('room')}
                >
                    Rooms
                </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-4xl bg-white/20 backdrop-blur-xl p-3 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-white/40 relative z-20 transition-all hover:bg-white/30">
                <div className="flex-1 relative">
                    <input 
                        type="text" 
                        placeholder="Search titles, skills..." 
                        className="w-full px-5 py-4 text-gray-900 placeholder-gray-500 bg-white/90 focus:bg-white focus:outline-none rounded-xl font-medium shadow-sm transition-colors text-sm sm:text-base"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                    />
                </div>
                
                <div className="relative flex-1 sm:flex-none sm:w-[420px]">
                    <input 
                        type="text"
                        placeholder="Location (e.g. Darwin)..."
                        className="w-full px-5 py-4 text-gray-900 placeholder-gray-500 bg-white/95 focus:bg-white focus:outline-none rounded-xl font-medium shadow-sm transition-colors text-sm sm:text-base"
                        value={location}
                        onChange={handleLocationChange}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 250)}
                        onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                    />
                    
                    {/* Professional Suggestions Dropdown (Ref: Screenshot 1) */}
                    {showSuggestions && (
                        <div className="absolute top-full left-0 right-0 sm:-left-10 sm:-right-10 bg-white shadow-[0_15px_45px_rgba(0,0,0,0.15)] rounded-2xl mt-4 overflow-hidden z-[100] border border-gray-100 animate-in fade-in slide-in-from-top-2 duration-200">
                            {/* Header */}
                            <div className="px-6 py-4 bg-gray-50/50 border-b border-gray-100">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Suggested locations</span>
                            </div>

                            <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
                                {suggestions.length > 0 ? (
                                    suggestions.map((s, idx) => (
                                        <div 
                                            key={idx} 
                                            className="px-6 py-4 hover:bg-gray-50 text-gray-800 cursor-pointer transition-all duration-200 flex items-center gap-4 group"
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                selectSuggestion(s.display_name);
                                            }}
                                        >
                                            <div className="bg-gray-100 p-2.5 rounded-xl text-gray-500 group-hover:bg-white group-hover:shadow-sm transition-all">
                                                <MapPin className="w-5 h-5" />
                                            </div>
                                            <div className="flex-1 overflow-hidden">
                                                <p className="text-sm font-semibold text-gray-900 truncate">
                                                    {s.display_name.split(',')[0]}
                                                </p>
                                                <p className="text-xs text-gray-500 truncate mt-0.5">
                                                    {s.display_name.split(',').slice(1).join(',').trim()}
                                                </p>
                                            </div>
                                            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                                <div className="w-6 h-6 rounded-full border border-gray-300 flex items-center justify-center text-gray-400">
                                                    <span className="text-lg leading-none">+</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="px-6 py-8 text-center text-gray-400 italic text-sm">
                                        Type more to find locations...
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            {location && (
                                <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                                    <span className="text-sm text-gray-600">
                                        Search for: <strong className="text-gray-900 ml-1">{location}</strong>
                                    </span>
                                    <div className="text-xs text-indigo-600 font-bold hover:underline cursor-pointer" onClick={() => handleSearch()}>
                                        Go &rarr;
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <button 
                    onClick={handleSearch}
                    className="bg-gray-900 hover:bg-black text-white px-10 py-4 rounded-xl font-bold transition-all shadow-md hover:shadow-xl hover:-translate-y-0.5 z-10"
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
