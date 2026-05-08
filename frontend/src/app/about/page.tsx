import { Users, Target, Heart, Globe, Shield, Zap } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'About Us | SettleAU™',
    description: 'Learn about SettleAU™ — Australia\'s trusted marketplace connecting job seekers, employers, and tenants.',
};

export default function AboutPage() {
    return (
        <main className="min-h-screen bg-gray-50 dark:bg-slate-950">
            {/* Hero */}
            <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-700 text-white py-16 md:py-24 px-6">
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_30%_50%,white_1px,transparent_1px)] bg-[length:24px_24px]" />
                <div className="max-w-4xl mx-auto text-center relative z-10">
                    <p className="text-indigo-200 font-bold text-xs md:text-sm uppercase tracking-widest mb-4">Our Story</p>
                    <h1 className="text-4xl md:text-6xl font-black mb-6 tracking-tight leading-tight">
                        About <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-cyan-300">SettleAU™</span>
                    </h1>
                    <p className="text-lg md:text-xl text-indigo-100 max-w-2xl mx-auto leading-relaxed px-4">
                        We&apos;re on a mission to help newcomers and locals settle into Australian life 
                        by connecting them with the right jobs and accommodation.
                    </p>
                </div>
            </section>

            {/* Mission Section */}
            <section className="max-w-6xl mx-auto px-6 py-12 md:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 md:gap-16 items-center">
                    <div>
                        <p className="text-indigo-600 font-bold text-xs md:text-sm uppercase tracking-widest mb-3">Our Mission</p>
                        <h2 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-slate-100 mb-6 tracking-tight">Making Settlement Simple</h2>
                        <p className="text-gray-600 dark:text-slate-300 text-base md:text-lg leading-relaxed mb-6">
                            SettleAU™ was born from a simple observation: finding a job and a place to live 
                            in Australia shouldn&apos;t be this hard. Whether you&apos;re a student arriving for the first 
                            time, a skilled migrant starting fresh, or a local looking for new opportunities — 
                            our platform brings everything together in one place.
                        </p>
                        <p className="text-gray-600 dark:text-slate-300 text-base md:text-lg leading-relaxed">
                            We combine modern technology with a human touch, offering verified listings, 
                            real-time chat, and a community built on trust and transparency.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
                        {[
                            { icon: Target, label: 'Precision Matching', desc: 'Smart filters to find exactly what you need' },
                            { icon: Shield, label: 'Verified Listings', desc: 'Trusted sellers with verification badges' },
                            { icon: Globe, label: 'Location Discovery', desc: 'Find opportunities near you instantly' },
                            { icon: Zap, label: 'Instant Connect', desc: 'Real-time chat with listing owners' },
                        ].map((item, i) => (
                            <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-lg transition-all duration-300">
                                <div className="w-10 h-10 md:w-12 md:h-12 bg-indigo-50 rounded-xl flex items-center justify-center mb-4">
                                    <item.icon className="w-5 h-5 md:w-6 md:h-6 text-indigo-600" />
                                </div>
                                <h3 className="font-bold text-gray-900 dark:text-slate-100 mb-1 text-sm md:text-base">{item.label}</h3>
                                <p className="text-gray-500 dark:text-slate-400 text-xs md:text-sm">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Values */}
            <section className="bg-white dark:bg-slate-900 py-12 md:py-20 border-t border-gray-100 dark:border-slate-800">
                <div className="max-w-6xl mx-auto px-6">
                    <div className="text-center mb-10 md:mb-14">
                        <p className="text-emerald-600 font-bold text-xs md:text-sm uppercase tracking-widest mb-3">Our Values</p>
                        <h2 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-slate-100 tracking-tight">What We Stand For</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                        {[
                            { icon: Heart, color: 'rose', title: 'Community First', desc: 'Every feature we build is designed to strengthen the connections between people in our community.' },
                            { icon: Shield, color: 'indigo', title: 'Trust & Safety', desc: 'Verified profiles, secure messaging, and transparent listings ensure a safe marketplace experience.' },
                            { icon: Users, color: 'emerald', title: 'Inclusivity', desc: 'We welcome everyone — students, migrants, families, and professionals — to find their place in Australia.' },
                        ].map((val, i) => (
                            <div key={i} className="text-center p-6 md:p-8 rounded-2xl border border-gray-100 dark:border-slate-800 hover:border-indigo-100 hover:shadow-xl transition-all duration-300">
                                <div className={`w-14 h-14 md:w-16 md:h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center bg-${val.color}-50`}>
                                    <val.icon className={`w-7 h-7 md:w-8 md:h-8 text-${val.color}-500`} />
                                </div>
                                <h3 className="text-lg md:text-xl font-bold text-gray-900 dark:text-slate-100 mb-3">{val.title}</h3>
                                <p className="text-sm md:text-base text-gray-500 dark:text-slate-400 leading-relaxed">{val.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Stats */}
            <section className="py-12 md:py-20">
                <div className="max-w-6xl mx-auto px-6">
                    <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-3xl p-10 md:p-16 text-white shadow-2xl">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                            {[
                                { num: '1,000+', label: 'Active Listings' },
                                { num: '5,000+', label: 'Registered Users' },
                                { num: '50+', label: 'Cities Covered' },
                                { num: '98%', label: 'User Satisfaction' },
                            ].map((stat, i) => (
                                <div key={i}>
                                    <p className="text-3xl md:text-5xl font-black mb-2">{stat.num}</p>
                                    <p className="text-indigo-200 font-medium text-xs md:text-sm">{stat.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}
