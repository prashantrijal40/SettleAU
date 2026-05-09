"use client";
import Link from 'next/link';
import { Store, Sparkles, ArrowLeft, Bell } from 'lucide-react';

export default function MarketplaceComingSoon() {
    return (
        <div className="min-h-[80vh] bg-gradient-to-b from-gray-50 to-white dark:from-slate-950 dark:to-slate-900 flex items-center justify-center px-4 py-12">
            <div className="max-w-xl w-full">
                <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 p-8 md:p-12 text-center relative overflow-hidden">
                    {/* Decorative gradient blob */}
                    <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-gradient-to-br from-indigo-200/50 to-purple-200/50 dark:from-indigo-500/10 dark:to-purple-500/10 blur-3xl pointer-events-none" />

                    <div className="relative">
                        <div className="inline-flex items-center justify-center w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-900/40 mb-6">
                            <Store className="w-10 h-10 md:w-12 md:h-12" />
                        </div>

                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] md:text-xs font-black uppercase tracking-widest mb-4">
                            <Sparkles className="w-3.5 h-3.5" /> Coming Soon
                        </span>

                        <h1 className="text-3xl md:text-5xl font-black text-gray-900 dark:text-slate-100 tracking-tight mb-3">
                            Marketplace
                        </h1>

                        <p className="text-sm md:text-base text-gray-500 dark:text-slate-400 font-medium leading-relaxed max-w-md mx-auto mb-8">
                            We're building a place to buy, sell, and swap goods alongside SettleAU's jobs and rooms. We'll launch this soon — stay tuned.
                        </p>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                            <Link
                                href="/"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-500/20 active:scale-[0.98]"
                            >
                                <ArrowLeft className="w-4 h-4" /> Back to home
                            </Link>
                            <Link
                                href="/contact"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/30 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-colors active:scale-[0.98]"
                            >
                                <Bell className="w-4 h-4" /> Notify me
                            </Link>
                        </div>
                    </div>
                </div>

                <p className="text-center text-[11px] text-gray-400 dark:text-slate-500 mt-6 font-medium">
                    SettleAU™ &bull; Australia
                </p>
            </div>
        </div>
    );
}
