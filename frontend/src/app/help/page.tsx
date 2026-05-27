"use client";
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
    Search, 
    ChevronDown, 
    ChevronUp, 
    User, 
    FileText, 
    ShieldAlert, 
    MessageCircle, 
    HelpCircle, 
    Mail, 
    ArrowRight,
    Sparkles
} from 'lucide-react';

interface FAQItem {
    id: string;
    category: string;
    question: string;
    answer: string;
}

const FAQ_CATEGORIES = [
    { id: 'all', name: 'All FAQs', icon: HelpCircle },
    { id: 'account', name: 'Account & Verification', icon: User },
    { id: 'listings', name: 'Listings & Ads', icon: FileText },
    { id: 'safety', name: 'Safety & Trust', icon: ShieldAlert },
    { id: 'messaging', name: 'Chats & Notifications', icon: MessageCircle },
];

const FAQS: FAQItem[] = [
    {
        id: 'verify-profile',
        category: 'account',
        question: 'How do I verify my profile?',
        answer: 'To verify your profile and earn a verification checkmark, log in and navigate to your Profile Dashboard. Go to the "Settings" tab and fill out the verification section. Our team will review your application within 24-48 hours. Verification builds community trust and increases response rates.'
    },
    {
        id: 'platform-fees',
        category: 'account',
        question: 'Is SettleAU™ free to use?',
        answer: 'Yes! SettleAU™ is completely free for job seekers and prospective tenants. You can search, view detailed listings, send messages, and apply without any charges. Landlords and employers can also create and publish standard job or room advertisements at no cost.'
    },
    {
        id: 'create-ad',
        category: 'listings',
        question: 'How do I post a room or a job advertisement?',
        answer: 'Click the "Post an Ad" button in the navigation bar. You will be prompted to select either a "Job Listing" or "Accommodation/Room Listing". Fill in the title, description, category details, price/wage, location, and upload clear photos. Once submitted, your ad goes live instantly.'
    },
    {
        id: 'manage-applications',
        category: 'listings',
        question: 'How do I track and manage applicants for my ads?',
        answer: 'Go to your Profile Dashboard and select the "Applicants" tab. This dashboard lists all applications submitted for your postings. You can view their profiles, download resumes/cover letters, update their application status (Approved, Pending, or Rejected), and initiate a direct chat with them.'
    },
    {
        id: 'avoid-scams',
        category: 'safety',
        question: 'How can I stay safe and avoid scams on the platform?',
        answer: 'We recommend checking if a listing owner has a verified checkmark on their profile. Always communicate through SettleAU™\'s secure chat. Never share sensitive bank details or transfer money/deposits before inspecting a property or verifying the authenticity of an employment offer in person.'
    },
    {
        id: 'report-listing',
        category: 'safety',
        question: 'What should I do if I find a suspicious listing?',
        answer: 'If you encounter a suspicious post, scam, or offensive user, please report them immediately. You can click on the contact link below or email us at safety@settleau.com. Include the URL of the listing or the user\'s display name so our safety team can investigate and take swift action.'
    },
    {
        id: 'chat-offline',
        category: 'messaging',
        question: 'How does real-time chat work?',
        answer: 'When you click the "Chat" button on any listing, it opens a secure, direct workspace message with the poster. You can access all active conversations via the "Messages" icon in the navbar. Chats are updated in real-time. If you are offline, notifications will alert you to unread messages.'
    },
    {
        id: 'email-notifications',
        category: 'messaging',
        question: 'Why am I not receiving notifications or emails?',
        answer: 'Please verify that notifications are enabled in your browser, and check your email spam/junk/promotions folders for emails from SettleAU™. You can also customize your notification preferences by navigating to your Profile Dashboard and clicking the "Settings" tab.'
    }
];

