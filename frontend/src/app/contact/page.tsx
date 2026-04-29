"use client";
import { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle2, MessageSquare } from 'lucide-react';

export default function ContactPage() {
    const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const body = `Hello SettleAU Team,\n\nYou have received a new message from your website contact form:\n\nName: ${formData.name}\nEmail: ${formData.email}\n\nMessage:\n${formData.message}`;
        
        const mailtoUrl = `mailto:hello@settleau.com?subject=${encodeURIComponent(formData.subject)}&body=${encodeURIComponent(body)}`;
        
        window.location.href = mailtoUrl;
        
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 5000);
        setFormData({ name: '', email: '', subject: '', message: '' });
    };

    return (
        <main className="min-h-screen bg-gray-50">
            {/* Hero */}
            <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 text-white py-24 px-6">
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_70%_50%,white_1px,transparent_1px)] bg-[length:24px_24px]" />
                <div className="max-w-4xl mx-auto text-center relative z-10">
                    <p className="text-emerald-200 font-bold text-sm uppercase tracking-widest mb-4">Get in Touch</p>
                    <h1 className="text-5xl sm:text-6xl font-black mb-6 tracking-tight">
                        Contact <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-amber-200">Us</span>
                    </h1>
                    <p className="text-xl text-emerald-100 max-w-2xl mx-auto leading-relaxed">
                        Have a question, feedback, or need support? We&apos;d love to hear from you.
                    </p>
                </div>
            </section>

            <section className="max-w-6xl mx-auto px-6 py-20">
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
                    {/* Contact Info Cards */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300">
                            <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center mb-5">
                                <Mail className="w-6 h-6 text-indigo-600" />
                            </div>
                            <h3 className="font-bold text-gray-900 text-lg mb-2">Email Us</h3>
                            <p className="text-gray-500 text-sm mb-3">We&apos;ll respond within 24 hours</p>
                            <a href="mailto:hello@settleau.com" className="text-indigo-600 font-semibold hover:text-indigo-800 transition-colors">hello@settleau.com</a>
                        </div>

                        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300">
                            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-5">
                                <Phone className="w-6 h-6 text-emerald-600" />
                            </div>
                            <h3 className="font-bold text-gray-900 text-lg mb-2">Call Us</h3>
                            <p className="text-gray-500 text-sm mb-3">Mon-Fri 9am to 5pm ACST</p>
                            <a href="tel:+61403242203" className="text-emerald-600 font-semibold hover:text-emerald-800 transition-colors">+61 403 242 203</a>
                        </div>

                        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300">
                            <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center mb-5">
                                <MapPin className="w-6 h-6 text-purple-600" />
                            </div>
                            <h3 className="font-bold text-gray-900 text-lg mb-2">Visit Us</h3>
                            <p className="text-gray-500 text-sm mb-1">Darwin, Northern Territory</p>
                            <p className="text-gray-500 text-sm">Australia 0800</p>
                        </div>
                    </div>

                    {/* Contact Form */}
                    <div className="lg:col-span-3">
                        <div className="bg-white p-10 rounded-2xl border border-gray-100 shadow-sm">
                            <div className="flex items-center gap-3 mb-8">
                                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
                                    <MessageSquare className="w-5 h-5 text-indigo-600" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-gray-900">Send a Message</h2>
                                    <p className="text-gray-500 text-sm">Fill out the form and we&apos;ll get back to you</p>
                                </div>
                            </div>

                            {submitted && (
                                <div className="mb-6 p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-3 text-emerald-700 font-semibold text-sm">
                                    <CheckCircle2 className="w-5 h-5" />
                                    Thank you! Your message has been sent successfully.
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Your Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.name}
                                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="John Doe"
                                            className="w-full p-4 border border-gray-200 bg-gray-50/50 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 font-medium placeholder-gray-400 transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
                                        <input
                                            type="email"
                                            required
                                            value={formData.email}
                                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                                            placeholder="john@example.com"
                                            className="w-full p-4 border border-gray-200 bg-gray-50/50 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 font-medium placeholder-gray-400 transition-all"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Subject</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.subject}
                                        onChange={e => setFormData({ ...formData, subject: e.target.value })}
                                        placeholder="How can we help?"
                                        className="w-full p-4 border border-gray-200 bg-gray-50/50 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 font-medium placeholder-gray-400 transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Message</label>
                                    <textarea
                                        required
                                        rows={5}
                                        value={formData.message}
                                        onChange={e => setFormData({ ...formData, message: e.target.value })}
                                        placeholder="Tell us more about your inquiry..."
                                        className="w-full p-4 border border-gray-200 bg-gray-50/50 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 font-medium placeholder-gray-400 transition-all resize-none"
                                    />
                                </div>
                                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 px-6 rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center group">
                                    Send Message
                                    <Send className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}
