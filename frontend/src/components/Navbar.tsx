"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { PlusCircle, Menu, X, Download, Shield, Home as HomeIcon, Info, Phone, ChevronRight } from 'lucide-react';
import AuthNav from './AuthNav';
import InstallPWA from './InstallPWA';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const pathname = usePathname();

  // Close the mobile menu automatically when the route changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Check if the logged-in user is an admin/staff
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => setIsAdmin(!!data.is_staff))
        .catch(() => setIsAdmin(false));
    } else {
      setIsAdmin(false);
    }
  }, [pathname]);

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  return (
    <>
      <nav className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-sm border-b border-gray-200 dark:border-slate-800 sticky top-0 z-[9999] transition-all duration-300 h-16 md:h-20 flex items-center">
        <div className="max-w-6xl mx-auto px-4 w-full flex justify-between items-center">
          <Link href="/" className="flex items-center gap-2.5 text-2xl sm:text-3xl font-black text-indigo-700 dark:text-indigo-300 tracking-tight z-[110] hover:scale-105 transition-transform duration-300">
            <Image src="/logo.png" alt="SettleAU Logo" width={40} height={40} className="w-8 h-8 md:w-10 md:h-10 object-contain drop-shadow-sm" />
            <span>Settle<span className="text-emerald-500 dark:text-emerald-400">AU</span><sup className="text-[10px] text-gray-400 dark:text-slate-500 font-medium ml-0.5 -top-3">™</sup></span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex space-x-6 font-semibold text-sm items-center">
            <Link href="/" className={`transition-colors ${pathname === '/' ? 'text-indigo-600 dark:text-indigo-300' : 'text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300'}`}>Home</Link>
            <Link href="/about" className={`transition-colors ${pathname === '/about' ? 'text-indigo-600 dark:text-indigo-300' : 'text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300'}`}>About</Link>
            <Link href="/contact" className={`transition-colors ${pathname === '/contact' ? 'text-indigo-600 dark:text-indigo-300' : 'text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300'}`}>Contact</Link>
            <a href={`${process.env.NEXT_PUBLIC_API_URL}/api/listings/export/`} className="text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors flex items-center" download>
               <Download className="w-4 h-4 mr-1.5" /> Export
            </a>
            <div className="flex items-center gap-4 border-l border-gray-200 dark:border-slate-700 pl-6">
              <ThemeToggle />
              <InstallPWA />
              {isAdmin && (
                <a href={`${process.env.NEXT_PUBLIC_API_URL}/admin/`} target="_blank" className="text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-300 transition-colors flex items-center bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 rounded-full" rel="noreferrer">
                   <Shield className="w-4 h-4 mr-1.5" /> Admin
                </a>
              )}
              <Link href="/post" className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-full transition-all shadow-md shadow-emerald-500/30 font-bold flex items-center hover:-translate-y-0.5">
                <PlusCircle className="w-4 h-4 mr-1.5" /> Post Ad
              </Link>
              <AuthNav />
            </div>
          </div>

          {/* Mobile Toggle & Notifications */}
          <div className="md:hidden flex items-center gap-1">
            <ThemeToggle />
            <AuthNav variant="bell-only" />
            <button
              className="z-[110] p-3 -mr-2 text-gray-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition-all flex items-center justify-center"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={isOpen ? "Close menu" : "Open menu"}
            >
              {isOpen ? <X className="w-8 h-8" /> : <Menu className="w-8 h-8" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <div
        className={`md:hidden fixed inset-0 bg-white dark:bg-slate-950 z-[10000] transition-all duration-300 ease-out ${isOpen ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0 pointer-events-none'}`}
      >
        <div className="flex flex-col h-[100dvh] max-h-[100dvh]">
          {/* Sticky Header */}
          <div className="shrink-0 px-5 py-3 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-950">
            <Link
              href="/"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2 text-xl font-black text-indigo-700 dark:text-indigo-300 tracking-tight"
            >
              <Image src="/logo.png" alt="SettleAU Logo" width={32} height={32} className="w-8 h-8 object-contain drop-shadow-sm" />
              <span>Settle<span className="text-emerald-500 dark:text-emerald-400">AU</span></span>
            </Link>
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Close menu"
              className="p-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700 active:scale-95 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable body */}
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
                { href: '/', label: 'Home', icon: HomeIcon },
                { href: '/about', label: 'About', icon: Info },
                { href: '/contact', label: 'Contact', icon: Phone },
              ].map(({ href, label, icon: Icon }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setIsOpen(false)}
                    className={`group flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold text-base transition-all ${active ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300' : 'text-gray-800 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-900 active:bg-gray-100 dark:active:bg-slate-800'}`}
                  >
                    <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>
                      <Icon className="w-[18px] h-[18px]" />
                    </span>
                    <span className="flex-1">{label}</span>
                    <ChevronRight className={`w-4 h-4 ${active ? 'text-indigo-500 dark:text-indigo-300' : 'text-gray-300 dark:text-slate-600'} group-active:translate-x-0.5 transition-transform`} />
                  </Link>
                );
              })}
            </nav>

            {/* Tools row */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 dark:text-slate-500 px-2 mb-2">Tools</p>
              <div className={`grid gap-3 ${isAdmin ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <a
                  href={`${process.env.NEXT_PUBLIC_API_URL}/api/listings/export/`}
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-3.5 rounded-2xl bg-gray-50 dark:bg-slate-900 flex items-center gap-3 text-sm font-bold text-gray-700 dark:text-slate-200 border border-gray-100 dark:border-slate-800 active:scale-[0.98] transition-transform"
                  download
                >
                  <span className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                    <Download className="w-4 h-4" />
                  </span>
                  Export CSV
                </a>
                {isAdmin && (
                  <a
                    href={`${process.env.NEXT_PUBLIC_API_URL}/admin/`}
                    target="_blank"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 flex items-center gap-3 text-sm font-bold text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50 active:scale-[0.98] transition-transform"
                    rel="noreferrer"
                  >
                    <span className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center shrink-0">
                      <Shield className="w-4 h-4" />
                    </span>
                    Admin
                  </a>
                )}
              </div>
            </div>

            {/* Account */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 dark:text-slate-500 px-2 mb-2">Account</p>
              <div className="bg-gray-50 dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800" onClick={() => setIsOpen(false)}>
                <AuthNav variant="menu-only" />
              </div>
            </div>

            {/* Preferences row */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 dark:text-slate-500 px-2 mb-2">Preferences</p>
              <div className="flex items-center justify-between bg-gray-50 dark:bg-slate-900 px-4 py-3 rounded-2xl border border-gray-100 dark:border-slate-800 gap-3">
                <ThemeToggle variant="pill" />
                <InstallPWA />
              </div>
            </div>
          </div>

          {/* Footer */}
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
