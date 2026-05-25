"use client";
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Hero from '../components/Hero';
import LocationBanner from '../components/LocationBanner';
import { useListings } from '../hooks/useListings';

const ListingCard = dynamic(() => import('../components/ListingCard'), {
  loading: () => <div className="h-64 bg-gray-100 rounded-2xl animate-pulse"></div>,
  ssr: false
});

const ListingMap = dynamic(() => import('../components/ListingMap'), {
  loading: () => <div className="h-96 bg-gray-100 rounded-2xl animate-pulse"></div>,
  ssr: false
});

export default function Home() {
  const [filteredListings, setFilteredListings] = useState<any[]>([]);

  const [currentType, setCurrentType] = useState('job');
  const [currentQuery, setCurrentQuery] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [currentLat, setCurrentLat] = useState<number | null>(null);
  const [currentLon, setCurrentLon] = useState<number | null>(null);
  const [locationReady, setLocationReady] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const hasHandledInitialScroll = useRef(false);

  const { listings, listingsLoading: loading } = useListings(currentLocation, activeFilter, currentType, locationReady, currentLat, currentLon);

  useEffect(() => {
    const savedLocation = typeof window !== 'undefined'
      ? localStorage.getItem('user_geolocation')
      : null;
    const savedLat = typeof window !== 'undefined'
      ? localStorage.getItem('user_geolocation_lat')
      : null;
    const savedLon = typeof window !== 'undefined'
      ? localStorage.getItem('user_geolocation_lon')
      : null;
      
    if (savedLocation) {
      setCurrentLocation(savedLocation);
    }
    if (savedLat && savedLon) {
      setCurrentLat(parseFloat(savedLat));
      setCurrentLon(parseFloat(savedLon));
    }
    setLocationReady(true);
  }, []);

  // Derive filtered listings from SWR-cached data
  useEffect(() => {
    if (!listings || listings.length === 0) {
      setFilteredListings([]);
      return;
    }
    let filtered = listings.filter((l: any) => l.type === currentType);
    if (currentQuery) {
      filtered = filtered.filter((l: any) =>
        l.title.toLowerCase().includes(currentQuery.toLowerCase()) ||
        l.description.toLowerCase().includes(currentQuery.toLowerCase())
      );
    }
    setFilteredListings(filtered);
  }, [listings, currentType, currentQuery]);
  
  // Restore scroll position only on the FIRST listings load (initial mount or back-nav).
  // Filter/type/location changes refetch listings but should NOT yank the user to the top.
  useEffect(() => {
    if (loading || hasHandledInitialScroll.current) return;
    if (filteredListings.length === 0) return;

    hasHandledInitialScroll.current = true;
    const savedScrollPos = sessionStorage.getItem('home_scroll_pos');
    if (savedScrollPos) {
        const timer = setTimeout(() => {
            window.scrollTo(0, parseInt(savedScrollPos));
            sessionStorage.removeItem('home_scroll_pos');
        }, 100);
        return () => clearTimeout(timer);
    }
    window.scrollTo(0, 0);
  }, [loading, filteredListings]);

  const handleSearch = (query: string, type: string, location: string, lat?: number | null, lon?: number | null) => {
    setCurrentType(type);
    setCurrentQuery(query);
    setCurrentLocation(location);
    setCurrentLat(lat ?? null);
    setCurrentLon(lon ?? null);
    
    if (typeof window !== 'undefined') {
        if (location) {
            localStorage.setItem('user_geolocation', location);
            if (lat && lon) {
                localStorage.setItem('user_geolocation_lat', lat.toString());
                localStorage.setItem('user_geolocation_lon', lon.toString());
            } else {
                localStorage.removeItem('user_geolocation_lat');
                localStorage.removeItem('user_geolocation_lon');
            }
        } else {
            localStorage.removeItem('user_geolocation');
            localStorage.removeItem('user_geolocation_lat');
            localStorage.removeItem('user_geolocation_lon');
        }
    }
    
    if (type !== currentType) {
        setActiveFilter('ALL');
    }
  };

  const handleLocationDetected = (locationName: string, lat?: number | null, lon?: number | null) => {
    setCurrentLocation(locationName);
    setCurrentLat(lat ?? null);
    setCurrentLon(lon ?? null);
  };

  const filterBtn = (active: boolean) =>
    `px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-bold whitespace-nowrap transition-all duration-300 ${
      active
        ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-md scale-105'
        : 'text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 hover:bg-gray-200/50 dark:hover:bg-slate-700/50'
    }`;

  return (
    <>
      <LocationBanner onLocationDetected={handleLocationDetected} />
      <main className="min-h-screen bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-slate-100 font-sans pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          <Hero 
            onSearch={handleSearch} 
            initialLocation={currentLocation} 
            initialLat={currentLat} 
            initialLon={currentLon} 
          />

          <div className="flex flex-col lg:flex-row justify-between items-center lg:items-center mb-8 md:mb-10 gap-6 text-center lg:text-left">
              <h2 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight w-full lg:w-auto">
                  {currentType === 'job' ? 'Latest Jobs' : 'Available Rooms'}
                  {currentLocation && (
                    <span className="text-base md:text-lg font-semibold text-indigo-500 dark:text-indigo-300 ml-2 md:ml-3">
                      near {currentLocation.split(',')[0]}
                    </span>
                  )}
              </h2>

              <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 w-full lg:w-auto justify-center lg:justify-end">
                  {/* View Toggles */}
                  <div className="flex bg-gray-100 dark:bg-slate-800 p-1 rounded-full shadow-inner border border-gray-200/50 dark:border-slate-700/50">
                      <button onClick={() => setViewMode('grid')} className={filterBtn(viewMode === 'grid')}>Grid</button>
                      <button onClick={() => setViewMode('map')} className={filterBtn(viewMode === 'map')}>Map</button>
                  </div>
                  <div className="flex bg-gray-100/80 dark:bg-slate-800/80 p-1.5 rounded-2xl md:rounded-full overflow-x-auto no-scrollbar shadow-inner border border-gray-200/50 dark:border-slate-700/50 w-full lg:w-auto justify-start md:justify-center">
                      <div className="flex gap-1 justify-start md:justify-center w-full md:w-auto">
                        <button onClick={() => setActiveFilter('ALL')} className={filterBtn(activeFilter === 'ALL')}>All</button>
                        {currentType === 'job' ? (
                            <>
                                <button onClick={() => setActiveFilter('FT')} className={filterBtn(activeFilter === 'FT')}>Full-time</button>
                                <button onClick={() => setActiveFilter('PT')} className={filterBtn(activeFilter === 'PT')}>Part-time</button>
                                <button onClick={() => setActiveFilter('CT')} className={filterBtn(activeFilter === 'CT')}>Contract</button>
                                <button onClick={() => setActiveFilter('CS')} className={filterBtn(activeFilter === 'CS')}>Casual</button>
                            </>
                        ) : (
                            <>
                                <button onClick={() => setActiveFilter('ST')} className={filterBtn(activeFilter === 'ST')}>Studio</button>
                                <button onClick={() => setActiveFilter('PR')} className={filterBtn(activeFilter === 'PR')}>Private Room</button>
                                <button onClick={() => setActiveFilter('SH')} className={filterBtn(activeFilter === 'SH')}>Shared</button>
                            </>
                        )}
                      </div>
                  </div>
              </div>
          </div>

          {loading ? (
            <div className="text-center py-20 text-gray-500 dark:text-slate-400 font-medium">Loading listings...</div>
          ) : (
            viewMode === 'map' ? (
                <ListingMap listings={filteredListings} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
                {filteredListings.length > 0 ? (
                  filteredListings.map(listing => (
                    <ListingCard key={`${listing.type}-${listing.id}`} listing={listing} />
                  ))
                ) : (
                  <div className="col-span-full flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
                    <span className="text-4xl mb-4">🔍</span>
                    <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">No listings found</h3>
                    <p className="text-sm text-gray-500 dark:text-slate-400">Try adjusting your search filters or location.</p>
                    <button
                      onClick={() => {
                        setCurrentQuery('');
                        setCurrentLocation('');
                        setCurrentLat(null);
                        setCurrentLon(null);
                        setActiveFilter('ALL');
                        if (typeof window !== 'undefined') {
                          localStorage.removeItem('user_geolocation');
                          localStorage.removeItem('user_geolocation_lat');
                          localStorage.removeItem('user_geolocation_lon');
                        }
                      }}
                      className="mt-6 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-indigo-500/20 active:scale-95 cursor-pointer animate-in fade-in duration-300"
                    >
                      Reset all filters
                    </button>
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
