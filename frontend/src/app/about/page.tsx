import { 
    Users, 
    Target, 
    Heart, 
    Globe, 
    Shield, 
    Zap, 
    Sparkles, 
    Briefcase, 
    Home, 
    CheckCircle2, 
    Star 
} from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'About Us | SettleAU™',
    description: 'Learn about SettleAU™ — Australia\'s trusted marketplace connecting job seekers, employers, and tenants.',
};

export default function AboutPage() {
    return (
        <main className="min-h-screen bg-gray-50 dark:bg-slate-950 pb-16">
            {/* Hero Section */}
            <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 dark:from-slate-950 dark:via-indigo-950/60 dark:to-slate-950 text-white py-20 md:py-28 px-6 border-b border-slate-200/10 dark:border-slate-800/80">
                {/* Visual grid overlay */}
                <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
                
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
                    {/* Left Column: Heading and Subtitle */}
                    <div className="lg:col-span-7 text-center lg:text-left">
                        <p className="text-indigo-400 dark:text-indigo-300 font-bold text-xs md:text-sm uppercase tracking-widest mb-4">
                            Our Story
                        </p>
                        <h1 className="text-4xl md:text-6xl font-black mb-6 tracking-tight leading-tight">
                            About <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-455 via-purple-400 to-emerald-400 dark:from-indigo-350 dark:via-purple-350 dark:to-emerald-350">SettleAU</span>
                            <span className="align-super text-xs md:text-sm font-semibold text-slate-400 ml-1">™</span>
                        </h1>
                        <p className="text-base md:text-lg text-slate-300 dark:text-slate-400 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-medium">
                            We&apos;re on a mission to simplify the settlement process for newcomers, skilled migrants, international students, and locals. By bridging the gap between housing, opportunities, and community, SettleAU™ makes starting fresh in Australia seamless.
                        </p>
                    </div>

                    {/* Right Column: Floating Mockup Cards Stack (Visible on desktop/tablet) */}
                    <div className="lg:col-span-5 hidden sm:flex justify-center relative min-h-[300px]">
                        {/* Job card mockup */}
                        <div className="absolute top-4 left-6 md:left-12 w-64 bg-white/10 dark:bg-slate-900/70 backdrop-blur-md border border-white/10 dark:border-slate-800 p-5 rounded-2xl shadow-2xl rotate-[-4deg] animate-pulse duration-[4000ms]">
                            <div className="flex justify-between items-start mb-3">
                                <span className="bg-indigo-500/20 text-indigo-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Jobs</span>
                                <div className="flex items-center gap-1 bg-emerald-500/20 text-emerald-350 px-2 py-0.5 rounded-full text-[9px] font-extrabold">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-450" /> Verified
                                </div>
                            </div>
                            <h4 className="text-sm font-black text-white leading-tight">Assistant Property Manager</h4>
                            <p className="text-[11px] text-slate-350 mt-0.5">SettleAU Realty Ltd</p>
                            <div className="flex gap-4 mt-4 text-[10px] text-slate-300 font-semibold">
                                <div className="flex items-center gap-1">
                                    <Briefcase className="w-3 h-3 text-indigo-400" /> Full-time
                                </div>
                                <div className="flex items-center gap-1">
                                    <Globe className="w-3 h-3 text-emerald-400" /> Darwin, NT
                                </div>
                            </div>
                        </div>

                        {/* Room card mockup */}
                        <div className="absolute bottom-4 right-6 md:right-12 w-64 bg-white/15 dark:bg-slate-900/80 backdrop-blur-md border border-white/20 dark:border-slate-750 p-5 rounded-2xl shadow-2xl rotate-[3deg] z-10">
                            <div className="flex justify-between items-start mb-3">
                                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Rooms</span>
                                <div className="flex items-center gap-0.5 text-amber-400">
                                    <Star className="w-3 h-3 fill-amber-400" /> 4.9
                                </div>
                            </div>
                            <h4 className="text-sm font-black text-white leading-tight">Private Room close to CBD</h4>
                            <p className="text-[11px] text-slate-350 mt-0.5">Apt 405, Mitchell Street</p>
                            <div className="flex justify-between items-baseline mt-4">
                                <span className="text-xs font-black text-emerald-300">$320 <span className="text-[9px] font-medium text-slate-350">/ week</span></span>
                                <div className="flex items-center gap-1 text-[10px] text-slate-300 font-semibold">
                                    <Home className="w-3 h-3 text-indigo-400" /> Available Now
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Mission Section */}
            <section className="max-w-7xl mx-auto px-6 py-16 md:py-24">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                    <div>
                        <p className="text-indigo-650 dark:text-indigo-405 font-bold text-xs md:text-sm uppercase tracking-widest mb-3">Our Mission</p>
                        <h2 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-slate-100 mb-6 tracking-tight">Making Settlement Simple</h2>
                        <p className="text-slate-650 dark:text-slate-350 text-base md:text-lg leading-relaxed mb-6 font-medium">
                            SettleAU™ was born from a simple observation: finding a job and a place to live in Australia shouldn&apos;t be this hard. Whether you&apos;re a student arriving for the first time, a skilled migrant starting fresh, or a local looking for new opportunities — our platform brings everything together in one place.
                        </p>
                        <p className="text-slate-650 dark:text-slate-355 text-base md:text-lg leading-relaxed font-medium">
                            We combine modern technology with a human touch, offering verified listings, real-time chat, and a community built on trust and transparency.
                        </p>
                    </div>

                    {/* Interactive Features Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        {[
                            { icon: Target, color: 'indigo', label: 'Precision Matching', desc: 'Smart filters to find exactly what you need.' },
                            { icon: Shield, color: 'emerald', label: 'Verified Listings', desc: 'Trusted sellers and hosts with verification badges.' },
                            { icon: Globe, color: 'cyan', label: 'Location Discovery', desc: 'Find accommodation and jobs near you instantly.' },
                            { icon: Zap, color: 'violet', label: 'Instant Connect', desc: 'Real-time chat with listing owners directly.' },
                        ].map((item, i) => (
                            <div key={i} className="group bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm hover:shadow-md hover:border-indigo-250 dark:hover:border-indigo-500/25 transition-all duration-300">
                                <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-105 shadow-sm ${
                                    item.color === 'indigo' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' :
                                    item.color === 'emerald' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' :
                                    item.color === 'cyan' ? 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400' :
                                    'bg-violet-50 dark:bg-violet-950/40 text-violet-650 dark:text-violet-400'
                                }`}>
                                    <item.icon className="w-5 h-5" />
                                </div>
                                <h3 className="font-extrabold text-gray-900 dark:text-slate-100 mb-1 text-sm md:text-base">{item.label}</h3>
                                <p className="text-slate-500 dark:text-slate-400 text-xs md:text-sm font-medium leading-relaxed">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Values Section */}
            <section className="bg-white dark:bg-slate-900 py-16 md:py-24 border-y border-slate-200/60 dark:border-slate-800/80">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-12 md:mb-16">
                        <p className="text-emerald-600 dark:text-emerald-400 font-bold text-xs md:text-sm uppercase tracking-widest mb-3">Our Values</p>
                        <h2 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-slate-100 tracking-tight">What We Stand For</h2>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[
                            { icon: Heart, color: 'rose', title: 'Community First', desc: 'Every feature we build is designed to strengthen the connections between people in our community.' },
                            { icon: Shield, color: 'indigo', title: 'Trust & Safety', desc: 'Verified profiles, secure messaging, and transparent listings ensure a safe marketplace experience.' },
                            { icon: Users, color: 'emerald', title: 'Inclusivity', desc: 'We welcome everyone — students, migrants, families, and professionals — to find their place in Australia.' },
                        ].map((val, i) => (
                            <div 
                                key={i} 
                                className={`bg-gray-50 dark:bg-slate-950/50 p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 hover:shadow-xl hover:scale-[1.02] transition-all duration-300 flex flex-col items-center text-center ${
                                    val.color === 'rose' ? 'border-t-4 border-t-rose-500' :
                                    val.color === 'indigo' ? 'border-t-4 border-t-indigo-500' :
                                    'border-t-4 border-t-emerald-500'
                                }`}
                            >
                                <div className={`w-14 h-14 mb-6 rounded-2xl flex items-center justify-center shadow-sm ${
                                    val.color === 'rose' ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400' :
                                    val.color === 'indigo' ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' :
                                    'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 dark:text-emerald-400'
                                }`}>
                                    <val.icon className="w-6 h-6" />
                                </div>
                                <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mb-3">{val.title}</h3>
                                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-medium">{val.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Stats Section */}
            <section className="max-w-7xl mx-auto px-6 mt-16 md:mt-24">
                <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 dark:from-slate-900/80 dark:to-slate-950/80 border border-indigo-500/10 dark:border-slate-800/85 rounded-3xl p-10 md:p-16 text-white shadow-2xl relative overflow-hidden">
                    {/* Background grid overlay */}
                    <div className="absolute inset-0 opacity-[0.02] bg-[radial-gradient(circle_at_70%_120%,white_1px,transparent_1px)] bg-[length:16px_16px]" />
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center relative z-10">
                        {[
                            { num: '1,000+', label: 'Active Listings' },
                            { num: '5,000+', label: 'Registered Users' },
                            { num: '50+', label: 'Cities Covered' },
                            { num: '98%', label: 'User Satisfaction' },
                        ].map((stat, i) => (
                            <div key={i}>
                                <p className="text-3xl md:text-5xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-indigo-400">
                                    {stat.num}
                                </p>
                                <p className="text-slate-400 font-bold text-xs md:text-sm uppercase tracking-wider">
                                    {stat.label}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </main>
    );
}
