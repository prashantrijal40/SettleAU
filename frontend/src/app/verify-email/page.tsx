"use client";
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';

function VerifyEmailContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
    const [message, setMessage] = useState('');

    useEffect(() => {
        const uidb64 = searchParams.get('uidb64');
        const token = searchParams.get('token');

        if (!uidb64 || !token) {
            setStatus('error');
            setMessage('Missing verification parameters.');
            return;
        }

        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/verify-contact-email/?uidb64=${uidb64}&token=${token}`)
            .then(res => {
                setStatus('success');
                setMessage(res.data.status || 'Email verified successfully!');
            })
            .catch(err => {
                setStatus('error');
                setMessage(err.response?.data?.error || 'Verification failed. The link may have expired.');
            });
    }, [searchParams]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 px-4">
            <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 p-10 text-center">
                {status === 'loading' ? (
                    <div className="flex flex-col items-center">
                        <Loader2 className="w-16 h-16 text-indigo-600 animate-spin mb-6" />
                        <h1 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-2">Verifying Email</h1>
                        <p className="text-gray-500 dark:text-slate-400 font-medium">Please wait while we verify your contact information...</p>
                    </div>
                ) : status === 'success' ? (
                    <div className="flex flex-col items-center">
                        <CheckCircle className="w-16 h-16 text-emerald-500 mb-6" />
                        <h1 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-2">Success!</h1>
                        <p className="text-gray-500 dark:text-slate-400 font-medium mb-8">{message}</p>
                        <Link href="/dashboard" className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 transition-all shadow-lg">
                            Back to Dashboard
                        </Link>
                    </div>
                ) : (
                    <div className="flex flex-col items-center">
                        <XCircle className="w-16 h-16 text-rose-500 mb-6" />
                        <h1 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-2">Verification Failed</h1>
                        <p className="text-gray-500 dark:text-slate-400 font-medium mb-8">{message}</p>
                        <Link href="/dashboard" className="w-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-black py-4 rounded-2xl hover:bg-gray-200 transition-all">
                            Back to Dashboard
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function VerifyEmailPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950">Loading...</div>}>
            <VerifyEmailContent />
        </Suspense>
    );
}
