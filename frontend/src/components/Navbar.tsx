"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { PlusCircle, Menu, X, Download, Shield } from 'lucide-react';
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

      {/* Mobile Menu Overlay - Moved outside nav to ensure correct layering */}
      <div className={`md:hidden fixed inset-0 bg-white dark:bg-slate-950 z-[10000] transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${isOpen ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'}`}>
        <div className="flex flex-col h-full pt-6 overflow-y-auto px-6 pb-10">
          {/* Menu Header with Back Button */}
          <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-100 dark:border-slate-800">
             <button
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 text-gray-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 font-bold transition-colors"
             >
                <X className="w-6 h-6" />
                <span>Back</span>
             </button>
             <div className="text-[10px] font-black uppercase tracking-widest text-gray-300 dark:text-slate-600">Menu Navigation</div>
          </div>

          <div className="flex flex-col space-y-4">
            <Link
              href="/"
              onClick={() => setIsOpen(false)}
              className={`p-4 rounded-2xl flex items-center text-xl font-black transition-all ${pathname === '/' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-sm' : 'text-gray-800 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-900'}`}
            >
              Home
            </Link>
            <Link
              href="/about"
              onClick={() => setIsOpen(false)}
              className={`p-4 rounded-2xl flex items-center text-xl font-black transition-all ${pathname === '/about' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-sm' : 'text-gray-800 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-900'}`}
            >
              About
            </Link>
            <Link
              href="/contact"
              onClick={() => setIsOpen(false)}
              className={`p-4 rounded-2xl flex items-center text-xl font-black transition-all ${pathname === '/contact' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-sm' : 'text-gray-800 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-900'}`}
            >
              Contact
            </Link>

            <div className="grid grid-cols-2 gap-4 py-6">
              <a
                href={`${process.env.NEXT_PUBLIC_API_URL}/api/listings/export/`}
                onClick={() => setIsOpen(false)}
                className="p-5 rounded-3xl bg-gray-50 dark:bg-slate-900 flex flex-col items-center justify-center text-xs font-bold text-indigo-600 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/50 shadow-sm active:scale-95 transition-transform"
                download
              >
                 <Download className="w-7 h-7 mb-2" /> Export CSV
              </a>
              {isAdmin && (
                <a
                  href={`${process.env.NEXT_PUBLIC_API_URL}/admin/`}
                  target="_blank"
                  onClick={() => setIsOpen(false)}
                  className="p-5 rounded-3xl bg-rose-50 dark:bg-rose-950/30 flex flex-col items-center justify-center text-xs font-bold border border-rose-100 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 shadow-sm active:scale-95 transition-transform"
                  rel="noreferrer"
                >
                   <Shield className="w-7 h-7 mb-2" /> Admin
                </a>
              )}
            </div>

            <div className="flex flex-col space-y-6 pt-6 border-t border-gray-100 dark:border-slate-800">
              <Link
                href="/post"
                onClick={() => setIsOpen(false)}
                className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-6 py-5 rounded-3xl shadow-xl shadow-indigo-500/20 text-center font-black flex justify-center items-center text-2xl active:scale-95 transition-all"
              >
                <PlusCircle className="w-7 h-7 mr-3" /> Post Ad
              </Link>

              <div className="bg-gray-50/80 dark:bg-slate-900/80 p-8 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-inner">
                <p className="text-[11px] text-gray-400 dark:text-slate-500 uppercase tracking-[0.25em] font-black mb-6 text-center">Account & Security</p>
                <div onClick={() => setIsOpen(false)}>
                  <AuthNav variant="menu-only" />
                </div>
              </div>

              <div className="flex flex-col items-center pt-6 gap-4">
                <ThemeToggle variant="pill" />
                <InstallPWA />
              </div>

              <div className="text-center pt-12">
                 <p className="text-[10px] text-gray-300 dark:text-slate-600 font-black uppercase tracking-[0.3em]">
                   SettleAU™ &bull; Australia
                 </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
