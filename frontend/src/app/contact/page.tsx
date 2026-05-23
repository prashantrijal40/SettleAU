"use client";
import { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle2, MessageSquare } from 'lucide-react';
import axios from 'axios';
import { useToast } from '../../context/ToastContext';

export default function ContactPage() {
    const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
    const [submitted, setSubmitted] = useState(false);
    const { showToast } = useToast();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/contact/`, formData);
            if (res.status === 200) {
                setSubmitted(true);
                setFormData({ name: '', email: '', subject: '', message: '' });
                setTimeout(() => setSubmitted(false), 5000);
            }
        } catch (err) {
            console.error("Error sending message:", err);
            showToast("Failed to send message. Please try again later.", "error");
        }
    };

    return (
        <main className="min-h-screen bg-gray-50 dark:bg-slate-950">
            {/* Hero */}
            <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 text-white py-16 md:py-24 px-6">
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_70%_50%,white_1px,transparent_1px)] bg-[length:24px_24px]" />
                <div className="max-w-4xl mx-auto text-center relative z-10">
                    <p className="text-emerald-200 font-bold text-xs md:text-sm uppercase tracking-widest mb-4">Get in Touch</p>
                    <h1 className="text-4xl md:text-6xl font-black mb-6 tracking-tight leading-tight">
                        Contact <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-amber-200">Us</span>
                    </h1>
                    <p className="text-lg md:text-xl text-emerald-100 max-w-2xl mx-auto leading-relaxed px-4">
                        Have a question, feedback, or need support? We&apos;d love to hear from you.
                    </p>
                </div>
            </section>

            <section className="max-w-7xl mx-auto px-6 py-12 md:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 md:gap-12">
                    {/* Contact Info Cards */}
                    <div className="lg:col-span-2 space-y-4 md:space-y-6">
                        <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-lg transition-all duration-300">
                            <div className="w-10 h-10 md:w-12 md:h-12 bg-indigo-50 rounded-xl flex items-center justify-center mb-4 md:mb-5">
                                <Mail className="w-5 h-5 md:w-6 md:h-6 text-indigo-600" />
                            </div>
                            <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base md:text-lg mb-2">Email Us</h3>
                            <p className="text-gray-500 dark:text-slate-400 text-xs md:text-sm mb-3">We&apos;ll respond within 24 hours</p>
                            <a href="mailto:hello@settleau.com" className="text-indigo-600 font-semibold text-sm md:text-base hover:text-indigo-800 transition-colors">hello@settleau.com</a>
                        </div>

                        <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-lg transition-all duration-300">
                            <div className="w-10 h-10 md:w-12 md:h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-4 md:mb-5">
                                <Phone className="w-5 h-5 md:w-6 md:h-6 text-emerald-600" />
                            </div>
                            <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base md:text-lg mb-2">Call Us</h3>
                            <p className="text-gray-500 dark:text-slate-400 text-xs md:text-sm mb-3">Mon-Fri 9am to 5pm ACST</p>
                            <a href="tel:+61403242203" className="text-emerald-600 font-semibold text-sm md:text-base hover:text-emerald-800 transition-colors">+61 403 242 203</a>
                        </div>

                        <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-lg transition-all duration-300">
                            <div className="w-10 h-10 md:w-12 md:h-12 bg-purple-50 rounded-xl flex items-center justify-center mb-4 md:mb-5">
                                <MapPin className="w-5 h-5 md:w-6 md:h-6 text-purple-600" />
                            </div>
                            <h3 className="font-bold text-gray-900 dark:text-slate-100 text-base md:text-lg mb-2">Visit Us</h3>
                            <p className="text-gray-500 dark:text-slate-400 text-xs md:text-sm mb-1">Darwin, Northern Territory</p>
                            <p className="text-gray-500 dark:text-slate-400 text-xs md:text-sm">Australia 0800</p>
                        </div>
                    </div>

                    {/* Contact Form */}
                    <div className="lg:col-span-3">
                        <div className="bg-white dark:bg-slate-900 p-6 md:p-10 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
                            <div className="flex items-center gap-3 mb-8">
                                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                                    <MessageSquare className="w-5 h-5 text-indigo-600" />
                                </div>
                                <div>
                                    <h2 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100">Send a Message</h2>
                                    <p className="text-gray-500 dark:text-slate-400 text-xs md:text-sm">Fill out the form and we&apos;ll get back to you</p>
                                </div>
                            </div>

                            {submitted && (
                                <div className="mb-6 p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-3 text-emerald-700 font-semibold text-xs md:text-sm">
                                    <CheckCircle2 className="w-4 h-4 md:w-5 md:h-5" />
                                    Thank you! Your message has been sent successfully.
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-4 md:space-y-5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
                                    <div>
                                        <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Your Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.name}
                                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="John Doe"
                                            className="w-full p-3.5 md:p-4 border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-950/50 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm md:text-base text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Email Address</label>
                                        <input
                                            type="email"
                                            required
                                            value={formData.email}
                                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                                            placeholder="john@example.com"
                                            className="w-full p-3.5 md:p-4 border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-950/50 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm md:text-base text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-all"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Subject</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.subject}
                                        onChange={e => setFormData({ ...formData, subject: e.target.value })}
                                        placeholder="How can we help?"
                                        className="w-full p-3.5 md:p-4 border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-950/50 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm md:text-base text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Message</label>
                                    <textarea
                                        required
                                        rows={5}
                                        value={formData.message}
                                        onChange={e => setFormData({ ...formData, message: e.target.value })}
                                        placeholder="Tell us more about your inquiry..."
                                        className="w-full p-3.5 md:p-4 border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-950/50 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm md:text-base text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-all resize-none"
                                    />
                                </div>
                                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 px-6 rounded-xl transition-all shadow-lg hover:shadow-xl active:scale-[0.98] flex items-center justify-center group text-sm md:text-base">
                                    Send Message
                                    <Send className="w-4 h-4 md:w-5 md:h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}
