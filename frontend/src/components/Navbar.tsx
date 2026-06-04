"use client";
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useScrollLock } from '../hooks/useScrollLock';
import { useChats } from '../hooks/useChats';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { PlusCircle, Menu, X, Home as HomeIcon, ChevronRight, Store, Newspaper, MessageCircle, Search, BookOpen, Briefcase, BedDouble } from 'lucide-react';
import AuthNav from './AuthNav';
import ThemeToggle from './ThemeToggle';
import { safeBack } from './BackNavigation';

function BrandLogo() {
  return (
    <span className="flex items-center gap-2.5 text-2xl sm:text-3xl font-black text-indigo-700 dark:text-indigo-300 tracking-tight group">
      <Image
        src="/logo.png"
        alt="SettleAU Logo"
        width={48}
        height={48}
        className="w-9 h-9 md:w-12 md:h-12 object-contain drop-shadow-sm dark:drop-shadow-[0_0_12px_rgba(99,102,241,0.35)] dark:brightness-110 group-hover:rotate-6 group-hover:scale-105 transition-all duration-300"
        priority
      />
      <span className="relative pr-3 select-none">
        Settle<span className="text-emerald-500 dark:text-emerald-400">AU</span>
        <span className="absolute text-[10px] text-gray-400 dark:text-slate-500 font-medium top-[-2px] right-0">™</span>
      </span>
    </span>
  );
}

