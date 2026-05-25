"use client";
import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { Lock, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { isPasswordStrong, checkPasswordStrength } from '../../lib/validation';

function ResetPasswordForm() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const uidb64 = searchParams.get('uidb64');
    const token = searchParams.get('token');

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isPasswordStrong(password)) {
            setMessage('Password must be at least 8 characters and include an uppercase letter, lowercase letter, and number.');
            setIsError(true);
            return;
        }
        if (password !== confirmPassword) {
            setMessage('Passwords do not match.');
            setIsError(true);
            return;
        }

        setLoading(true);
        setMessage('');
        try {
            const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/password-reset/confirm/`, {
                uidb64,
                token,
                new_password: password
            });
            setMessage(res.data.message);
            setIsError(false);
            setTimeout(() => router.push('/login'), 2000);
        } catch (err: any) {
            setMessage(err.response?.data?.error || 'Invalid or expired reset link.');
            setIsError(true);
        } finally {
            setLoading(false);
        }
    };

    if (!uidb64 || !token) {
        return (
            <div className="text-center p-10 bg-rose-50 text-rose-600 rounded-3xl border border-rose-100">
                <AlertCircle className="w-12 h-12 mx-auto mb-4" />
                <h2 className="text-xl font-bold">Invalid Reset Link</h2>
                <p>This password reset link is missing required information.</p>
            </div>
        );
    }

    return (
        <div className="max-w-md w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/40">
            <div className="text-center mb-8">
                <h1 className="text-3xl font-black text-indigo-900 dark:text-indigo-300 mb-2">Set New Password</h1>
                <p className="text-gray-500 dark:text-slate-400 font-medium">Please enter your new password below.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">New Password</label>
                    <div className="relative">
                        <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-5 h-5" />
                        <input 
                            type="password" 
                            value={password} 
                            onChange={e => setPassword(e.target.value)} 
                            required 
                            placeholder="••••••••"
                            className="w-full p-4 pl-12 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-slate-100 transition-all font-medium" 
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Confirm New Password</label>
                    <div className="relative">
                        <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-5 h-5" />
                        <input 
                            type="password" 
                            value={confirmPassword} 
                            onChange={e => setConfirmPassword(e.target.value)} 
                            required 
                            placeholder="••••••••"
                            className="w-full p-4 pl-12 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-slate-100 transition-all font-medium" 
                        />
                    </div>
                </div>

                <button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 px-4 rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center group disabled:opacity-70"
                >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Update Password'}
                    {!loading && <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />}
                </button>

                {message && (
                    <div className={`p-4 rounded-xl flex items-center justify-center text-sm font-bold ${isError ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                        {isError ? <AlertCircle className="w-5 h-5 mr-2" /> : <CheckCircle2 className="w-5 h-5 mr-2" />}
                        {message}
                    </div>
                )}
            </form>
        </div>
    );
}

export default function ResetPassword() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4">
            <Suspense fallback={<div className="text-indigo-600 font-bold">Loading...</div>}>
                <ResetPasswordForm />
            </Suspense>
        </div>
    );
}
