"use client";
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
    Mail,
    MapPin,
    Send,
    CheckCircle2,
    MessageSquare,
    User,
    Tag,
    Copy,
    Check,
    ChevronDown,
    Loader2,
    Sparkles,
    ShieldAlert
} from 'lucide-react';
import axios from 'axios';
import { useToast } from '../../context/ToastContext';

function ContactContent() {
    const searchParams = useSearchParams();
    const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [copiedEmail, setCopiedEmail] = useState(false);
    const [copiedSafety, setCopiedSafety] = useState(false);
    const { showToast } = useToast();

    const subjectLabels: { [key: string]: string } = {
        'general': 'General Inquiry',
        'support': 'Support Inquiry',
        'bug': 'Report a Bug / Feedback',
        'listings': 'Advertising & Listings',
        'other': 'Other Inquiry'
    };

    useEffect(() => {
        const type = searchParams.get('type');
        if (type === 'support') {
            setFormData(prev => ({ ...prev, subject: 'support' }));
        } else if (type === 'inquiry') {
            setFormData(prev => ({ ...prev, subject: 'general' }));
        }
    }, [searchParams]);

    const handleCopy = (text: string, type: 'info' | 'safety') => {
        navigator.clipboard.writeText(text);
        showToast(`${type === 'info' ? 'Info email address' : 'Safety email address'} copied to clipboard!`, 'success');
        if (type === 'info') {
            setCopiedEmail(true);
            setTimeout(() => setCopiedEmail(false), 2000);
        } else {
            setCopiedSafety(true);
            setTimeout(() => setCopiedSafety(false), 2000);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.subject) {
            showToast("Please select an inquiry type.", "error");
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                ...formData,
                subject: subjectLabels[formData.subject] || formData.subject
            };
            const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/contact/`, payload);
            if (res.status === 200) {
                setSubmitted(true);
                setFormData({ name: '', email: '', subject: '', message: '' });
            }
        } catch (err) {
            console.error("Error sending message:", err);
            showToast("Failed to send message. Please try again later.", "error");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen bg-gray-50 dark:bg-slate-950 pb-16">
            {/* Hero Section */}
            <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 dark:from-slate-950 dark:via-indigo-950/60 dark:to-slate-950 text-white py-16 md:py-24 px-6 border-b border-slate-200/10 dark:border-slate-800/80">
                <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
                <div className="max-w-4xl mx-auto text-center relative z-10">
                    <p className="text-indigo-400 dark:text-indigo-300 font-bold text-xs md:text-sm uppercase tracking-widest mb-4">
                        Get In Touch
                    </p>
                    <h1 className="text-4xl md:text-5xl font-black mb-6 tracking-tight leading-tight">
                        Contact <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400 dark:from-indigo-350 dark:via-purple-350 dark:to-emerald-350">Us</span>
                    </h1>
                    <p className="text-base md:text-lg text-slate-350 dark:text-slate-400 max-w-xl mx-auto leading-relaxed px-4 font-medium">
                        Have a question, feedback, or need support? Drop us a line and our team will get back to you shortly.
                    </p>
                </div>
            </section>

            <section className="max-w-7xl mx-auto px-6 py-12 md:py-16">
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 md:gap-12 items-start">
                    {/* Left Column: Contact Cards */}
                    <div className="lg:col-span-2 space-y-5 md:space-y-6">
                        <div className="px-2">
                            <h2 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 mb-1 tracking-tight">Direct Channels</h2>
                            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium">Reach out directly via email or visit our office.</p>
                        </div>

                        {/* Email Card */}
                        <div className="group relative bg-white dark:bg-slate-900 p-6 md:p-8 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm hover:shadow-md hover:border-indigo-250 dark:hover:border-indigo-500/30 transition-all duration-300">
                            <div className="flex justify-between items-start mb-5">
                                <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 rounded-xl flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                                    <Mail className="w-5 h-5" />
                                </div>
                                <button
                                    onClick={() => handleCopy('info@settleau.com', 'info')}
                                    className="text-slate-400 hover:text-indigo-650 dark:text-slate-500 dark:hover:text-indigo-400 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                                    title="Copy to clipboard"
                                >
                                    {copiedEmail ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                                </button>
                            </div>
                            <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base md:text-lg mb-1">Email Us</h3>
                            <p className="text-slate-550 dark:text-slate-400 text-xs md:text-sm mb-4 font-medium">For general and support inquiries.</p>
                            <a href="mailto:info@settleau.com" className="text-indigo-600 dark:text-indigo-400 font-bold text-sm md:text-base hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors">
                                info@settleau.com
                            </a>
                        </div>

                        {/* Trust & Safety Card */}
                        <div className="group relative bg-white dark:bg-slate-900 p-6 md:p-8 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm hover:shadow-md hover:border-rose-250 dark:hover:border-rose-500/30 transition-all duration-300">
                            <div className="flex justify-between items-start mb-5">
                                <div className="w-11 h-11 bg-rose-50 dark:bg-rose-950/40 text-rose-650 dark:text-rose-450 rounded-xl flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                                    <ShieldAlert className="w-5 h-5" />
                                </div>
                                <button
                                    onClick={() => handleCopy('safety@settleau.com', 'safety')}
                                    className="text-slate-400 hover:text-rose-650 dark:text-slate-500 dark:hover:text-rose-450 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                                    title="Copy to clipboard"
                                >
                                    {copiedSafety ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                                </button>
                            </div>
                            <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base md:text-lg mb-1">Trust & Safety</h3>
                            <p className="text-slate-550 dark:text-slate-400 text-xs md:text-sm mb-4 font-medium">Report scams, fraud, underpayment, or abuse.</p>
                            <a href="mailto:safety@settleau.com" className="text-rose-600 dark:text-rose-400 font-bold text-sm md:text-base hover:text-rose-700 dark:hover:text-rose-350 transition-colors">
                                safety@settleau.com
                            </a>
                        </div>

                        {/* Visit Card */}
                        <div className="group relative bg-white dark:bg-slate-900 p-6 md:p-8 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm hover:shadow-md hover:border-purple-250 dark:hover:border-purple-500/30 transition-all duration-300">
                            <div className="w-11 h-11 bg-purple-50 dark:bg-purple-950/40 text-purple-650 dark:text-purple-400 rounded-xl flex items-center justify-center mb-5 shadow-sm group-hover:scale-105 transition-transform">
                                <MapPin className="w-5 h-5" />
                            </div>
                            <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base md:text-lg mb-1">Visit Us</h3>
                            <p className="text-slate-550 dark:text-slate-400 text-xs md:text-sm font-medium">
                                Darwin, Northern Territory<br />Australia 0800
                            </p>
                        </div>
                    </div>

                    {/* Right Column: Contact Form */}
                    <div className="lg:col-span-3">
                        {submitted ? (
                            <div className="bg-white dark:bg-slate-900 p-8 md:p-12 rounded-3xl border border-emerald-100/50 dark:border-emerald-950/20 shadow-lg text-center flex flex-col items-center justify-center min-h-[460px] animate-in zoom-in-95 duration-200">
                                <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/45 rounded-2xl flex items-center justify-center mb-6 text-emerald-600 dark:text-emerald-450 shadow-sm border border-emerald-100/50 dark:border-emerald-900/10">
                                    <CheckCircle2 className="w-10 h-10 animate-bounce" />
                                </div>
                                <h2 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-slate-100 mb-3 tracking-tight">Message Sent!</h2>
                                <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed mb-8 font-medium text-sm md:text-base">
                                    Thank you for reaching out. We have received your message and our team will get back to you within 24 hours.
                                </p>
                                <button
                                    onClick={() => setSubmitted(false)}
                                    className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl transition-all shadow-md hover:shadow-lg active:scale-[0.97] text-sm cursor-pointer"
                                >
                                    Send Another Message
                                </button>
                            </div>
                        ) : (
                            <div className="bg-white dark:bg-slate-900 p-6 md:p-10 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 rounded-xl flex items-center justify-center shadow-sm">
                                        <MessageSquare className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight">Send a Message</h2>
                                        <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-medium">Fill out the form below and we&apos;ll get right back to you.</p>
                                    </div>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                        <div>
                                            <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Your Name</label>
                                            <div className="relative group">
                                                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-500 transition-colors">
                                                    <User className="w-4 h-4 stroke-[2]" />
                                                </div>
                                                <input
                                                    type="text"
                                                    required
                                                    value={formData.name}
                                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                                    placeholder="John Doe"
                                                    maxLength={200}
                                                    className="w-full pl-11 pr-4 py-3.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 rounded-xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 text-sm text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-all outline-none"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Email Address</label>
                                            <div className="relative group">
                                                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-500 transition-colors">
                                                    <Mail className="w-4 h-4 stroke-[2]" />
                                                </div>
                                                <input
                                                    type="email"
                                                    required
                                                    value={formData.email}
                                                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                                                    placeholder="john@example.com"
                                                    className="w-full pl-11 pr-4 py-3.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 rounded-xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 text-sm text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-all outline-none"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Subject</label>
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-500 transition-colors">
                                                <Tag className="w-4 h-4 stroke-[2]" />
                                            </div>
                                            <select
                                                required
                                                value={formData.subject}
                                                onChange={e => setFormData({ ...formData, subject: e.target.value })}
                                                className={`w-full pl-11 pr-10 py-3.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 rounded-xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 text-sm font-medium transition-all outline-none appearance-none cursor-pointer ${
                                                    formData.subject 
                                                        ? 'text-gray-900 dark:text-slate-100' 
                                                        : 'text-gray-400 dark:text-slate-500'
                                                }`}
                                            >
                                                <option value="" className="text-gray-400 dark:text-slate-500 dark:bg-slate-950" disabled>Select inquiry type...</option>
                                                <option value="general" className="text-gray-900 dark:text-slate-100 dark:bg-slate-950">General Inquiry</option>
                                                <option value="support" className="text-gray-900 dark:text-slate-100 dark:bg-slate-950">Help & Support</option>
                                                <option value="bug" className="text-gray-900 dark:text-slate-100 dark:bg-slate-950">Report a Bug / Feedback</option>
                                                <option value="listings" className="text-gray-900 dark:text-slate-100 dark:bg-slate-950">Advertising & Listings</option>
                                                <option value="other" className="text-gray-900 dark:text-slate-100 dark:bg-slate-950">Other</option>
                                            </select>
                                            <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-indigo-500 transition-colors">
                                                <ChevronDown className="w-4 h-4" />
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Message</label>
                                        <div className="relative group">
                                            <div className="absolute top-4 left-4 pointer-events-none text-slate-400 group-focus-within:text-indigo-500 transition-colors">
                                                <MessageSquare className="w-4 h-4 stroke-[2]" />
                                            </div>
                                            <textarea
                                                required
                                                rows={6}
                                                value={formData.message}
                                                onChange={e => {
                                                    if (e.target.value.length <= 1000) {
                                                        setFormData({ ...formData, message: e.target.value });
                                                    }
                                                }}
                                                placeholder="Tell us more about your inquiry..."
                                                className="w-full pl-11 pr-4 py-3.5 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 rounded-xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 text-sm text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-all outline-none resize-none"
                                            />
                                        </div>
                                        <div className="flex justify-between items-center mt-2 px-1">
                                            <span className="text-[10px] text-gray-450 dark:text-slate-500 font-bold uppercase tracking-wider">
                                                Max 1000 characters
                                            </span>
                                            <span className={`text-xs font-bold transition-colors ${formData.message.length > 900
                                                ? 'text-rose-500 animate-pulse'
                                                : 'text-slate-400 dark:text-slate-500'
                                                }`}>
                                                {formData.message.length} / 1000
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="w-full bg-indigo-600 hover:bg-indigo-750 disabled:bg-indigo-500/50 text-white font-black py-4 px-6 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-[0.98] flex items-center justify-center group text-sm md:text-base cursor-pointer"
                                    >
                                        {submitting ? (
                                            <>
                                                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                                Sending Message...
                                            </>
                                        ) : (
                                            <>
                                                Send Message
                                                <Send className="w-4 h-4 md:w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                                            </>
                                        )}
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </main>
    );
}

export default function ContactPage() {
    return (
        <Suspense fallback={
            <main className="min-h-screen bg-gray-50 dark:bg-slate-950 flex items-center justify-center">
                <div className="text-center font-bold text-gray-500 dark:text-slate-400">Loading contact form...</div>
            </main>
        }>
            <ContactContent />
        </Suspense>
    );
}
