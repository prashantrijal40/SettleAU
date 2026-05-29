"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Loader2 } from 'lucide-react';

export default function FacebookCallback() {
    const router = useRouter();
    const [status, setStatus] = useState('Authenticating with Facebook...');
    const [error, setError] = useState('');

    useEffect(() => {
        // Extract access_token from URL hash fragment
        const hash = window.location.hash.substring(1);
        const params = new URLSearchParams(hash);
        const accessToken = params.get('access_token');

        if (!accessToken) {
            setError('No access token received from Facebook. Please try again.');
            return;
        }

        // Exchange Facebook token for our JWT
        axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/social-login/`, {
            provider: 'facebook',
            access_token: accessToken
        })
        .then(res => {
            localStorage.setItem('access_token', res.data.access);
            localStorage.setItem('refresh_token', res.data.refresh);
            setStatus('Login successful! Redirecting...');
            setTimeout(() => router.push('/dashboard'), 1500);
        })
        .catch(err => {
            console.error('Facebook auth error:', err);
            setError('Authentication failed. Please try again.');
        });
    }, [router]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/40 text-center">
                {error ? (
                    <>
                        <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-6">
                            <span className="text-3xl">⚠️</span>
                        </div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">Something went wrong</h2>
                        <p className="text-gray-500 dark:text-slate-400 mb-6">{error}</p>
                        <button onClick={() => router.push('/login')} className="bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold py-3 px-8 rounded-xl transition-all">
                            Back to Login
                        </button>
                    </>
                ) : (
                    <>
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                            <Loader2 className="w-8 h-8 text-[#1877F2] animate-spin" />
                        </div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">{status}</h2>
                        <p className="text-gray-500 dark:text-slate-400">Please wait while we set up your account...</p>
                    </>
                )}
            </div>
        </div>
    );
}
