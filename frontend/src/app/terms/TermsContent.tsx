"use client";
import { useState, useEffect, useRef } from 'react';
import { Scale, Search, Printer, ShieldAlert, BadgeCheck, FileText, HelpCircle, Eye, ShieldCheck, Mail, ArrowUpRight } from 'lucide-react';

const SECTIONS = [
    {
        id: 'acceptance',
        title: '1. Acceptance of Terms',
        icon: Scale,
        tldr: 'By accessing SettleAU, you agree to these legal rules. If you do not agree, please do not use the platform.',
        content: `Welcome to SettleAU™ (“the Platform”, “we”, “us”, or “our”). SettleAU™ is a marketplace and community platform connecting individuals looking for accommodation, employment, and local advice in Australia. By accessing, browsing, registering, or using our website, mobile application, or services, you agree to comply with and be bound by these Terms of Service (“Terms”) and our Privacy Policy. If you do not agree to these Terms, you must immediately cease using the Platform. SettleAU™ reserves the right to modify these Terms at any time. We will notify users of major changes by updating the 'Last Updated' date at the top of this page. Your continued use of the Platform after any amendments constitutes acceptance of the new Terms.`
    },
    {
        id: 'eligibility',
        title: '2. Eligibility & Account Security',
        icon: ShieldCheck,
        tldr: 'You must be at least 18 years old, provide real registration information, and maintain only one account. Enable 2FA for safety.',
        content: `To register for an account or use SettleAU™, you must be at least 18 years of age and possess the legal authority to enter into a binding agreement. You agree to provide accurate, current, and complete information during the registration process and to keep your profile updated. You may not register or maintain more than one (1) active user account. You are solely responsible for safeguarding your login credentials (username, password, and session tokens) and for any actions taken under your account. SettleAU™ provides optional Two-Factor Authentication (2FA) utilizing Time-based One-Time Passwords (TOTP). We strongly encourage all users to enable 2FA through their account settings. You must notify SettleAU™ immediately at safety@settleau.com if you suspect unauthorized access or any security breach.`
    },
    {
        id: 'listings',
        title: '3. Listing Guidelines & Compliance',
        icon: FileText,
        tldr: 'Be honest and accurate when listing jobs or rooms. Fake listings, wage underpayment, and discrimination are strictly prohibited.',
        content: `SettleAU™ allows users to post job listings and accommodation/room listings. By posting, you warrant that all listing descriptions, prices, photos, and requirements are truthful, accurate, and up-to-date. You agree that:
- Employment listings must comply with the Fair Work Act 2009 (Cth) and pay at least the legal Australian award rates or minimum wage. Underpaying workers or posting illegal unpaid trials is strictly prohibited.
- Rental and room listings must comply with relevant state/territory residential tenancy acts, including the Residential Tenancies Act (NT) for the Northern Territory.
- All listings must be free of discrimination based on race, gender, religion, age, disability, sexual orientation, or nationality, in accordance with the Fair Work Ombudsman and Fair Trading guidelines.
- You will not list items, properties, or jobs that you do not own, control, or have legal authority to advertise.`
    },
    {
        id: 'safety',
        title: '4. User Verification & Safety',
        icon: BadgeCheck,
        tldr: 'Verification badges promote trust but do not guarantee safety. Always verify listings in person and do not send money blindly.',
        content: `SettleAU™ may offer user verification badges (e.g. for verified contact emails, phone numbers, or identity). Verification is intended to promote trust within the community but does not guarantee the absolute safety, character, or identity of any user. SettleAU™ does not inspect rooms, verify employer backgrounds, or perform physical checks. Users must exercise caution, verify listings in person, and conduct due diligence before signing contracts or transferring funds. SettleAU™ is not responsible for any fraud, scams, or losses resulting from failure to verify listing details independently.`
    },
    {
        id: 'prohibited',
        title: '5. Prohibited Activities',
        icon: ShieldAlert,
        tldr: 'Do not scam, phish, harvest data, spam, or abuse other users. Any malicious activity will result in an immediate permanent ban.',
        content: `You agree not to engage in any of the following prohibited behaviors:
- Scams, fraudulent schemes, phishing, or identity theft.
- Posting misleading, deceptive, or bait-and-switch advertisements.
- Scraping, harvesting, or collecting platform data without our written consent.
- Transmitting spam, chain letters, or malicious software (viruses, trojans, bots).
- Harassing, threatening, or abusing other users or SettleAU™ staff.
- Intercepting, tampering with, or attempting to exploit WebSocket connections or API endpoints.
- Any actions that disrupt the integrity, performance, or security of the Platform.`
    },
    {
        id: 'payments',
        title: '6. Fees & Direct Transactions',
        icon: Eye,
        tldr: 'SettleAU is a directory, not a payment handler. Lease agreements and transactions are directly between users at their own risk.',
        content: `SettleAU™ is currently a listing directory. We do not act as an escrow agent, broker, or payment processor. Any lease agreements, employment contracts, or financial transactions (bond money, rent payments, wages) are conducted directly between the users. SettleAU™ is not a party to these transactions and has no control over, nor liability for, payments, refunds, or performance of contract terms. Never send money or bank details to anyone you have not met in person and verified.`
    },
    {
        id: 'ip',
        title: '7. Intellectual Property & License',
        icon: Scale,
        tldr: 'You own your uploaded content, but grant us a license to show it. Our brand name, code, logo, and design belong to us.',
        content: `All intellectual property rights on the SettleAU™ Platform, including but not limited to software code, design layouts, graphics, database structures, copy, and the SettleAU™ trademark/logo, are the exclusive property of SettleAU™ Digital. When you upload photos or descriptions, you retain ownership of your content but grant SettleAU™ a non-exclusive, worldwide, royalty-free, perpetual, transferable license to display, host, and distribute your content across the Platform for operational, marketing, and promotional purposes.`
    },
    {
        id: 'liability',
        title: '8. Disclaimers & Limitation of Liability',
        icon: ShieldAlert,
        tldr: 'SettleAU is provided "as-is". We are not liable for tenancy disputes, unpaid wages, security breaches, or platform downtime.',
        content: `SettleAU™ is provided on an 'as-is' and 'as-available' basis without warranties of any kind, either express or implied. We do not inspect rooms, verify employer backgrounds, or guarantee the quality or safety of listings. SettleAU™ shall not be liable for any direct, indirect, incidental, special, or consequential damages arising from:
- User disputes, rental contract breaches, or unpaid wages.
- Inaccuracies, errors, or omissions in listings.
- Unauthorized access, security breaches, or data loss.
- Platform downtime or network errors.`
    },
    {
        id: 'termination',
        title: '9. Account Termination',
        icon: ShieldAlert,
        tldr: 'We can suspend or terminate your account at any time if you break these rules or engage in fraudulent activities.',
        content: `We reserve the right, in our sole discretion and without prior notice, to suspend, restrict, or permanently terminate your account and delete your listings if you violate these Terms, engage in suspicious or fraudulent activities, or cause harm to our community. If your account is terminated, your license to use the Platform ceases immediately.`
    },
    {
        id: 'governing-law',
        title: '10. Governing Law & Jurisdiction',
        icon: Scale,
        tldr: 'These terms are governed by the laws of the Northern Territory, Australia. Any disputes will be handled in Darwin/NT courts.',
        content: `These Terms of Service are governed by and construed in accordance with the laws of the Northern Territory, Australia. Any legal action, suit, or proceeding arising out of or relating to these Terms must be instituted in the courts of the Northern Territory, and you irrevocably submit to the jurisdiction of such courts.`
    },
    {
        id: 'contact',
        title: '11. Contact Information',
        icon: Mail,
        tldr: 'Contact SettleAU support or legal inquiries at info@settleau.com.',
        content: `If you have questions, feedback, or need to report a violation of these Terms (such as underpaid wages or fake room listings), please contact the SettleAU™ Support and Legal Department via email at info@settleau.com.`
    }
];

