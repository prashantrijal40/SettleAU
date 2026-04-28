"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import Hero from '../components/Hero';

const ListingCard = dynamic(() => import('../components/ListingCard'), {
  loading: () => <div className="h-64 bg-gray-100 rounded-2xl animate-pulse"></div>,
  ssr: false
});

export default function Home() {
  const [listings, setListings] = useState<any[]>([]);
  const [filteredListings, setFilteredListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Keep track of current view and filters
  const [currentType, setCurrentType] = useState('job');
  const [currentQuery, setCurrentQuery] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('ALL');

  useEffect(() => {
    // Adding a timestamp to prevent browser caching for GET requests
    axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/?t=${new Date().getTime()}`)
      .then(res => {
        setListings(res.data);
        // Initial setup
        const jobs = res.data.filter((l: any) => l.type === 'job');
        setFilteredListings(jobs);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  // Re-run filtering whenever listings or filter parameters change
  useEffect(() => {
    let filtered = listings.filter(l => l.type === currentType);
    
    if (currentQuery) {
      filtered = filtered.filter(l => 
        l.title.toLowerCase().includes(currentQuery.toLowerCase()) || 
        l.description.toLowerCase().includes(currentQuery.toLowerCase())
      );
    }
    
    if (currentLocation) {
      const searchLoc = currentLocation.toLowerCase();
      filtered = filtered.filter(l => {
        const listingLoc = l.location.toLowerCase();
        return listingLoc.includes(searchLoc) || searchLoc.includes(listingLoc);
      });
    }

    if (activeFilter !== 'ALL') {
        if (currentType === 'job') {
            filtered = filtered.filter(l => l.job_type === activeFilter);
        } else {
            filtered = filtered.filter(l => l.room_type === activeFilter);
        }
    }
    
    setFilteredListings(filtered);
  }, [listings, currentType, currentQuery, currentLocation, activeFilter]);

  const handleSearch = (query: string, type: string, location: string) => {
    setCurrentType(type);
    setCurrentQuery(query);
    setCurrentLocation(location);
    // Reset secondary filter when swapping between jobs and rooms
    if (type !== currentType) {
        setActiveFilter('ALL');
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900 font-sans pb-20">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Hero onSearch={handleSearch} />
        
        <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
            <h2 className="text-2xl font-bold text-gray-900">
                {currentType === 'job' ? 'Latest Jobs' : 'Available Rooms'}
            </h2>
            
            <div className="flex bg-white shadow-sm border border-gray-200 rounded-lg p-1 overflow-x-auto max-w-full hide-scrollbar">
                <button 
                    onClick={() => setActiveFilter('ALL')}
                    className={`px-4 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap transition ${activeFilter === 'ALL' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                    All
                </button>
                {currentType === 'job' ? (
                    <>
                        <button onClick={() => setActiveFilter('FT')} className={`px-4 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap transition ${activeFilter === 'FT' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}>Full-time</button>
                        <button onClick={() => setActiveFilter('PT')} className={`px-4 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap transition ${activeFilter === 'PT' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}>Part-time</button>
                        <button onClick={() => setActiveFilter('CT')} className={`px-4 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap transition ${activeFilter === 'CT' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}>Contract</button>
                        <button onClick={() => setActiveFilter('CS')} className={`px-4 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap transition ${activeFilter === 'CS' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}>Casual</button>
                    </>
                ) : (
                    <>
                        <button onClick={() => setActiveFilter('ST')} className={`px-4 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap transition ${activeFilter === 'ST' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}>Studio</button>
                        <button onClick={() => setActiveFilter('PR')} className={`px-4 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap transition ${activeFilter === 'PR' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}>Private Room</button>
                        <button onClick={() => setActiveFilter('SH')} className={`px-4 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap transition ${activeFilter === 'SH' ? 'bg-indigo-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}>Shared</button>
                    </>
                )}
            </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-500 font-medium">Loading listings...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredListings.length > 0 ? (
              filteredListings.map(listing => (
                <ListingCard key={`${listing.type}-${listing.id}`} listing={listing} />
              ))
            ) : (
              <div className="col-span-full flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-gray-100 shadow-sm">
                <span className="text-4xl mb-4">🔍</span>
                <h3 className="text-xl font-bold text-gray-900 mb-2">No listings found</h3>
                <p className="text-gray-500">Try adjusting your search filters or location.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
