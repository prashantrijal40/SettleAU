"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { PlusCircle, Menu, X, Download, Shield, Smartphone } from 'lucide-react';
import AuthNav from './AuthNav';
import InstallPWA from './InstallPWA';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile menu automatically when the route changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  return (
    <nav className="bg-white/90 backdrop-blur-md shadow-sm border-b border-gray-200 sticky top-0 z-50 transition-all duration-300">
      <div className="max-w-6xl mx-auto px-4 py-3 sm:py-4 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2.5 text-2xl sm:text-3xl font-black text-indigo-700 tracking-tight z-50 hover:scale-105 transition-transform duration-300">
          <Image src="/logo.png" alt="SettleAU Logo" width={40} height={40} className="object-contain drop-shadow-sm" />
          <span>Settle<span className="text-emerald-500">AU</span><sup className="text-[10px] text-gray-400 font-medium ml-0.5 -top-3">™</sup></span>
        </Link>
        
        {/* Desktop Menu */}
        <div className="hidden md:flex space-x-6 font-semibold text-sm items-center">
          <Link href="/" className="text-gray-600 hover:text-indigo-600 transition-colors">Home</Link>
          <Link href="/about" className="text-gray-600 hover:text-indigo-600 transition-colors">About</Link>
          <Link href="/contact" className="text-gray-600 hover:text-indigo-600 transition-colors">Contact</Link>
          <a href={`${process.env.NEXT_PUBLIC_API_URL}/api/listings/export/`} className="text-gray-600 hover:text-indigo-600 transition-colors flex items-center" download>
             <Download className="w-4 h-4 mr-1.5" /> Export
          </a>
          <div className="flex items-center gap-4 border-l border-gray-200 pl-6">
            <InstallPWA />
            <a href={`${process.env.NEXT_PUBLIC_API_URL}/admin/`} target="_blank" className="text-rose-600 hover:text-rose-800 transition-colors flex items-center bg-rose-50 px-3 py-1.5 rounded-full" rel="noreferrer">
               <Shield className="w-4 h-4 mr-1.5" /> Admin
            </a>
            <Link href="/post" className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-full transition-all shadow-md shadow-emerald-500/30 font-bold flex items-center hover:-translate-y-0.5">
              <PlusCircle className="w-4 h-4 mr-1.5" /> Post Ad
            </Link>
            <AuthNav />
          </div>
        </div>

        {/* Mobile Toggle */}
        <button 
          className="md:hidden z-50 p-2 text-gray-600 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      <div className={`md:hidden absolute w-full bg-white/95 backdrop-blur-xl border-b border-gray-200 transition-all duration-300 ease-in-out ${isOpen ? 'top-full opacity-100 visible shadow-2xl' : 'top-[90%] opacity-0 invisible'} z-40`}>
        <div className="flex flex-col px-6 py-8 space-y-6 text-base font-bold text-gray-700">
          <Link href="/" className="hover:text-indigo-600 transition-colors p-2 rounded-lg hover:bg-indigo-50 flex items-center">Home</Link>
          <Link href="/about" className="hover:text-indigo-600 transition-colors p-2 rounded-lg hover:bg-indigo-50 flex items-center">About Us</Link>
          <Link href="/contact" className="hover:text-indigo-600 transition-colors p-2 rounded-lg hover:bg-indigo-50 flex items-center">Contact</Link>
          <div className="flex items-center justify-start py-2">
            <InstallPWA />
          </div>
          <a href={`${process.env.NEXT_PUBLIC_API_URL}/api/listings/export/`} className="hover:text-indigo-600 transition-colors p-2 rounded-lg hover:bg-indigo-50 flex items-center" download>
             <Download className="w-5 h-5 mr-3" /> Export CSV
          </a>
          <a href={`${process.env.NEXT_PUBLIC_API_URL}/admin/`} target="_blank" className="text-rose-600 hover:text-rose-800 p-2 rounded-lg hover:bg-rose-50 flex items-center" rel="noreferrer">
             <Shield className="w-5 h-5 mr-3" /> Admin Dashboard
          </a>
          
          <div className="pt-6 border-t border-gray-100 flex flex-col space-y-6">
            <Link href="/post" className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-4 rounded-xl shadow-lg shadow-emerald-500/30 text-center font-black flex justify-center items-center text-lg transition-transform active:scale-95">
              <PlusCircle className="w-6 h-6 mr-2" /> Post Ad
            </Link>
            <div className="flex flex-col space-y-4 items-center bg-gray-50 p-6 rounded-xl border border-gray-100">
              <AuthNav />
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
