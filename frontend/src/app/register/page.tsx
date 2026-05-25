"use client";
import { useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { Mail, Lock, UserPlus, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { isPasswordStrong, checkPasswordStrength } from '../../lib/validation';

// --- SVG Icons for Social Buttons ---
const GoogleIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
);

const FacebookIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="#1877F2">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
);

export default function Register() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);
    const [socialLoading, setSocialLoading] = useState<string | null>(null);
    const router = useRouter();

    const handleRegister = async (e: React.FormEvent) => {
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
        setMessage('Creating account...');
        setIsError(false);
        try {
            await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/register/`, { email, password });
            const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/token/`, { email, password });
            localStorage.setItem('access_token', res.data.access);
            localStorage.setItem('refresh_token', res.data.refresh);
            setMessage('Registration successful! Redirecting...');
            setIsError(false);
            setTimeout(() => router.push('/'), 1500);
        } catch (err) {
            setMessage('Registration failed. Email might be in use.');
            setIsError(true);
        }
    };

    const handleGoogleLogin = () => {
        setSocialLoading('google');
        const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
        if (!clientId) {
            setMessage('Google signup is not configured yet. Please add NEXT_PUBLIC_GOOGLE_CLIENT_ID to .env.local');
            setIsError(true);
            setSocialLoading(null);
            return;
        }
        const redirectUri = encodeURIComponent(window.location.origin + '/auth/callback/google');
        const scope = encodeURIComponent('openid email profile');
        const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=token&scope=${scope}&prompt=select_account`;
        window.location.href = url;
    };

    const handleFacebookLogin = () => {
        setSocialLoading('facebook');
        const appId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;
        if (!appId) {
            setMessage('Facebook signup is not configured yet. Please add NEXT_PUBLIC_FACEBOOK_APP_ID to .env.local');
            setIsError(true);
            setSocialLoading(null);
            return;
        }
        const redirectUri = encodeURIComponent(window.location.origin + '/auth/callback/facebook');
        const url = `https://www.facebook.com/v18.0/dialog/oauth?client_id=${appId}&redirect_uri=${redirectUri}&scope=email,public_profile&response_type=token`;
        window.location.href = url;
    };

    return (
        <div className="min-h-screen bg-gradient-to-bl from-emerald-50 via-white to-teal-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4 overflow-hidden relative">
            <div className="absolute top-0 right-20 w-80 h-80 bg-emerald-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
            <div className="absolute top-20 left-10 w-72 h-72 bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '2s' }}></div>
            <div className="absolute -bottom-10 left-1/2 w-80 h-80 bg-cyan-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '4s' }}></div>

            <div className="max-w-md w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/40 dark:border-slate-800 relative z-10">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-black text-emerald-900 dark:text-emerald-400 mb-2">Create Account</h1>
                    <p className="text-gray-500 dark:text-slate-400 font-medium">Join SettleAU and start exploring</p>
                </div>

                {/* Social Sign Up Buttons */}
                <div className="space-y-3 mb-6">
                    <button
                        onClick={handleGoogleLogin}
                        disabled={socialLoading === 'google'}
                        className="w-full flex items-center justify-center gap-3 bg-white dark:bg-slate-900 border-2 border-gray-200 dark:border-slate-700 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-300 font-bold py-3.5 px-4 rounded-xl transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-60"
                    >
                        <GoogleIcon />
                        {socialLoading === 'google' ? 'Connecting...' : 'Sign up with Google'}
                    </button>

                    <button
                        onClick={handleFacebookLogin}
                        disabled={socialLoading === 'facebook'}
                        className="w-full flex items-center justify-center gap-3 bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold py-3.5 px-4 rounded-xl transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-60"
                    >
                        <FacebookIcon />
                        {socialLoading === 'facebook' ? 'Connecting...' : 'Sign up with Facebook'}
                    </button>
                </div>

                {/* Divider */}
                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-200 dark:border-slate-700"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-4 bg-white/80 dark:bg-slate-900/80 text-gray-400 dark:text-slate-500 font-semibold">or register with email</span>
                    </div>
                </div>
                
                <form onSubmit={handleRegister} className="space-y-5">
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
                                className="w-full p-4 pl-12 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 dark:text-slate-100 transition-all font-medium placeholder-gray-400 dark:placeholder-slate-500" 
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-5 h-5" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                                minLength={8}
                                placeholder="At least 8 characters"
                                className="w-full p-4 pl-12 pr-12 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 dark:text-slate-100 transition-all font-medium placeholder-gray-400 dark:placeholder-slate-500"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(s => !s)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                        {password.length > 0 && (() => {
                            const s = checkPasswordStrength(password);
                            return (
                                <div className="mt-2 grid grid-cols-2 gap-1">
                                    {([
                                        { label: '8+ characters', met: s.length },
                                        { label: 'Uppercase letter', met: s.uppercase },
                                        { label: 'Lowercase letter', met: s.lowercase },
                                        { label: 'Number', met: s.digit },
                                    ] as const).map(({ label, met }) => (
                                        <div key={label} className={`flex items-center gap-1.5 text-xs font-medium ${met ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-slate-500'}`}>
                                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${met ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-slate-700'}`} />
                                            {label}
                                        </div>
                                    ))}
                                </div>
                            );
                        })()}
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Confirm Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-5 h-5" />
                            <input
                                type={showConfirm ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={e => setConfirmPassword(e.target.value)}
                                required
                                placeholder="Re-enter your password"
                                className={`w-full p-4 pl-12 pr-12 border bg-white dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 dark:text-slate-100 transition-all font-medium placeholder-gray-400 dark:placeholder-slate-500 ${
                                    confirmPassword && confirmPassword !== password
                                        ? 'border-rose-300 dark:border-rose-500/50'
                                        : 'border-gray-200 dark:border-slate-700'
                                }`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirm(s => !s)}
                                aria-label={showConfirm ? 'Hide password' : 'Show password'}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                        {confirmPassword && confirmPassword !== password && (
                            <p className="mt-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">Passwords don&apos;t match.</p>
                        )}
                    </div>

                    <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 px-4 rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center group">
                        Create Account
                        <UserPlus className="w-5 h-5 ml-2 group-hover:scale-110 transition-transform" />
                    </button>

                    {message && (
                        <div className={`mt-4 p-4 rounded-xl flex items-center justify-center text-sm font-bold ${isError ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                            {isError ? <AlertCircle className="w-5 h-5 mr-2" /> : <CheckCircle2 className="w-5 h-5 mr-2" />}
                            {message}
                        </div>
                    )}
                </form>
                
                <p className="mt-8 text-center text-gray-500 dark:text-slate-400 font-medium text-sm">
                    Already have an account? <Link href="/login" className="text-emerald-600 hover:text-emerald-800 font-bold ml-1 transition-colors">Log in</Link>
                </p>
            </div>
        </div>
    );
}