// Primary desktop navigation. Jobs/Rooms deep-link into the home search by type.
const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/?type=job', label: 'Jobs' },
  { href: '/?type=room', label: 'Rooms' },
  { href: '/feed', label: 'Feed' },
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/guides', label: 'Guides' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [headerQuery, setHeaderQuery] = useState('');
  const pathname = usePathname();
  const router = useRouter();
  const { totalUnread } = useChats();
  const unreadLabel = totalUnread > 99 ? '99+' : String(totalUnread);
  const mobileSearchRef = useRef<HTMLInputElement>(null);

  // Mirror the unread total onto the app/PWA icon badge where supported.
  useEffect(() => {
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & {
      setAppBadge?: (n?: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    }) : null;
    if (!nav?.setAppBadge) return;
    if (totalUnread > 0) nav.setAppBadge(totalUnread).catch(() => {});
    else nav.clearAppBadge?.().catch(() => {});
  }, [totalUnread]);

  const isAuthPage = pathname === '/login' || pathname === '/register' || pathname === '/forgot-password' || pathname === '/reset-password';

  // Close the mobile menu automatically when the route changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Adjust header height on scroll
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Prevent body scroll when menu is open
  useScrollLock(isOpen);

  // Mobile menu: Escape closes it; focus the search field when it opens.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    window.addEventListener('keydown', onKey);
    const t = setTimeout(() => mobileSearchRef.current?.focus(), 160);
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(t); };
  }, [isOpen]);

  // A link is active on an exact match or when the current path is inside its
  // section (e.g. "/guides/some-article" lights up "Guides"). Query-only links
  // (Jobs/Rooms, which share the "/" path) are treated as actions, not sections.
  const isActive = (href: string) => {
    if (href.includes('?')) return false;
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(href + '/');
  };

  // The Messages button toggles the messaging section: clicking it from anywhere
  // opens /messages (remembering where you came from); clicking it again while
  // inside Messages — including an open chat (/chat/…) — returns you to that origin
  // instead of stepping back through individual chat history.
  const inMessagesSection = pathname === '/messages' || pathname.startsWith('/chat/');
  const MESSAGES_ORIGIN_KEY = 'settleau:messagesOrigin';
  const handleMessagesToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsOpen(false);
    if (inMessagesSection) {
      let origin: string | null = null;
      try {
        origin = sessionStorage.getItem(MESSAGES_ORIGIN_KEY);
        sessionStorage.removeItem(MESSAGES_ORIGIN_KEY);
      } catch {}
      const valid = origin && origin !== '/messages' && !origin.startsWith('/chat/');
      router.push(valid ? origin! : '/');
    } else {
      try { sessionStorage.setItem(MESSAGES_ORIGIN_KEY, pathname); } catch {}
      router.push('/messages');
    }
  };

  const submitHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    if (!q) return;
    router.push(`/?search=${encodeURIComponent(q)}`);
    setHeaderQuery('');
  };

  if (isAuthPage) return null;

  const isHome = pathname === '/';

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-[9999] w-full">
        <nav className={`bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border-b transition-all duration-300 w-full flex items-center ${scrolled ? 'h-14 md:h-16 border-gray-200/80 dark:border-slate-800/60 shadow-sm' : 'h-16 md:h-20 border-gray-100/80 dark:border-slate-800/40 shadow-xs'}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex items-center gap-3">
            {/* Left: mobile menu toggle + logo */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                className="xl:hidden p-2 -ml-2 text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors flex items-center justify-center cursor-pointer"
                onClick={() => setIsOpen(!isOpen)}
                aria-label={isOpen ? "Close menu" : "Open menu"}
                aria-expanded={isOpen}
                aria-controls="mobile-menu"
              >
                {isOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
              </button>
              <Link href="/" aria-label="SettleAU home" className="hover:scale-101 transition-transform duration-300">
                <BrandLogo />
              </Link>
            </div>

            {/* Desktop: primary links */}
            <div className="hidden xl:flex items-center gap-0.5">
              {NAV_LINKS.map(({ href, label }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={label}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={`relative px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${active ? 'text-indigo-700 dark:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-slate-100/60 dark:hover:bg-slate-800/50'}`}
                  >
                    {label}
                    <span className={`pointer-events-none absolute left-3 right-3 -bottom-0.5 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400 transition-opacity duration-200 ${active ? 'opacity-100' : 'opacity-0'}`} />
                  </Link>
                );
              })}
            </div>

            {/* Desktop: header search (every page except home) or a flexible spacer */}
            {isHome ? (
              <div className="hidden xl:block flex-1" />
            ) : (
              <form onSubmit={submitHeaderSearch} role="search" className="hidden xl:block flex-1 min-w-0 max-w-xs mx-auto">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
                  <input
                    type="search"
                    value={headerQuery}
                    onChange={(e) => setHeaderQuery(e.target.value)}
                    placeholder="Search jobs, rooms…"
                    aria-label="Search jobs and rooms"
                    className="w-full pl-9 pr-3 py-2 rounded-full text-sm font-medium bg-slate-100/70 dark:bg-slate-800/60 border border-transparent focus:border-indigo-500/60 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                </div>
              </form>
            )}

            {/* Desktop: actions */}
            <div className="hidden xl:flex items-center gap-2 shrink-0">
              <Link
                href="/messages"
                onClick={handleMessagesToggle}
                aria-label={totalUnread > 0 ? `Messages (${totalUnread} unread)` : 'Messages'}
                className={`relative p-2 rounded-xl transition-colors ${inMessagesSection ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-slate-100/60 dark:hover:bg-slate-800/50'}`}
              >
                <MessageCircle className="w-5 h-5" />
                {totalUnread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-white text-[10px] font-bold leading-none border border-white dark:border-slate-950 shadow-sm">
                    {unreadLabel}
                  </span>
                )}
              </Link>
              <ThemeToggle />
              <Link href="/post" className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-4 py-2.5 rounded-full transition-all shadow-md shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:shadow-[0_0_15px_rgba(16,185,129,0.25)] font-bold text-sm flex items-center hover:-translate-y-0.5 group whitespace-nowrap">
                <PlusCircle className="w-4 h-4 mr-1.5 group-hover:rotate-90 transition-transform duration-300" /> Post Ad
              </Link>
              <AuthNav />
            </div>

            {/* Right: mobile-only utility icons */}
            <div className="xl:hidden ml-auto flex items-center gap-1 shrink-0">
              <ThemeToggle />
              <Link
                href="/messages"
                onClick={handleMessagesToggle}
                aria-label={totalUnread > 0 ? `Messages (${totalUnread} unread)` : 'Messages'}
                className={`relative transition p-2 rounded-xl border shadow-xs ${inMessagesSection ? 'bg-indigo-600 text-white border-indigo-600' : 'text-gray-500 dark:text-slate-400 hover:text-indigo-600 bg-gray-50 dark:bg-slate-950 border-gray-100/80 dark:border-slate-800'}`}
              >
                <MessageCircle className="w-5 h-5" />
                {totalUnread > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-white text-[10px] font-bold leading-none border border-white dark:border-slate-950 shadow-sm">
                    {unreadLabel}
                  </span>
                )}
              </Link>
              <AuthNav variant="bell-only" />
            </div>
          </div>
        </nav>
      </header>
      {/* Spacer to prevent content from going under the fixed navbar */}
      <div className="h-16 md:h-20 w-full shrink-0"></div>

      {/* Mobile Menu Overlay — top aligns with the (responsive) navbar height */}
      <div
        id="mobile-menu"
        className={`xl:hidden fixed inset-x-0 bottom-0 ${scrolled ? 'top-14 md:top-16' : 'top-16 md:top-20'} bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl z-[9998] transition-all duration-300 ease-out transform ${isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'}`}
        aria-hidden={!isOpen}
      >
        <div className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto px-5 pt-5 pb-8 space-y-6">
            {/* Mobile Search */}
            <form onSubmit={(e) => {
              e.preventDefault();
              const query = (e.currentTarget.elements.namedItem('mobilesearch') as HTMLInputElement).value;
              if (query.trim()) {
                router.push(`/?search=${encodeURIComponent(query.trim())}`);
                setIsOpen(false);
              }
            }} role="search" className="relative w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                ref={mobileSearchRef}
                type="search"
                name="mobilesearch"
                placeholder="Search jobs, rooms, listings…"
                aria-label="Search jobs and rooms"
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-sm text-gray-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/80 transition-all font-semibold outline-none"
              />
            </form>

            {/* Primary CTA */}
            <Link
              href="/post"
              onClick={() => setIsOpen(false)}
              className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-5 py-4 rounded-2xl shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2.5 font-black text-base active:scale-[0.98] transition-all"
            >
              <PlusCircle className="w-5 h-5" /> Post New Ad
            </Link>

            {/* Main nav */}
            <nav className="space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 dark:text-slate-500 px-2 mb-2">Browse</p>
              {[
                {
                  href: '/',
                  label: 'Home',
                  icon: HomeIcon,
                  activeBg: 'bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300',
                  iconActive: 'bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300',
                  iconInactive: 'bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-500 dark:text-indigo-400 group-hover:bg-indigo-100/70 dark:group-hover:bg-indigo-900/40'
                },
                {
                  href: '/?type=job',
                  label: 'Jobs',
                  icon: Briefcase,
                  activeBg: 'bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300',
                  iconActive: 'bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300',
                  iconInactive: 'bg-blue-50/50 dark:bg-blue-950/20 text-blue-500 dark:text-blue-400 group-hover:bg-blue-100/70 dark:group-hover:bg-blue-900/40'
                },
                {
                  href: '/?type=room',
                  label: 'Rooms',
                  icon: BedDouble,
                  activeBg: 'bg-teal-50/70 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300',
                  iconActive: 'bg-teal-100 dark:bg-teal-900/60 text-teal-600 dark:text-teal-300',
                  iconInactive: 'bg-teal-50/50 dark:bg-teal-950/20 text-teal-500 dark:text-teal-400 group-hover:bg-teal-100/70 dark:group-hover:bg-teal-900/40'
                },
                {
                  href: '/feed',
                  label: 'Feed',
                  icon: Newspaper,
                  activeBg: 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300',
                  iconActive: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-300',
                  iconInactive: 'bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-500 dark:text-emerald-400 group-hover:bg-emerald-100/70 dark:group-hover:bg-emerald-900/40'
                },
                {
                  href: '/marketplace',
                  label: 'Marketplace',
                  icon: Store,
                  activeBg: 'bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300',
                  iconActive: 'bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-300',
                  iconInactive: 'bg-amber-50/50 dark:bg-amber-950/20 text-amber-500 dark:text-amber-400 group-hover:bg-amber-100/70 dark:group-hover:bg-amber-900/40'
                },
                {
                  href: '/guides',
                  label: 'Guides',
                  icon: BookOpen,
                  activeBg: 'bg-violet-50/70 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300',
                  iconActive: 'bg-violet-100 dark:bg-violet-900/60 text-violet-600 dark:text-violet-300',
                  iconInactive: 'bg-violet-50/50 dark:bg-violet-950/20 text-violet-500 dark:text-violet-400 group-hover:bg-violet-100/70 dark:group-hover:bg-violet-900/40'
                },
                {
                  href: '/messages',
                  label: 'Messages',
                  icon: MessageCircle,
                  activeBg: 'bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300',
                  iconActive: 'bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300',
                  iconInactive: 'bg-rose-50/50 dark:bg-rose-950/20 text-rose-500 dark:text-rose-400 group-hover:bg-rose-100/70 dark:group-hover:bg-rose-900/40'
                },
              ].map(({ href, label, icon: Icon, activeBg, iconActive, iconInactive }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={label}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    onClick={(e) => {
                      if (href === '/messages') { handleMessagesToggle(e); return; }
                      setIsOpen(false);
                      if (pathname === href) {
                        e.preventDefault();
                        safeBack(router, href);
                      }
                    }}
                    className={`group flex items-center gap-3.5 px-4 py-3 rounded-2xl font-bold text-base transition-all ${active ? activeBg : 'text-gray-800 dark:text-slate-200 hover:bg-gray-50/60 dark:hover:bg-slate-900/35 active:bg-gray-100/80 dark:active:bg-slate-800/50'}`}
                  >
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${active ? iconActive : iconInactive}`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="flex-1">{label}</span>
                    <ChevronRight className={`w-4 h-4 transition-all ${active ? 'text-slate-500 dark:text-slate-400 translate-x-0.5' : 'text-gray-300 dark:text-slate-600 group-hover:text-slate-500 dark:group-hover:text-slate-400 group-hover:translate-x-0.5'}`} />
                  </Link>
                );
              })}
            </nav>

            {/* Account */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 dark:text-slate-500 px-2 mb-2">Account</p>
              <div className="bg-gray-50 dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800" onClick={() => setIsOpen(false)}>
                <AuthNav variant="menu-only" />
              </div>
            </div>
          </div>

          <div className="shrink-0 px-5 py-3 border-t border-gray-100 dark:border-slate-800 text-center pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <p className="text-[10px] text-gray-400 dark:text-slate-500 font-black uppercase tracking-[0.25em]">
              SettleAU™ &bull; Australia
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