export default function TermsContent() {
    const [activeId, setActiveId] = useState('acceptance');
    const [searchQuery, setSearchQuery] = useState('');
    const observer = useRef<IntersectionObserver | null>(null);

    useEffect(() => {
        // Setup Intersection Observer for Scroll-Spy
        const handleIntersect = (entries: IntersectionObserverEntry[]) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    setActiveId(entry.target.id);
                }
            });
        };

        observer.current = new IntersectionObserver(handleIntersect, {
            rootMargin: '-20% 0px -60% 0px',
        });

        SECTIONS.forEach((section) => {
            const el = document.getElementById(section.id);
            if (el) observer.current?.observe(el);
        });

        return () => {
            observer.current?.disconnect();
        };
    }, []);

    const handleScrollTo = (id: string) => {
        const el = document.getElementById(id);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setActiveId(id);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const highlightText = (text: string, query: string) => {
        if (!query.trim()) return text;
        const escaped = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(`(${escaped})`, 'gi');
        const parts = text.split(regex);
        return (
            <>
                {parts.map((part, i) =>
                    regex.test(part) ? (
                        <mark key={i} className="bg-amber-200 text-amber-950 dark:bg-amber-500/40 dark:text-amber-100 rounded px-0.5 font-bold transition-all">
                            {part}
                        </mark>
                    ) : (
                        part
                    )
                )}
            </>
        );
    };

    // Filter sections for search highlight scrolling
    const filteredSections = SECTIONS.filter(
        (s) =>
            s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.tldr.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <main className="min-h-screen bg-gray-50 dark:bg-slate-950 font-sans antialiased text-gray-700 dark:text-slate-300">
            {/* Custom Print Stylesheet Injection */}
            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    body {
                        background: white !important;
                        color: black !important;
                        font-size: 12pt !important;
                    }
                    main {
                        background: white !important;
                        padding: 0 !important;
                    }
                    .no-print {
                        display: none !important;
                    }
                    .print-full {
                        width: 100% !important;
                        max-width: 100% !important;
                        box-shadow: none !important;
                        border: none !important;
                        padding: 0 !important;
                        margin: 0 !important;
                    }
                    .print-section {
                        page-break-inside: avoid !important;
                        border-bottom: 1px solid #e2e8f0 !important;
                        padding-bottom: 2rem !important;
                        margin-bottom: 2rem !important;
                    }
                    h1, h2, h3 {
                        page-break-after: avoid !important;
                        color: black !important;
                    }
                }
            `}} />

            {/* Header Hero Section */}
            <section className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white py-14 md:py-24 px-6 relative overflow-hidden border-b border-indigo-900/20 no-print">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent pointer-events-none" />
                <div className="max-w-6xl mx-auto text-center relative z-10">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 mb-4 uppercase tracking-widest">
                        Legal Agreement
                    </span>
                    <h1 className="text-4xl md:text-6xl font-black mb-6 tracking-tight bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                        Terms of Service
                    </h1>
                    <p className="max-w-2xl mx-auto text-sm md:text-base text-slate-400 font-medium leading-relaxed">
                        Please read these Terms of Service carefully before using SettleAU™ services. These rules govern your access to the platform and describe your rights and responsibilities.
                    </p>
                    <div className="flex items-center justify-center gap-4 text-xs font-bold text-slate-500 mt-6 flex-wrap">
                        <span>Last Updated: May 27, 2026</span>
                        <span>•</span>
                        <span>Version 2.0 (Redesigned)</span>
                    </div>
                </div>
            </section>

            {/* Controls Bar */}
            <section className="max-w-6xl mx-auto px-4 md:px-6 -mt-8 relative z-20 no-print">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800/80 shadow-xl p-4 md:p-6 flex flex-col md:flex-row items-center justify-between gap-4">
                    {/* Search Field */}
                    <div className="relative w-full md:max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search legal clauses (e.g. 'refunds', '2FA')..."
                            className="w-full pl-11 pr-4 py-2.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm font-bold text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/60 transition-all"
                        />
                        {searchQuery && (
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                                {filteredSections.length} found
                            </span>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3 w-full md:w-auto shrink-0 justify-end">
                        <button
                            onClick={handlePrint}
                            className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-800 transition active:scale-98 shadow-sm cursor-pointer"
                        >
                            <Printer className="w-4 h-4" />
                            Print Terms
                        </button>
                    </div>
                </div>
            </section>

            {/* Main Content Layout */}
            <section className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12">
                    {/* Left Sticky Sidebar (Navigation) */}
                    <aside className="lg:col-span-4 lg:block sticky top-28 self-start h-[calc(100vh-10rem)] overflow-y-auto no-print hidden pr-2">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100/80 dark:border-slate-800/80 p-5 shadow-sm space-y-4">
                            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 px-1">
                                Document Outline
                            </h3>
                            <nav className="space-y-1 flex flex-col">
                                {SECTIONS.map((section) => {
                                    const active = activeId === section.id;
                                    const Icon = section.icon;
                                    return (
                                        <button
                                            key={section.id}
                                            onClick={() => handleScrollTo(section.id)}
                                            className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-black text-left transition-all cursor-pointer ${
                                                active
                                                    ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shadow-sm border border-indigo-100 dark:border-indigo-500/20'
                                                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 border border-transparent'
                                            }`}
                                        >
                                            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-500 dark:text-indigo-400' : 'text-slate-400'}`} />
                                            <span className="truncate">{section.title}</span>
                                            {active && (
                                                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r bg-indigo-500 dark:bg-indigo-400" />
                                            )}
                                        </button>
                                    );
                                })}
                            </nav>
                        </div>
                    </aside>

                    {/* Right Scrollable Terms Content */}
                    <article className="lg:col-span-8 lg:max-w-none print-full">
                        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100/90 dark:border-slate-800/80 shadow-md p-6 md:p-12 space-y-12 md:space-y-16 print-full">
                            
                            {searchQuery.trim() && filteredSections.length === 0 && (
                                <div className="text-center py-10 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                                    <HelpCircle className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                                    <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">No matching clauses found</h4>
                                    <p className="text-xs text-slate-500 mt-1">Try using a different keyword or check your spelling.</p>
                                </div>
                            )}

                            {SECTIONS.map((section, idx) => {
                                const Icon = section.icon;
                                const isVisible = !searchQuery.trim() || 
                                    section.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                    section.content.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                    section.tldr.toLowerCase().includes(searchQuery.toLowerCase());

                                if (!isVisible) return null;

                                return (
                                    <section
                                        key={section.id}
                                        id={section.id}
                                        className="space-y-4 md:space-y-5 scroll-mt-24 print-section animate-in fade-in slide-in-from-top-1 duration-200"
                                    >
                                        {/* Title */}
                                        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-3">
                                            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                                <Icon className="w-4.5 h-4.5" />
                                            </div>
                                            <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                                {highlightText(section.title, searchQuery)}
                                            </h2>
                                        </div>

                                        {/* TL;DR Plain English Callout */}
                                        <div className="bg-slate-50/80 dark:bg-slate-950/40 rounded-xl p-4 border border-slate-200/60 dark:border-slate-800/80 flex items-start gap-3 shadow-inner no-print">
                                            <span className="text-base leading-none">💡</span>
                                            <div className="space-y-0.5">
                                                <h4 className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                                                    Quick Summary (Plain English)
                                                </h4>
                                                <p className="text-xs font-semibold text-slate-600 dark:text-slate-200 leading-relaxed italic">
                                                    {highlightText(section.tldr, searchQuery)}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Full Legal Text */}
                                        <div className="text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line font-medium pr-1">
                                            {highlightText(section.content, searchQuery)}
                                        </div>
                                    </section>
                                );
                            })}
                        </div>
                    </article>
                </div>
            </section>
        </main>
    );
}
