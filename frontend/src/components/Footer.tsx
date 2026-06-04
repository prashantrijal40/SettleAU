"use client";
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { MapPin, Mail, ExternalLink, Send, ArrowUpRight } from 'lucide-react';

export default function Footer() {
    const [email, setEmail] = useState('');
    const [subscribed, setSubscribed] = useState(false);
    const pathname = usePathname();

    const isAuthPage = pathname === '/login' || pathname === '/register' || pathname === '/forgot-password' || pathname === '/reset-password';
    if (isAuthPage) return null;

    const handleSubscribe = (e: React.FormEvent) => {
        e.preventDefault();
        if (email.trim()) {
            setSubscribed(true);
            setEmail('');
            setTimeout(() => setSubscribed(false), 5000);
        }
    };

    return (
        <footer className="bg-gray-900 dark:bg-slate-950 text-gray-300 mt-auto relative overflow-hidden border-t border-gray-800/80 dark:border-slate-900/80 transition-colors duration-200">
            {/* Subtle Gradient Glow */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(99,102,241,0.03),transparent_50%)] pointer-events-none" />

            {/* Newsletter Subscription Row */}
            <div className="border-b border-gray-800/60 dark:border-slate-900/60 no-print relative z-10">
                <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col lg:flex-row items-center justify-between gap-6">
                    <div className="max-w-md text-center lg:text-left">
                        <h3 className="text-white font-black text-lg md:text-xl tracking-tight mb-1">
                            Subscribe to Settle<span className="text-emerald-400">AU</span> News
                        </h3>
                        <p className="text-gray-400 text-xs md:text-sm font-medium leading-relaxed">
                            Weekly summaries of the best room listings, job opportunities, and local settlement tips.
                        </p>
                    </div>
                    <form onSubmit={handleSubscribe} className="w-full lg:max-w-md">
                        {subscribed ? (
                            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-4 py-3 rounded-xl text-xs md:text-sm font-bold animate-in fade-in zoom-in-95 duration-200">
                                <span>🎉</span>
                                Thank you! You have successfully subscribed to SettleAU news.
                            </div>
                        ) : (
                            <div className="flex gap-2">
                                <input
                                    type="email"
                                    required
                                    placeholder="Enter your email address"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-gray-800/40 dark:bg-slate-900/45 border border-gray-700/50 dark:border-slate-800/80 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 rounded-xl py-3 px-4 text-xs md:text-sm text-white placeholder:text-gray-500 font-medium transition-all"
                                />
                                <button
                                    type="submit"
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-5 rounded-xl text-xs md:text-sm transition-all shadow-md hover:shadow-lg flex items-center gap-1.5 shrink-0 cursor-pointer"
                                >
                                    Subscribe
                                    <Send className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}
                    </form>
                </div>
            </div>

            {/* Main Footer */}
            <div className="max-w-7xl mx-auto px-6 py-16 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
                    {/* Brand Column */}
                    <div className="lg:col-span-1">
                        <Link href="/" className="flex items-center gap-2.5 text-2xl font-black text-white tracking-tight mb-4 hover:opacity-90 transition-opacity">
                            <Image src="/logo.png" alt="SettleAU Logo" width={40} height={40} className="w-10 h-10 object-contain drop-shadow-md dark:drop-shadow-[0_0_12px_rgba(99,102,241,0.35)] dark:brightness-110" />
                            <span className="relative pr-2.5">
                                Settle<span className="text-emerald-400">AU</span>
                                <span className="absolute text-[9px] text-gray-400 font-medium top-[-1px] right-0 select-none">™</span>
                            </span>
                        </Link>
                        <p className="text-gray-400 text-sm leading-relaxed mb-6">
                            Australia&apos;s trusted platform for finding jobs and rooms.
                            Connecting people with opportunities, one listing at a time.
                        </p>
                        <div className="flex space-x-4">
                            <a href="#" className="w-9 h-9 bg-gray-800 dark:bg-slate-900 hover:bg-[#1877F2] hover:shadow-md hover:shadow-[#1877F2]/20 rounded-lg flex items-center justify-center transition-all duration-300 hover:-translate-y-1" aria-label="Facebook">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                            </a>
                            <a href="#" className="w-9 h-9 bg-gray-800 dark:bg-slate-900 hover:bg-gradient-to-tr hover:from-[#f9ce34] hover:via-[#ee2a7b] hover:to-[#6228d7] hover:shadow-md hover:shadow-pink-500/20 rounded-lg flex items-center justify-center transition-all duration-300 hover:-translate-y-1" aria-label="Instagram">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" /></svg>
                            </a>
                            <a href="#" className="w-9 h-9 bg-gray-800 dark:bg-slate-900 hover:bg-black dark:hover:bg-slate-800 hover:shadow-md hover:shadow-black/20 rounded-lg flex items-center justify-center transition-all duration-300 hover:-translate-y-1" aria-label="Twitter/X">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                            </a>
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-5">Quick Links</h3>
                        <ul className="space-y-3">
                            <li><Link href="/" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">Home</span></Link></li>
                            <li><Link href="/post" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">Post an Ad</span></Link></li>
                            <li><Link href="/feed" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">Feed</span></Link></li>
                            <li><Link href="/marketplace" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">Marketplace</span></Link></li>
                            <li><Link href="/guides" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">Guides</span></Link></li>
                            <li><Link href="/dashboard" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">Dashboard</span></Link></li>
                        </ul>
                    </div>

                    {/* Company */}
                    <div>
                        <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-5">Company</h3>
                        <ul className="space-y-3">
                            <li><Link href="/about" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">About Us</span></Link></li>
                            <li><Link href="/contact" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">Contact</span></Link></li>
                            <li><Link href="/privacy" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">Privacy Policy</span></Link></li>
                            <li><Link href="/terms" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">Terms of Service</span></Link></li>
                            <li><Link href="/help" className="text-gray-400 hover:text-white transition-colors text-sm flex items-center group"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-3 opacity-0 group-hover:opacity-100 transition-opacity"></span><span className="group-hover:translate-x-0.5 transition-transform duration-200">Help Center</span></Link></li>
                        </ul>
                    </div>

                    {/* Contact Info */}
                    <div>
                        <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-5">Get in Touch</h3>
                        <ul className="space-y-4">
                            <li className="flex items-start gap-3 text-sm">
                                <MapPin className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                                <span className="text-gray-400">Darwin, Northern Territory<br />Australia</span>
                            </li>
                            <li className="flex items-center gap-3 text-sm">
                                <Mail className="w-4 h-4 text-indigo-400 shrink-0" />
                                <a href="mailto:info@settleau.com" className="text-gray-400 hover:text-white transition-colors">info@settleau.com</a>
                            </li>
                            <li className="flex items-center gap-3 text-sm">
                                <Mail className="w-4 h-4 text-indigo-400 shrink-0" />
                                <a href="mailto:safety@settleau.com" className="text-gray-400 hover:text-white transition-colors">safety@settleau.com</a>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="border-t border-gray-800/80 dark:border-slate-900 relative z-10">
                <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-6 text-center sm:text-left">
                        <p className="text-gray-500 text-sm font-medium">
                            © {new Date().getFullYear()} SettleAU™ Digital. All Rights Reserved.
                        </p>
                        <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            <span>All Systems Operational</span>
                        </div>
                    </div>
                    <div className="flex items-center space-x-6 text-sm">
                        <Link href="/privacy" className="text-gray-500 hover:text-white transition-colors">Privacy</Link>
                        <Link href="/terms" className="text-gray-500 hover:text-white transition-colors">Terms</Link>
                        <Link href="/help" className="text-gray-500 hover:text-white transition-colors">Support</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
