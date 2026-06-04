"use client";
import { useState, useEffect, useRef } from 'react';
import { Eye, Activity, Cookie, Share2, Lock, UserCheck, FileText, Mail, Search, Printer, ArrowUpRight, HelpCircle, Megaphone } from 'lucide-react';

const SECTIONS = [
    {
        id: 'collection',
        title: '1. Information We Collect',
        icon: Eye,
        tldr: 'We collect basic account info (email, name), listings you post, usage metadata, and optionally location details to show nearby listings.',
        content: `We collect personal information that you voluntarily provide when creating an account, posting listings, or communicating with other users. This includes:
        
        • Account Credentials: Valid email address, name/display name, and cryptographically hashed passwords.
        • Profile Information: Optional profile descriptions, avatar links, and communication preferences.
        • Listing Details: Accommodation parameters (rent price, photos, address, rules) and job requirements (pay rate, duties, hours) to display in search indexes.
        • Chat & Messaging Data: Communication exchanges sent via SettleAU™ messaging are stored securely to enable real-time delivery and protect against spam/fraud.
        • Geolocation Coordinates: With your explicit browser consent, we process approximate geolocation data to display listings near your area.
        • Technical Log Data: IP addresses, browser types, session activity, click events, and device identifiers to identify bugs and block malicious traffic.`
    },
    {
        id: 'usage',
        title: '2. How We Use Your Information',
        icon: Activity,
        tldr: 'Your data is used to run the SettleAU marketplace, connect you with listings, improve our user interface, and maintain platform security.',
        content: `SettleAU™ Digital uses the collected information for the following primary business operations:
        
        • Service Delivery: Rendering the marketplace feed, enabling real-time chat updates, and managing applicant submissions.
        • Personalization: Suggesting relevant housing and job opportunities in your region.
        • Trust & Safety: Monitoring user accounts for duplicate listings, wage underpayment reports, and fraudulent/bot activity.
        • Communication: Sending critical transactional notifications (such as password resets, security warnings) and responding to support queries.
        • Compliance: Fulfilling obligations under the Australian Consumer Law, state tenancy laws, and other regulatory frameworks.`
    },
    {
        id: 'cookies',
        title: '3. Cookies & Local Storage',
        icon: Cookie,
        tldr: 'We use essential cookies to keep you logged in and localStorage to save your post composer drafts so you never lose your progress.',
        content: `We use standard web technologies to support core user-experience features:
        
        • Session Cookies: Temporary session identifiers that authenticate your login credentials as you navigate between pages.
        • Local Storage (localStorage): We store your active post composer draft directly in your browser's local cache. If your tab closes or refreshes, your text is restored.
        • Performance Analytics: Anonymous logs that measure page load times and navigation flows to help us optimize server resources.
        • Control: You can adjust your browser settings to reject cookies or clear local storage, but doing so will log you out of your account on refresh and clear saved post drafts.`
    },
    {
        id: 'advertising',
        title: '4. Advertising & Third-Party Cookies',
        icon: Megaphone,
        tldr: 'We show ads via Google AdSense to keep SettleAU free. Google and its partners use cookies to serve ads — you can turn off personalised ads anytime in your Google Ad Settings.',
        content: `To keep SettleAU™ free to use, we display advertising served by Google AdSense, a third-party advertising service operated by Google LLC.

        • Third-Party Vendors: Third-party vendors, including Google, use cookies to serve ads based on your prior visits to SettleAU™ and to other websites across the internet.
        • Advertising Cookies: Google's use of advertising cookies enables it and its partners to serve ads to you based on your visit to SettleAU™ and/or other sites on the internet.
        • Opt Out of Personalised Ads: You can opt out of personalised advertising by visiting Google Ads Settings at https://www.google.com/settings/ads. You can also opt out of a third-party vendor's use of cookies for personalised advertising at https://www.aboutads.info.
        • EU/UK & Consent: Where required by law, advertising is subject to a consent prompt, and you can manage or withdraw your choices at any time.
        • Learn More: For how Google uses information from sites that use its services, see https://policies.google.com/technologies/partner-sites.
        • Protected Data: We never share your account credentials, private chat messages, or sensitive personal information with advertisers.`
    },
    {
        id: 'sharing',
        title: '5. Information Sharing & Disclosures',
        icon: Share2,
        tldr: 'We never sell your data. We only share details with infrastructure providers (like secure databases or SMTP mail servers) or when required by law.',
        content: `We respect your privacy and protect it with strict sharing limits:
        
        • No Commercial Selling: We strictly do not sell, rent, or trade your personal information to marketing firms or third-party ad networks.
        • Operations & Providers: Data is hosted on secure cloud infrastructure and processed via transactional email relays (such as SendGrid and Brevo) to deliver messages.
        • Legal Obligation: We may disclose account details to law enforcement or government authorities if required by the Privacy Act 1988 (Cth) or standard legal warrants.
        • Public Data: Any information you write in a listing post (including photos, titles, and price) becomes public. Chat history is private and only visible to the participants.`
    },
    {
        id: 'security',
        title: '6. Data Security & Storage',
        icon: Lock,
        tldr: 'Your data is secured using HTTPS, cryptographically hashed passwords, and private chat databases. We do not inspect messages.',
        content: `We implement industry-grade technical safeguards to keep your data safe:
        
        • Encryption in Transit: All network connections use Secure Sockets Layer/Transport Layer Security (HTTPS/WSS) to prevent eavesdropping.
        • Password Security: Passwords are encrypted using secure cryptographic hashing algorithms before being stored. Staff cannot read your password.
        • Chat Security: Private messages are secured via authentication filters. Conversations are completely private and only readable by the sender and recipient.
        • Account Safety: We offer optional Two-Factor Authentication (2FA) for admin and user profiles. We strongly recommend enabling it in your account settings.`
    },
    {
        id: 'rights',
        title: '7. Your Rights & Choices',
        icon: UserCheck,
        tldr: 'You have complete control. You can update your profile, export your listings, or permanently delete your account at any time.',
        content: `In accordance with the Australian Privacy Principles (APPs), you hold the following rights:
        
        • Access & Rectification: You can view, review, and modify your profile details and listings directly from your Account Dashboard.
        • Right to Erasure: You can request complete account deletion. Deletion permanently scrubs your email, listings, and application history from our active databases.
        • Data Portability: You can request a summary of the personal information stored in your account.
        • Opt-Out: You can unsubscribe from non-essential notification emails at any time by clicking the unsubscribe link.`
    },
    {
        id: 'changes',
        title: '8. Policy Updates',
        icon: FileText,
        tldr: 'We will update this policy occasionally and post the date here. Continuing to use SettleAU means you agree to the new version.',
        content: `SettleAU™ reserves the right to modify this Privacy Policy as our features evolve:
        
        • Date Updates: If we make changes, we will update the 'Last Updated' date at the top of this document.
        • Major Updates: For changes that affect your privacy rights, we will post alerts on the platform dashboard or send email notifications.
        • Review: We encourage users to check this page periodically to stay informed about how we safeguard their data.`
    },
    {
        id: 'contact',
        title: '9. Contact Privacy Office',
        icon: Mail,
        tldr: 'For privacy questions, data deletions, or complaints, email us at safety@settleau.com or info@settleau.com.',
        content: `If you have questions about this Privacy Policy, need to report a privacy concern, or wish to exercise your data rights, please contact our Legal and Compliance Office:
        
        • General Privacy Inquiries: info@settleau.com
        • Trust, Safety & Abuse Reports: safety@settleau.com
        • Jurisdiction: Darwin, Northern Territory, Australia.`
    }
];

