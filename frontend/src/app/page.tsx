"use client";
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Hero from '../components/Hero';
import LocationBanner from '../components/LocationBanner';
import { useListings } from '../hooks/useListings';
import { Search, MessageSquare, ShieldCheck, X, MapPin } from 'lucide-react';

const ListingCard = dynamic(() => import('../components/ListingCard'), {
  loading: () => <div className="h-64 bg-gray-100 rounded-2xl animate-pulse"></div>,
  ssr: false
});

const ListingMap = dynamic(() => import('../components/ListingMap'), {
  loading: () => <div className="h-96 bg-gray-100 rounded-2xl animate-pulse"></div>,
  ssr: false
});

const CATEGORY_EXPANSIONS: Record<string, string[]> = {
  // Jobs Categories
  hospitality: [
    'hospitality', 'chef', 'cook', 'waiter', 'waitress', 'bartender', 
    'barista', 'kitchen', 'hotel', 'receptionist', 'restaurant', 
    'cafe', 'catering', 'server', 'runner', 'bar staff', 'food & beverage'
  ],
  construction: [
    'construction', 'builder', 'carpenter', 'mason', 'plumber', 
    'electrician', 'welder', 'laborer', 'labourer', 'scaffolder', 
    'painter', 'site supervisor', 'handyman', 'concreter', 'apprentice'
  ],
  retail: [
    'retail', 'sales', 'cashier', 'customer service', 'clerk', 
    'store assistant', 'supermarket', 'shop', 'merchandiser', 
    'checkout', 'retail assistant', 'stocker'
  ],
  tech: [
    'tech', 'it', 'software', 'developer', 'engineer', 'programmer', 
    'designer', 'support', 'admin', 'system', 'network', 'helpdesk', 
    'web', 'frontend', 'backend', 'fullstack', 'data analyst'
  ],
  healthcare: [
    'healthcare', 'nurse', 'nursing', 'aged care', 'disability support', 
    'caregiver', 'childcare', 'nanny', 'au pair', 'personal care assistant', 
    'pca', 'support worker', 'medical', 'carer', 'occupational therapist'
  ],
  farming: [
    'farming', 'farm hand', 'fruit picking', 'harvest', 'packing shed', 
    'regional work', '88 days', 'visa extension', 'horticulture', 'agriculture', 
    'tractor driver', 'station hand', 'picker', 'packer'
  ],
  admin: [
    'admin', 'administrator', 'receptionist', 'data entry', 'assistant', 
    'clerk', 'office support', 'secretary', 'personal assistant', 'pa', 
    'document controller', 'customer support'
  ],
  education: [
    'education', 'tutor', 'tutoring', 'teacher', 'instructor', 'lecturer', 
    'childcare educator', 'trainer', 'coaching', 'mentor'
  ],
  professional: [
    'professional', 'accountant', 'bookkeeper', 'marketing', 'sales manager', 
    'recruiter', 'hr', 'consultant', 'analyst', 'finance', 'project manager'
  ],
  logistics: [
    'logistics', 'driver', 'delivery', 'courier', 'warehouse', 
    'forklift', 'storeperson', 'packer', 'shipping', 'freight', 
    'truck', 'van', 'loader', 'dispatcher'
  ],
  cleaning: [
    'cleaning', 'cleaner', 'housekeeping', 'janitor', 'sweeper', 
    'laundry', 'domestic helper', 'car wash', 'commercial cleaner', 'maid'
  ],

  // Accommodation/Rooms Categories
  private: [
    'private', 'own room', 'single room', 'master bedroom', 
    'ensuite', 'private bedroom', 'individual room'
  ],
  studio: [
    'studio', '1 bedroom', '1bed', 'granny flat', 'bedsitter', 'loft', '1-bed'
  ],
  shared: [
    'shared', 'sharehouse', 'flatmate', 'roommate', 'sublet', 
    'boarder', 'share house', 'co-living'
  ],
  apartment: [
    'apartment', 'unit', 'flat', 'condo', 'highrise', 'high-rise'
  ],
  homestay: [
    'homestay', 'host family', 'board', 'student housing', 'lodging'
  ],
  property: [
    'property', 'entire house', 'townhouse', 'terrace', 'villa', 
    'lease', 'whole house', 'entire unit'
  ],
  student: [
    'student housing', 'pbsa', 'student accommodation', 'campus', 
    'unilodge', 'scape', 'university residence'
  ],
  shortterm: [
    'short term', 'sublet', 'temporary', 'weekly rent', 
    'holiday rental', 'backpackers', 'hostel'
  ]
};

