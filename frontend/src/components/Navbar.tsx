"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useScrollLock } from '../hooks/useScrollLock';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { PlusCircle, Menu, X, Home as HomeIcon, ChevronRight, Store, Newspaper, MessageCircle } from 'lucide-react';
import AuthNav from './AuthNav';
import ThemeToggle from './ThemeToggle';

function BrandLogo() {
  return (
    <span className="flex items-center gap-2.5 text-2xl sm:text-3xl font-black text-indigo-700 dark:text-indigo-300 tracking-tight">
      <Image
        src="/logo.png"
        alt="SettleAU Logo"
        width={48}
        height={48}
        className="w-9 h-9 md:w-12 md:h-12 object-contain drop-shadow-sm dark:drop-shadow-[0_0_12px_rgba(99,102,241,0.35)] dark:brightness-110"
        priority
      />
      <span className="relative pr-3">
        Settle<span className="text-emerald-500 dark:text-emerald-400">AU</span>
        <span className="absolute text-[10px] text-gray-400 dark:text-slate-500 font-medium top-[-2px] right-0 select-none">™</span>
      </span>
    </span>
  );
}

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // Close the mobile menu automatically when the route changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Prevent body scroll when menu is open
  useScrollLock(isOpen);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-[9999] w-full">
        <nav className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-sm border-b border-gray-200 dark:border-slate-800 transition-all duration-300 h-16 md:h-20 flex items-center w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex justify-between items-center">
          {/* Left: mobile menu toggle + logo */}
          <div className="flex items-center gap-2">
            <button
              className="md:hidden p-2 -ml-2 text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors flex items-center justify-center"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={isOpen ? "Close menu" : "Open menu"}
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
            </button>
            <Link href="/" className="hover:scale-105 transition-transform duration-300">
              <BrandLogo />
            </Link>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex space-x-2 font-semibold text-sm items-center">
            <Link href="/" className={`px-3.5 py-2 rounded-full font-bold transition-all duration-300 ${pathname === '/' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300' : 'text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-gray-50 dark:hover:bg-slate-800/40'}`}>Home</Link>
            <Link href="/feed" className={`px-3.5 py-2 rounded-full font-bold transition-all duration-300 ${pathname === '/feed' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300' : 'text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-gray-50 dark:hover:bg-slate-800/40'}`}>Feed</Link>
            <Link href="/marketplace" className={`px-3.5 py-2 rounded-full font-bold transition-all duration-300 ${pathname === '/marketplace' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300' : 'text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-gray-50 dark:hover:bg-slate-800/40'}`}>Marketplace</Link>
            <Link 
              href="/messages" 
              onClick={(e) => {
                if (pathname === '/messages') {
                  e.preventDefault();
                  router.back();
                }
              }}
              className={`px-3.5 py-2 rounded-full font-bold transition-all duration-300 flex items-center gap-1.5 ${pathname === '/messages' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300' : 'text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-gray-50 dark:hover:bg-slate-800/40'}`}
            >
              <MessageCircle className="w-4 h-4" /> Messages
            </Link>
            <div className="flex items-center gap-4 border-l border-gray-200 dark:border-slate-700 pl-4 ml-2">
              <ThemeToggle />
              <Link href="/post" className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-5 py-2.5 rounded-full transition-all shadow-md shadow-emerald-500/20 hover:shadow-emerald-500/30 font-bold flex items-center hover:-translate-y-0.5">
                <PlusCircle className="w-4 h-4 mr-1.5" /> Post Ad
              </Link>
              <AuthNav />
            </div>
          </div>

          {/* Right: mobile-only utility icons */}
          <div className="md:hidden flex items-center gap-1">
            <ThemeToggle />
            <Link
              href="/messages"
              onClick={(e) => {
                if (pathname === '/messages') {
                  e.preventDefault();
                  router.back();
                }
              }}
              aria-label="Messages"
              className={`relative transition p-2 rounded-xl border shadow-sm ${pathname === '/messages' ? 'bg-indigo-600 text-white border-indigo-600' : 'text-gray-500 dark:text-slate-400 hover:text-indigo-600 bg-gray-50 dark:bg-slate-950 border-gray-100 dark:border-slate-800'}`}
            >
              <MessageCircle className="w-5 h-5" />
            </Link>
            <AuthNav variant="bell-only" />
          </div>
        </div>
        </nav>
      </header>
      {/* Spacer to prevent content from going under the fixed navbar */}
      <div className="h-16 md:h-20 w-full shrink-0"></div>

      {/* Mobile Menu Overlay — sits below the navbar so the logo never re-renders */}
      <div
        className={`md:hidden fixed top-16 inset-x-0 bottom-0 bg-white/92 dark:bg-slate-950/92 backdrop-blur-lg z-[9998] transition-all duration-300 ease-out transform ${isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'}`}
        aria-hidden={!isOpen}
      >
        <div className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto px-5 pt-5 pb-8 space-y-6">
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
                    key={href}
                    href={href}
                    onClick={(e) => {
                      setIsOpen(false);
                      if (pathname === href) {
                        e.preventDefault();
                        router.back();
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
