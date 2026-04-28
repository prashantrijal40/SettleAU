"use client";
import { useState } from 'react';
import Link from 'next/link';
import { PlusCircle, Menu, X } from 'lucide-react';
import AuthNav from './AuthNav';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
        <Link href="/" className="text-2xl font-black text-indigo-700 tracking-tight z-50">
          Room<span className="text-emerald-500">Jobs</span>
        </Link>
        
        {/* Desktop Menu */}
        <div className="hidden md:flex space-x-6 font-medium text-sm items-center">
          <Link href="/" className="text-gray-600 hover:text-indigo-600 transition">Home</Link>
          <a href={`${process.env.NEXT_PUBLIC_API_URL}/api/listings/export/`} className="text-gray-600 hover:text-indigo-600 transition" download>Export CSV</a>
          <a href={`${process.env.NEXT_PUBLIC_API_URL}/admin/`} target="_blank" className="text-rose-600 hover:text-rose-800 transition font-bold" rel="noreferrer">Admin</a>
          <Link href="/post" className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-full transition shadow-md shadow-emerald-500/30 font-bold flex items-center">
            <PlusCircle className="w-4 h-4 mr-1.5" /> Post Ad
          </Link>
          <AuthNav />
        </div>

        {/* Mobile Toggle */}
        <button 
          className="md:hidden z-50 p-2 text-gray-600"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      <div className={`md:hidden absolute w-full bg-white border-b border-gray-200 transition-all duration-300 ease-in-out ${isOpen ? 'top-full opacity-100 visible shadow-xl' : 'top-[90%] opacity-0 invisible'} z-40`}>
        <div className="flex flex-col px-6 py-6 space-y-6 text-base font-medium">
          <Link href="/" onClick={() => setIsOpen(false)} className="text-gray-600 hover:text-indigo-600">Home</Link>
          <a href={`${process.env.NEXT_PUBLIC_API_URL}/api/listings/export/`} onClick={() => setIsOpen(false)} className="text-gray-600 hover:text-indigo-600" download>Export CSV</a>
          <a href={`${process.env.NEXT_PUBLIC_API_URL}/admin/`} target="_blank" onClick={() => setIsOpen(false)} className="text-rose-600 hover:text-rose-800" rel="noreferrer">Admin</a>
          <div className="pt-4 border-t border-gray-100 flex flex-col space-y-4">
            <Link href="/post" onClick={() => setIsOpen(false)} className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-md text-center font-bold flex justify-center items-center">
              <PlusCircle className="w-5 h-5 mr-2" /> Post Ad
            </Link>
            <div className="flex flex-col space-y-4 items-center">
              <AuthNav />
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