const matchesCategory = (listing: any, catQuery: string) => {
  const synonyms = CATEGORY_EXPANSIONS[catQuery.toLowerCase()] || [catQuery];
  const title = listing.title.toLowerCase();
  const desc = listing.description.toLowerCase();
  
  return synonyms.some(term => {
    const lowerTerm = term.toLowerCase();
    // For short terms like "it", "pa", "van", enforce whole-word matching to avoid false positives (e.g. in "hospitality" or "relevant")
    if (lowerTerm.length <= 3) {
      const escaped = lowerTerm.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      return regex.test(title) || regex.test(desc);
    }
    // For longer terms, we use left word boundary to prevent "website" matching "site"
    const escaped = lowerTerm.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}`, 'i');
    return regex.test(title) || regex.test(desc);
  });
};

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
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const hasHandledInitialScroll = useRef(false);
  const listingsRef = useRef<HTMLDivElement>(null);

  // Category pills carousel: only show an edge fade where there's actually content to
  // scroll, so the first chip (at rest) and the last chip (at the end) are never
  // covered by the fade.
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const [catEdges, setCatEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const el = categoryScrollRef.current;
    if (!el) return;
    const update = () => setCatEdges({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [currentType]);

  const scrollToResults = () => {
    setTimeout(() => {
      listingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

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
    if (selectedCategories.length > 0) {
      filtered = filtered.filter((l: any) =>
        selectedCategories.some((catQuery) => matchesCategory(l, catQuery))
      );
    }
    setFilteredListings(filtered);
  }, [listings, currentType, currentQuery, selectedCategories]);
  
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
            localStorage.removeItem('location_banner_dismissed');
        }
    }
    
    if (type !== currentType) {
        setActiveFilter('ALL');
        setSelectedCategories([]);
    }

    if (query || location) {
        scrollToResults();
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

  const getCategoryCount = (catQuery: string) => {
    if (!listings) return 0;
    return listings.filter((l: any) => 
      l.type === currentType && matchesCategory(l, catQuery)
    ).length;
  };

  return (
    <>
      <LocationBanner onLocationDetected={handleLocationDetected} currentLocation={currentLocation} />
      <main className="min-h-screen bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-slate-100 font-sans pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          <Hero 
            onSearch={handleSearch} 
            initialLocation={currentLocation} 
            initialLat={currentLat} 
            initialLon={currentLon} 
          />

          {!currentQuery && !currentLocation && (
              <>
                  {/* Trust Stats Strip */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-6 px-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-xs mb-10 text-center relative z-10 transition-colors duration-200">
                      <div className="flex flex-col items-center">
                          <span className="text-xl md:text-2xl font-black text-indigo-600 dark:text-indigo-400">12,500+</span>
                          <span className="text-[10px] md:text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest mt-1">Verified Ads</span>
                      </div>
                      <div className="flex flex-col items-center border-l border-slate-100 dark:border-slate-800">
                          <span className="text-xl md:text-2xl font-black text-indigo-600 dark:text-indigo-400">98.9%</span>
                          <span className="text-[10px] md:text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest mt-1">Safety Rating</span>
                      </div>
                      <div className="flex flex-col items-center border-l border-slate-100 dark:border-slate-800">
                          <span className="text-xl md:text-2xl font-black text-indigo-600 dark:text-indigo-400">2.5k+</span>
                          <span className="text-[10px] md:text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest mt-1">Darwin Listings</span>
                      </div>
                      <div className="flex flex-col items-center border-l border-slate-100 dark:border-slate-800">
                          <span className="text-xl md:text-2xl font-black text-indigo-600 dark:text-indigo-400">100% Free</span>
                          <span className="text-[10px] md:text-xs font-bold text-gray-500 dark:text-slate-400 uppercase tracking-widest mt-1">No Agent Fees</span>
                      </div>
                  </div>

                  {/* How It Works Section */}
                  <div className="mb-14 md:mb-20">
                      <div className="text-center max-w-xl mx-auto mb-8 md:mb-12">
                          <h2 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight mb-2">
                              How SettleAU Works
                          </h2>
                          <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">
                              We help newcomers settle in Australia by offering safe, direct connections to housing and local employment opportunities.
                          </p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                          <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-xs flex flex-col items-center text-center group hover:shadow-md transition-all duration-300">
                              <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mb-5 shadow-xs group-hover:scale-105 transition-transform">
                                  <Search className="w-5 h-5" />
                              </div>
                              <h3 className="font-bold text-gray-900 dark:text-slate-100 text-sm md:text-base mb-2">1. Find Opportunities</h3>
                              <p className="text-slate-500 dark:text-slate-400 text-xs md:text-sm leading-relaxed font-medium">
                                  Search through location-verified jobs and rooms. Filter by pay, layout type, and contract terms.
                              </p>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-xs flex flex-col items-center text-center group hover:shadow-md transition-all duration-300">
                              <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mb-5 shadow-xs group-hover:scale-105 transition-transform">
                                  <MessageSquare className="w-5 h-5" />
                              </div>
                              <h3 className="font-bold text-gray-900 dark:text-slate-100 text-sm md:text-base mb-2">2. Chat Privately</h3>
                              <p className="text-slate-500 dark:text-slate-400 text-xs md:text-sm leading-relaxed font-medium">
                                  Message posters directly in real-time. Arrange interviews or inspections without disclosing your personal number.
                              </p>
                          </div>
                          <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-xs flex flex-col items-center text-center group hover:shadow-md transition-all duration-300">
                              <div className="w-12 h-12 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-2xl flex items-center justify-center mb-5 shadow-xs group-hover:scale-105 transition-transform">
                                  <ShieldCheck className="w-5 h-5" />
                              </div>
                              <h3 className="font-bold text-gray-900 dark:text-slate-100 text-sm md:text-base mb-2">3. Settle Down</h3>
                              <p className="text-slate-500 dark:text-slate-400 text-xs md:text-sm leading-relaxed font-medium">
                                  Review compliant terms that follow Australian Fair Work minimum awards and state tenancy rules.
                              </p>
                          </div>
                      </div>
                  </div>
              </>
          )}

          <div ref={listingsRef} className="flex flex-col gap-6 mb-8 md:mb-10">
              {/* Row 1: Title + Location Badge & Grid/Map View Mode Toggle */}
              <div className="flex flex-col md:flex-row justify-between items-center md:items-center gap-4 text-center md:text-left">
                  <h2 className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 text-2xl md:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
                      <span>{currentType === 'job' ? 'Latest Jobs' : 'Available Rooms'}</span>
                      {currentLocation && (
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs md:text-sm font-bold bg-indigo-50/90 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 border border-indigo-100/50 dark:border-indigo-900/40 shadow-xs backdrop-blur-xs select-none">
                          <MapPin className="w-3.5 h-3.5" />
                          {currentLocation.split(',')[0]}
                        </span>
                      )}
                  </h2>

                  {/* Grid/Map Toggle */}
                  <div className="flex bg-gray-100 dark:bg-slate-800 p-1 rounded-full shadow-inner border border-gray-200/50 dark:border-slate-700/50 shrink-0">
                      <button onClick={() => setViewMode('grid')} className={filterBtn(viewMode === 'grid')}>Grid</button>
                      <button onClick={() => setViewMode('map')} className={filterBtn(viewMode === 'map')}>Map</button>
                  </div>
              </div>

              {/* Row 2: Sub-Filters Pill Track (Centered/Responsive) */}
              <div className="flex justify-start md:justify-center w-full">
                  <div className="flex bg-gray-100/80 dark:bg-slate-800/80 p-1.5 rounded-2xl md:rounded-full overflow-x-auto no-scrollbar shadow-inner border border-gray-200/50 dark:border-slate-700/50 w-full md:w-auto">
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
                                <button onClick={() => setActiveFilter('UN')} className={filterBtn(activeFilter === 'UN')}>Unit</button>
                                <button onClick={() => setActiveFilter('AP')} className={filterBtn(activeFilter === 'AP')}>Apartment</button>
                                <button onClick={() => setActiveFilter('HO')} className={filterBtn(activeFilter === 'HO')}>House</button>
                            </>
                        )}
                      </div>
                  </div>
              </div>
          </div>

          {/* Horizontal Scrolling Quick Filter Category Pills */}
          <div className="relative mb-6">
              {/* Edge fades — shown only when there's content to scroll that way, so the
                  first/last chips are never obscured at rest. */}
              {catEdges.left && (
                  <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-gray-50 dark:from-slate-950 to-transparent pointer-events-none z-10" />
              )}
              {catEdges.right && (
                  <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-gray-50 dark:from-slate-950 to-transparent pointer-events-none z-10" />
              )}

              <div ref={categoryScrollRef} className="flex gap-2.5 overflow-x-auto no-scrollbar pb-3 pt-1 px-4 scroll-smooth snap-x">
                  {(currentType === 'job' 
                    ? [
                        { label: 'Hospitality', query: 'hospitality', emoji: '🍔' },
                        { label: 'Construction', query: 'construction', emoji: '🏗️' },
                        { label: 'Retail', query: 'retail', emoji: '📦' },
                        { label: 'IT & Tech', query: 'tech', emoji: '💻' },
                        { label: 'Healthcare', query: 'healthcare', emoji: '🏥' },
                        { label: 'Farm Work', query: 'farming', emoji: '🚜' },
                        { label: 'Office/Admin', query: 'admin', emoji: '📁' },
                        { label: 'Education', query: 'education', emoji: '🎓' },
                        { label: 'Professional', query: 'professional', emoji: '💼' },
                        { label: 'Logistics', query: 'logistics', emoji: '🚛' },
                        { label: 'Cleaning', query: 'cleaning', emoji: '🧹' }
                      ]
                    : [
                        { label: 'Private Room', query: 'private', emoji: '🛌' },
                        { label: 'Studio Apartment', query: 'studio', emoji: '🏢' },
                        { label: 'Shared House', query: 'shared', emoji: '🏡' },
                        { label: 'Apartment', query: 'apartment', emoji: '🏙️' },
                        { label: 'Homestay', query: 'homestay', emoji: '🤝' },
                        { label: 'Whole Property', query: 'property', emoji: '🏠' },
                        { label: 'Student Accom', query: 'student', emoji: '🏫' },
                        { label: 'Short Term', query: 'shortterm', emoji: '📅' }
                      ]).map((cat) => {
                      const isActive = selectedCategories.includes(cat.query);
                      const count = getCategoryCount(cat.query);
                      return (
                          <button
                              key={cat.query}
                              onClick={() => {
                                  if (isActive) {
                                      setSelectedCategories(selectedCategories.filter(c => c !== cat.query));
                                  } else {
                                      setSelectedCategories([...selectedCategories, cat.query]);
                                      scrollToResults();
                                  }
                              }}
                              className={`group flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all cursor-pointer shadow-xs snap-start ${
                                  isActive
                                      ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 dark:from-indigo-500 dark:to-indigo-600 border-indigo-600 dark:border-indigo-500 text-white shadow-md shadow-indigo-600/15 scale-[1.02]'
                                      : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/85 hover:border-slate-300 dark:hover:border-slate-700'
                              }`}
                          >
                              <span className="text-sm">{cat.emoji}</span>
                              <span>{cat.label}</span>
                              
                              {/* Live count badge */}
                              {isActive ? (
                                  <span className="ml-1 px-1.5 py-0.5 rounded-full text-[9px] bg-white/20 text-white font-black">
                                      {count}
                                  </span>
                              ) : (
                                  <span className="ml-1 px-1.5 py-0.5 rounded-full text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold group-hover:bg-slate-200 dark:group-hover:bg-slate-800 transition-colors">
                                      {count}
                                  </span>
                              )}
                              
                              {/* Deselect Close Icon */}
                              {isActive && (
                                  <X className="w-3 h-3 text-white/80 hover:text-white transition-colors shrink-0 ml-0.5" />
                              )}
                          </button>
                      );
                  })}
              </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 p-5 space-y-4 animate-pulse shadow-xs">
                  <div className="w-full h-44 bg-slate-100 dark:bg-slate-800 rounded-2xl"></div>
                  <div className="space-y-2.5">
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-3/4"></div>
                    <div className="h-3 bg-slate-100 dark:bg-slate-800/60 rounded-md w-1/2"></div>
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-1/4"></div>
                    <div className="h-8 bg-slate-100 dark:bg-slate-800 rounded-xl w-1/3"></div>
                  </div>
                </div>
              ))}
            </div>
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