export default function HelpPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);

    const toggleFAQ = (id: string) => {
        setExpandedFAQ(expandedFAQ === id ? null : id);
    };

    const filteredFAQs = useMemo(() => {
        return FAQS.filter(faq => {
            const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
            const matchesSearch = faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                  faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCategory && matchesSearch;
        });
    }, [searchQuery, selectedCategory]);

    return (
        <main className="min-h-screen bg-gray-50 dark:bg-slate-950 pb-16">
            {/* Hero Section */}
            <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white py-16 md:py-24 px-6">
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_50%_120%,white_1px,transparent_1px)] bg-[length:20px_20px]" />
                <div className="max-w-4xl mx-auto text-center relative z-10">
                    <p className="text-indigo-200 font-bold text-xs md:text-sm uppercase tracking-widest mb-4">
                        Support Center
                    </p>
                    <h1 className="text-4xl md:text-5xl font-black mb-6 tracking-tight leading-tight">
                        How can we help you?
                    </h1>
                    <p className="text-base md:text-lg text-indigo-100 max-w-xl mx-auto leading-relaxed mb-8">
                        Search our knowledge base for instant answers or explore categories below.
                    </p>

                    {/* Search Bar */}
                    <div className="max-w-xl mx-auto relative group">
                        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-500 transition-colors">
                            <Search className="w-5 h-5 stroke-[2.5]" />
                        </div>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value);
                                setExpandedFAQ(null); // Close open accordions on search
                            }}
                            placeholder="Search keywords (e.g. verify, room, scam)..."
                            className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur text-gray-900 dark:text-slate-100 border border-transparent focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/20 shadow-xl focus:shadow-indigo-500/10 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base outline-none font-medium transition-all"
                        />
                    </div>
                </div>
            </section>

            {/* Category Filter Tabs */}
            <section className="max-w-7xl mx-auto px-6 mt-8 md:mt-12">
                <div className="flex flex-wrap items-center justify-center gap-2.5 pb-4 border-b border-slate-200/60 dark:border-slate-800/80">
                    {FAQ_CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        const isSelected = selectedCategory === cat.id;
                        return (
                            <button
                                key={cat.id}
                                onClick={() => {
                                    setSelectedCategory(cat.id);
                                    setExpandedFAQ(null); // Close open accordions
                                }}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-bold border transition-all duration-200 ${
                                    isSelected 
                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/10 scale-[1.02]' 
                                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                                }`}
                            >
                                <Icon className="w-4 h-4 shrink-0" />
                                {cat.name}
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* FAQ Accordions */}
            <section className="max-w-3xl mx-auto px-6 mt-10 md:mt-14">
                {filteredFAQs.length === 0 ? (
                    <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/85 p-8 shadow-sm">
                        <HelpCircle className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-4 stroke-[1.5]" />
                        <h3 className="font-bold text-gray-900 dark:text-slate-100 text-lg mb-1">No results found</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                            We couldn&apos;t find any FAQs matching &quot;{searchQuery}&quot;. Try using different terms or browse another category.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredFAQs.map((faq) => {
                            const isExpanded = expandedFAQ === faq.id;
                            return (
                                <div 
                                    key={faq.id}
                                    className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
                                >
                                    <button
                                        onClick={() => toggleFAQ(faq.id)}
                                        className="w-full flex items-center justify-between text-left p-5 md:p-6 gap-4 font-bold text-gray-900 dark:text-slate-100 focus:outline-none"
                                    >
                                        <span className="text-sm md:text-base leading-snug">{faq.question}</span>
                                        <div className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                                            isExpanded 
                                                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' 
                                                : 'bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500'
                                        }`}>
                                            {isExpanded ? (
                                                <ChevronUp className="w-4 h-4" />
                                            ) : (
                                                <ChevronDown className="w-4 h-4" />
                                            )}
                                        </div>
                                    </button>
                                    
                                    {/* Animated Accordion Content */}
                                    <div className={`transition-all duration-200 ease-in-out ${
                                        isExpanded ? 'max-h-[500px] opacity-100 border-t border-slate-100 dark:border-slate-800/50' : 'max-h-0 opacity-0 pointer-events-none'
                                    }`}>
                                        <div className="p-5 md:p-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                                            {faq.answer}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Support Callout Section */}
            <section className="max-w-4xl mx-auto px-6 mt-16 md:mt-24">
                <div className="bg-gradient-to-br from-indigo-50/70 to-violet-50/40 dark:from-slate-900/60 dark:to-slate-950/45 border border-indigo-100/70 dark:border-slate-800/80 p-8 md:p-12 rounded-3xl text-center shadow-sm">
                    <h2 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 mb-3 tracking-tight">
                        Still need assistance?
                    </h2>
                    <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed mb-6 font-medium">
                        If you can&apos;t find the answer you need in our FAQs, please send a message to our friendly customer support team.
                    </p>
                    <Link 
                        href="/contact?type=support"
                        className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black px-6 py-3.5 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-[0.98] text-sm"
                    >
                        <Mail className="w-4 h-4" />
                        Contact Support
                        <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    </Link>
                </div>
            </section>
        </main>
    );
}
