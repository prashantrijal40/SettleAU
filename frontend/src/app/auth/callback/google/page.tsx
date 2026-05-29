"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { CheckCircle2, Loader2 } from 'lucide-react';

export default function GoogleCallback() {
    const router = useRouter();
    const [status, setStatus] = useState('Authenticating with Google...');
    const [error, setError] = useState('');

    useEffect(() => {
        // Extract access_token from URL hash fragment
        const hash = window.location.hash.substring(1);
        const params = new URLSearchParams(hash);
        const accessToken = params.get('access_token');

        if (!accessToken) {
            setError('No access token received from Google. Please try again.');
            return;
        }

        // Exchange Google token for our JWT
        axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/social-login/`, {
            provider: 'google',
            access_token: accessToken
        })
        .then(res => {
            localStorage.setItem('access_token', res.data.access);
            localStorage.setItem('refresh_token', res.data.refresh);
            setStatus('Login successful! Redirecting...');
            setTimeout(() => router.push('/dashboard'), 1500);
        })
        .catch(err => {
            console.error('Google auth error:', err);
            setError('Authentication failed. Please try again.');
        });
    }, [router]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-slate-950 dark:to-slate-950 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/40 text-center">
                {error ? (
                    <>
                        <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-6">
                            <span className="text-3xl">⚠️</span>
                        </div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">Something went wrong</h2>
                        <p className="text-gray-500 dark:text-slate-400 mb-6">{error}</p>
                        <button onClick={() => router.push('/login')} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl transition-all">
                            Back to Login
                        </button>
                    </>
                ) : (
                    <>
                        <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                        </div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">{status}</h2>
                        <p className="text-gray-500 dark:text-slate-400">Please wait while we set up your account...</p>
                    </>
                )}
            </div>
        </div>
    );
}
