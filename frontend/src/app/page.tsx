"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import Hero from '../components/Hero';
import LocationBanner from '../components/LocationBanner';

const ListingCard = dynamic(() => import('../components/ListingCard'), {
  loading: () => <div className="h-64 bg-gray-100 rounded-2xl animate-pulse"></div>,
  ssr: false
});

const ListingMap = dynamic(() => import('../components/ListingMap'), {
  loading: () => <div className="h-96 bg-gray-100 rounded-2xl animate-pulse"></div>,
  ssr: false
});

export default function Home() {
  const [listings, setListings] = useState<any[]>([]);
  const [filteredListings, setFilteredListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentType, setCurrentType] = useState('job');
  const [currentQuery, setCurrentQuery] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [locationReady, setLocationReady] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');

  useEffect(() => {
    const savedLocation = typeof window !== 'undefined'
      ? localStorage.getItem('user_geolocation')
      : null;
    if (savedLocation) {
      setCurrentLocation(savedLocation);
    }
    setLocationReady(true);
  }, []);

  useEffect(() => {
    if (!locationReady) return;
    setLoading(true);
    let url = `${process.env.NEXT_PUBLIC_API_URL}/api/listings/?t=${new Date().getTime()}`;
    
    // Extract the primary location part (e.g., "Darwin") from long strings
    const searchLocation = currentLocation.includes(',') 
        ? currentLocation.split(',')[0].trim() 
        : currentLocation;

    if (searchLocation) url += `&location=${encodeURIComponent(searchLocation)}`;
    if (activeFilter && activeFilter !== 'ALL') {
        if (currentType === 'job') url += `&job_type=${activeFilter}`;
        if (currentType === 'room') url += `&room_type=${activeFilter}`;
    }

    axios.get(url)
      .then(res => {
        let filtered = res.data.filter((l: any) => l.type === currentType);
        if (currentQuery) {
            filtered = filtered.filter((l: any) => 
                l.title.toLowerCase().includes(currentQuery.toLowerCase()) || 
                l.description.toLowerCase().includes(currentQuery.toLowerCase())
            );
        }
        setListings(res.data);
        setFilteredListings(filtered);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [locationReady, currentType, currentLocation, activeFilter, currentQuery]);
  
  // Restore scroll position after listings are loaded
  useEffect(() => {
    if (!loading && filteredListings.length > 0) {
        const savedScrollPos = sessionStorage.getItem('home_scroll_pos');
        if (savedScrollPos) {
            // Use a small timeout to ensure the DOM has rendered the listings
            const timer = setTimeout(() => {
                window.scrollTo(0, parseInt(savedScrollPos));
                sessionStorage.removeItem('home_scroll_pos'); // Clear it after restoring
            }, 100);
            return () => clearTimeout(timer);
        } else {
            // If there's no saved position, always ensure we start at the top
            // This prevents the browser from preserving scroll position near the footer on manual reload
            window.scrollTo(0, 0);
        }

    }
  }, [loading, filteredListings]);

  const handleSearch = (query: string, type: string, location: string) => {
    setCurrentType(type);
    setCurrentQuery(query);
    setCurrentLocation(location);
    if (type !== currentType) {
        setActiveFilter('ALL');
    }
  };

  const handleLocationDetected = (locationName: string) => {
    setCurrentLocation(locationName);
  };

  return (
    <>
      <LocationBanner onLocationDetected={handleLocationDetected} />
      <main className="min-h-screen bg-gray-50 text-gray-900 font-sans pb-20">
        <div className="max-w-6xl mx-auto px-4 py-6 md:py-8">
          <Hero onSearch={handleSearch} initialLocation={currentLocation} />
          
          <div className="flex flex-col lg:flex-row justify-between items-center lg:items-center mb-8 md:mb-10 gap-6 text-center lg:text-left">
              <h2 className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight w-full lg:w-auto">
                  {currentType === 'job' ? 'Latest Jobs' : 'Available Rooms'}
                  {currentLocation && (
                    <span className="text-base md:text-lg font-semibold text-indigo-500 ml-2 md:ml-3">
                      near {currentLocation.split(',')[0]}
                    </span>
                  )}
              </h2>
              
              <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 w-full lg:w-auto justify-center lg:justify-end">
                  {/* View Toggles */}
                  <div className="flex bg-gray-100 p-1 rounded-full shadow-inner border border-gray-200/50">
                      <button onClick={() => setViewMode('grid')} className={`px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold transition-all duration-300 ${viewMode === 'grid' ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-gray-500 hover:text-gray-800'}`}>Grid</button>
                      <button onClick={() => setViewMode('map')} className={`px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold transition-all duration-300 ${viewMode === 'map' ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-gray-500 hover:text-gray-800'}`}>Map</button>
                  </div>

                  <div className="flex bg-gray-100/80 p-1.5 rounded-2xl md:rounded-full overflow-x-auto no-scrollbar shadow-inner border border-gray-200/50 w-full lg:w-auto justify-center">
                      <div className="flex gap-1 justify-center">
                        <button 
                            onClick={() => setActiveFilter('ALL')}
                            className={`px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 ${activeFilter === 'ALL' ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200/50'}`}
                        >
                            All
                        </button>
                        {currentType === 'job' ? (
                            <>
                                <button onClick={() => setActiveFilter('FT')} className={`px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 ${activeFilter === 'FT' ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200/50'}`}>Full-time</button>
                                <button onClick={() => setActiveFilter('PT')} className={`px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 ${activeFilter === 'PT' ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200/50'}`}>Part-time</button>
                                <button onClick={() => setActiveFilter('CT')} className={`px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 ${activeFilter === 'CT' ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200/50'}`}>Contract</button>
                                <button onClick={() => setActiveFilter('CS')} className={`px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 ${activeFilter === 'CS' ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200/50'}`}>Casual</button>
                            </>
                        ) : (
                            <>
                                <button onClick={() => setActiveFilter('ST')} className={`px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 ${activeFilter === 'ST' ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200/50'}`}>Studio</button>
                                <button onClick={() => setActiveFilter('PR')} className={`px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 ${activeFilter === 'PR' ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200/50'}`}>Private Room</button>
                                <button onClick={() => setActiveFilter('SH')} className={`px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 ${activeFilter === 'SH' ? 'bg-white text-indigo-700 shadow-md scale-105' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200/50'}`}>Shared</button>
                            </>
                        )}
                      </div>
                  </div>
              </div>
          </div>

          {loading ? (
            <div className="text-center py-20 text-gray-500 font-medium">Loading listings...</div>
          ) : (
            viewMode === 'map' ? (
                <ListingMap listings={filteredListings} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {filteredListings.length > 0 ? (
                  filteredListings.map(listing => (
                    <ListingCard key={`${listing.type}-${listing.id}`} listing={listing} />
                  ))
                ) : (
                  <div className="col-span-full flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
                    <span className="text-4xl mb-4">🔍</span>
                    <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-2">No listings found</h3>
                    <p className="text-sm text-gray-500">Try adjusting your search filters or location.</p>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </main>
    </>
  );
}