export default function PrivacyContent() {
    const [activeId, setActiveId] = useState('collection');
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
                        Data Protection
                    </span>
                    <h1 className="text-4xl md:text-6xl font-black mb-6 tracking-tight bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                        Privacy Policy
                    </h1>
                    <p className="max-w-2xl mx-auto text-sm md:text-base text-slate-400 font-medium leading-relaxed">
                        Your privacy matters to us. This Privacy Policy details how SettleAU™ Digital collects, uses, and safeguards your personal data under the Privacy Act 1988 (Cth).
                    </p>
                    <div className="flex items-center justify-center gap-4 text-xs font-bold text-slate-500 mt-6 flex-wrap">
                        <span className="bg-slate-800/50 text-slate-400 px-3 py-1.5 rounded-md border border-slate-700/50">
                            Last updated: April 30, 2026
                        </span>
                        <span className="bg-emerald-500/10 text-emerald-400 px-3 py-1.5 rounded-md border border-emerald-500/20">
                            Compliance: APP Aligned
                        </span>
                    </div>
                </div>
            </section>

            {/* Toolbar section: Search & Actions */}
            <section className="sticky top-14 z-30 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-100 dark:border-slate-900 py-3.5 px-4 md:px-6 shadow-sm no-print transition-colors duration-200">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                    {/* Search Field */}
                    <div className="relative w-full sm:max-w-md">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 dark:text-slate-500 pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Search privacy terms (e.g. security, cookies)..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 text-xs md:text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/80 transition-all font-medium"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
                            >
                                Clear
                            </button>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 justify-end">
                        <button
                            onClick={handlePrint}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-all shadow-xs cursor-pointer w-full sm:w-auto"
                        >
                            <Printer className="w-4 h-4" />
                            Print Policy (PDF)
                        </button>
                        <a
                            href="/contact"
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 transition-all cursor-pointer w-full sm:w-auto"
                        >
                            Contact Legal
                            <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                    </div>
                </div>
            </section>

            {/* Content Body Layout */}
            <section className="max-w-6xl mx-auto px-4 md:px-6 py-10 md:py-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Sticky Sidebar Navigation */}
                    <aside className="lg:col-span-4 sticky top-36 hidden lg:block no-print">
                        <div className="bg-white dark:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-900 p-5 space-y-2 shadow-xs transition-colors duration-200">
                            <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-3 mb-3">
                                POLICY SECTIONS
                            </h3>
                            <nav className="space-y-1">
                                {SECTIONS.map((section) => {
                                    const Icon = section.icon;
                                    const isActive = activeId === section.id;
                                    return (
                                        <button
                                            key={section.id}
                                            onClick={() => handleScrollTo(section.id)}
                                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-xs font-semibold transition-all ${
                                                isActive
                                                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10 font-bold scale-[1.02]'
                                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-950 dark:hover:text-slate-200'
                                            }`}
                                        >
                                            <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`} />
                                            <span className="truncate">{section.title}</span>
                                        </button>
                                    );
                                })}
                            </nav>
                        </div>
                    </aside>

                    {/* Legal Content Block */}
                    <article className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-900/60 rounded-3xl p-6 md:p-12 shadow-xs transition-colors duration-200 print-full">
                        {/* Empty Search Result Fallback */}
                        {filteredSections.length === 0 && (
                            <div className="text-center py-16 px-4">
                                <HelpCircle className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-4 animate-bounce" />
                                <h3 className="text-base font-bold text-slate-800 dark:text-slate-300 mb-1">No matches found</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-500 max-w-sm mx-auto">
                                    We couldn't find any policy matches for "{searchQuery}". Try using broader terms like "cookies", "security", or "rights".
                                </p>
                            </div>
                        )}

                        <div className="space-y-12 md:space-y-16">
                            {filteredSections.map((section) => {
                                const Icon = section.icon;
                                return (
                                    <section
                                        key={section.id}
                                        id={section.id}
                                        className="space-y-4 md:space-y-5 scroll-mt-28 print-section animate-in fade-in slide-in-from-top-1 duration-200"
                                    >
                                        {/* Title */}
                                        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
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
