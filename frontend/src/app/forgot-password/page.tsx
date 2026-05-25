"use client";
import { useState } from 'react';
import axios from 'axios';
import { Mail, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { validateEmail } from '../../lib/validation';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const emailError = validateEmail(email);
        if (emailError) {
            setMessage(emailError);
            setIsError(true);
            return;
        }
        setLoading(true);
        setMessage('');
        try {
            const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/password-reset/`, { email });
            setMessage(res.data.message || 'Check your email for reset instructions.');
            setIsError(false);
        } catch (err: any) {
            setMessage(err.response?.data?.error || 'Something went wrong. Please try again.');
            setIsError(true);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/40">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-black text-indigo-900 dark:text-indigo-300 mb-2">Reset Password</h1>
                    <p className="text-gray-500 dark:text-slate-400 font-medium">Enter your email and we'll send you a link to reset your password.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-5 h-5" />
                            <input 
                                type="email" 
                                value={email} 
                                onChange={e => setEmail(e.target.value)} 
                                required 
                                placeholder="you@example.com"
                                className="w-full p-4 pl-12 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-slate-100 transition-all font-medium" 
                            />
                        </div>
                    </div>

                    <button 
                        type="submit" 
                        disabled={loading}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 px-4 rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center group disabled:opacity-70"
                    >
                        {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Send Reset Link'}
                        {!loading && <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />}
                    </button>

                    {message && (
                        <div className={`p-4 rounded-xl flex flex-col items-center justify-center text-center text-sm font-bold animate-in fade-in slide-in-from-top-2 duration-300 ${isError ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                            {isError ? <AlertCircle className="w-6 h-6 mb-2" /> : <CheckCircle2 className="w-6 h-6 mb-2" />}
                            <p className="leading-relaxed">{message}</p>
                        </div>
                    )}
                </form>

                <p className="mt-8 text-center text-gray-500 dark:text-slate-400 font-medium text-sm">
                    Remember your password? <Link href="/login" className="text-indigo-600 hover:text-indigo-800 font-bold ml-1 transition-colors">Sign in</Link>
                </p>
            </div>
        </div>
    );
}
