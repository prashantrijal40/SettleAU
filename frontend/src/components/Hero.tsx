"use client";
import { useState, useEffect, useRef } from 'react';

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
    };

    return (
        <div className="relative overflow-hidden text-white p-12 sm:p-20 rounded-3xl shadow-2xl mb-12 flex flex-col items-center z-10 isolate">
            {/* Animated Gradient Background */}
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-indigo-500 via-purple-600 to-blue-500 bg-[length:200%_200%] animate-[gradient_8s_ease_infinite]" />
            <div className="absolute inset-0 -z-10 bg-black/10 mix-blend-multiply" />
            
            <h1 className="text-5xl sm:text-6xl font-black mb-8 text-center drop-shadow-md tracking-tight">
                Find your next <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-cyan-300">{view === 'job' ? 'Job' : 'Room'}</span>
            </h1>
            
            <div className="flex bg-white/20 backdrop-blur-md p-1.5 rounded-full mb-10 shadow-inner border border-white/30">
                <button 
                    className={`px-8 py-3 rounded-full font-bold transition-all duration-300 ${view === 'job' ? 'bg-white text-indigo-900 shadow-lg scale-105' : 'text-white hover:bg-white/10'}`}
                    onClick={() => handleToggle('job')}
                >
                    Jobs
                </button>
                <button 
                    className={`px-8 py-3 rounded-full font-bold transition-all duration-300 ${view === 'room' ? 'bg-white text-indigo-900 shadow-lg scale-105' : 'text-white hover:bg-white/10'}`}
                    onClick={() => handleToggle('room')}
                >
                    Rooms
                </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-4xl bg-white/20 backdrop-blur-xl p-3 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-white/40 relative z-20 transition-all hover:bg-white/30">
                <input 
                    type="text" 
                    placeholder="Search titles, skills, keywords..." 
                    className="flex-1 px-5 py-4 text-gray-900 placeholder-gray-500 bg-white/90 focus:bg-white focus:outline-none rounded-xl font-medium shadow-sm transition-colors"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                />
                
                <div className="relative flex-1 sm:flex-none sm:w-72">
                    <input 
                        type="text"
                        placeholder="Location (e.g. London)..."
                        className="w-full px-5 py-4 text-gray-900 placeholder-gray-500 bg-white/90 focus:bg-white focus:outline-none rounded-xl font-medium shadow-sm transition-colors"
                        value={location}
                        onChange={handleLocationChange}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                    />
                    
                    {/* Suggestions Dropdown */}
                    {showSuggestions && suggestions.length > 0 && (
                        <div className="absolute top-full left-0 w-full bg-white/95 backdrop-blur-lg border border-gray-100 shadow-2xl rounded-xl mt-2 max-h-60 overflow-y-auto z-50 overflow-hidden divide-y divide-gray-100">
                            {suggestions.map((s, idx) => (
                                <div 
                                    key={idx} 
                                    className="px-5 py-3 hover:bg-indigo-50 text-gray-800 cursor-pointer text-sm transition-colors font-medium"
                                    onClick={() => selectSuggestion(s.display_name)}
                                >
                                    {s.display_name}
                                </div>
                            ))}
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
            `}} />
        </div>
    );
}
