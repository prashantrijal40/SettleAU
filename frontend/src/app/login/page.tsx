"use client";
import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Mail, Lock, ArrowRight, CheckCircle2, AlertCircle, Eye, EyeOff, ShieldCheck, ArrowLeft, Loader2, Smartphone, Key } from 'lucide-react';
import Link from 'next/link';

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

function LoginForm() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);
    const [socialLoading, setSocialLoading] = useState<string | null>(null);
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectUrl = searchParams.get('redirect') || '/profile';

    // 2FA state
    const [requires2FA, setRequires2FA] = useState(false);
    const [preSessionToken, setPreSessionToken] = useState('');
    const [otpCode, setOtpCode] = useState(''); // used for recovery code
    const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']); // used for 6-digit TOTP
    const [isRecoveryMode, setIsRecoveryMode] = useState(false);
    const [loading, setLoading] = useState(false);
    const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Auto-submit OTP when all 6 digits are entered
    useEffect(() => {
        if (!isRecoveryMode && requires2FA) {
            const fullOtp = otpDigits.join('');
            if (fullOtp.length === 6) {
                submit2FA(fullOtp);
            }
        }
    }, [otpDigits, isRecoveryMode, requires2FA]);

    const handleDigitChange = (value: string, index: number) => {
        // Only allow numeric input
        if (value !== '' && !/^[0-9]$/.test(value)) return;

        const newDigits = [...otpDigits];
        newDigits[index] = value;
        setOtpDigits(newDigits);

        // Auto-focus next empty input
        if (value !== '' && index < 5) {
            otpInputRefs.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === 'Backspace') {
            if (otpDigits[index] === '') {
                // Focus and clear previous input
                if (index > 0) {
                    const newDigits = [...otpDigits];
                    newDigits[index - 1] = '';
                    setOtpDigits(newDigits);
                    otpInputRefs.current[index - 1]?.focus();
                }
            } else {
                // Clear current input
                const newDigits = [...otpDigits];
                newDigits[index] = '';
                setOtpDigits(newDigits);
            }
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').trim();
        
        // Match 6-digit code
        if (/^[0-9]{6}$/.test(pastedData)) {
            const digits = pastedData.split('');
            setOtpDigits(digits);
            // Focus last box
            otpInputRefs.current[5]?.focus();
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        setIsError(false);
        try {
            const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/token/`, { email, password });

            // Check if 2FA verification is required
            if (res.data.requires_2fa) {
                setPreSessionToken(res.data.pre_session_token);
                setRequires2FA(true);
                setLoading(false);
                // Reset inputs and focus first digit
                setOtpDigits(['', '', '', '', '', '']);
                setOtpCode('');
                setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
                return;
            }

            localStorage.setItem('access_token', res.data.access);
            localStorage.setItem('refresh_token', res.data.refresh);
            setMessage('Login successful! Redirecting...');
            setIsError(false);
            setTimeout(() => router.push(redirectUrl), 1000);
        } catch (err: any) {
            setLoading(false);
            if (err.response) {
                if (err.response.status === 403) {
                    setMessage('Request blocked (possibly by Cloudflare Security or WAF).');
                } else if (err.response.status === 429) {
                    setMessage('Too many login attempts. Please try again later.');
                } else if (err.response.data && err.response.data.detail) {
                    setMessage(err.response.data.detail);
                } else {
                    setMessage('Invalid email or password.');
                }
            } else {
                setMessage('Connection error. Please try again later.');
            }
            setIsError(true);
        }
    };

    const submit2FA = async (code: string) => {
        if (loading) return;
        setLoading(true);
        setMessage('');
        setIsError(false);
        try {
            const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/token/verify-2fa/`, {
                pre_session_token: preSessionToken,
                otp_token: code,
            });
            localStorage.setItem('access_token', res.data.access);
            localStorage.setItem('refresh_token', res.data.refresh);
            setMessage('Verified successfully! Redirecting...');
            setIsError(false);
            setTimeout(() => router.push(redirectUrl), 1000);
        } catch (err: any) {
            setLoading(false);
            const msg = err.response?.data?.error || 'Invalid verification code. Please try again.';
            setMessage(msg);
            setIsError(true);
            if (!isRecoveryMode) {
                setOtpDigits(['', '', '', '', '', '']);
                otpInputRefs.current[0]?.focus();
            } else {
                setOtpCode('');
            }
        }
    };

    const handleVerify2FA = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isRecoveryMode) {
            submit2FA(otpCode);
        } else {
            submit2FA(otpDigits.join(''));
        }
    };

    const handleGoogleLogin = () => {
        setSocialLoading('google');
        // Use Google's OAuth 2.0 client-side flow
        const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
        if (!clientId) {
            setMessage('Google login is not configured yet. Please add NEXT_PUBLIC_GOOGLE_CLIENT_ID to .env.local');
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
            setMessage('Facebook login is not configured yet. Please add NEXT_PUBLIC_FACEBOOK_APP_ID to .env.local');
            setIsError(true);
            setSocialLoading(null);
            return;
        }
        const redirectUri = encodeURIComponent(window.location.origin + '/auth/callback/facebook');
        const url = `https://www.facebook.com/v18.0/dialog/oauth?client_id=${appId}&redirect_uri=${redirectUri}&scope=email,public_profile&response_type=token`;
        window.location.href = url;
    };

    // ── 2FA Verification Screen ──────────────────────────────────
    if (requires2FA) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4 overflow-hidden relative">
                {/* Animated background orbs */}
                <div className="absolute top-10 left-10 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
                <div className="absolute top-10 right-10 w-72 h-72 bg-indigo-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '2s' }}></div>
                <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '4s' }}></div>

                <div className="max-w-md w-full bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl p-8 sm:p-10 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.4)] border border-white/20 dark:border-slate-800/60 relative z-10 transition-all duration-300">
                    <div className="text-center mb-8">
                        <div className="mx-auto w-16 h-16 bg-indigo-100 dark:bg-indigo-500/15 rounded-2xl flex items-center justify-center mb-4 transition-transform duration-500 hover:rotate-6">
                            {isRecoveryMode ? (
                                <Key className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                            ) : (
                                <Smartphone className="w-8 h-8 text-indigo-600 dark:text-indigo-400 animate-bounce" style={{ animationDuration: '3s' }} />
                            )}
                        </div>
                        <h1 className="text-3xl font-black text-indigo-900 dark:text-indigo-300 mb-2">Two-Factor Verification</h1>
                        <p className="text-gray-500 dark:text-slate-400 font-medium text-sm px-2">
                            {isRecoveryMode
                                ? "Enter one of your 8-character backup recovery codes to log in."
                                : "Enter the 6-digit verification code from your authenticator app."}
                        </p>
                    </div>

                    <form onSubmit={handleVerify2FA} className="space-y-6">
                        {!isRecoveryMode ? (
                            <div className="space-y-4">
                                <label className="block text-center text-sm font-bold text-gray-700 dark:text-slate-300">
                                    Verification Code
                                </label>
                                <div className="flex justify-between gap-2 sm:gap-3" onPaste={handlePaste}>
                                    {otpDigits.map((digit, idx) => (
                                        <input
                                            key={idx}
                                            ref={el => { otpInputRefs.current[idx] = el; }}
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]*"
                                            maxLength={1}
                                            value={digit}
                                            disabled={loading}
                                            onChange={e => handleDigitChange(e.target.value, idx)}
                                            onKeyDown={e => handleKeyDown(e, idx)}
                                            className="w-12 h-12 sm:w-14 sm:h-14 border-2 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-slate-100 transition-all font-mono font-bold text-xl sm:text-2xl text-center shadow-sm disabled:opacity-50"
                                            autoFocus={idx === 0}
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                                    Recovery Code
                                </label>
                                <div className="relative">
                                    <Key className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-5 h-5" />
                                    <input
                                        type="text"
                                        value={otpCode}
                                        disabled={loading}
                                        onChange={e => setOtpCode(e.target.value.replace(/\s/g, ''))}
                                        required
                                        placeholder="abcdef12"
                                        maxLength={20}
                                        className="w-full p-4 pl-12 border-2 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-slate-100 transition-all font-mono text-lg tracking-wider placeholder-gray-400 dark:placeholder-slate-500 text-center shadow-sm disabled:opacity-50"
                                        autoFocus
                                    />
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || (!isRecoveryMode && otpDigits.join('').length < 6) || (isRecoveryMode && !otpCode.trim())}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 disabled:hover:translate-y-0 text-white font-black py-4 px-4 rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center group"
                        >
                            {loading && <Loader2 className="w-5 h-5 animate-spin mr-2" />}
                            {loading ? 'Verifying...' : 'Verify & Sign In'}
                            {!loading && <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />}
                        </button>

                        <div className="text-center">
                            {isRecoveryMode ? (
                                <button
                                    type="button"
                                    onClick={() => { setIsRecoveryMode(false); setMessage(''); setIsError(false); }}
                                    className="text-sm font-bold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                                >
                                    Use authenticator app instead
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => { setIsRecoveryMode(true); setMessage(''); setIsError(false); }}
                                    className="text-sm font-bold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                                >
                                    Use a recovery code instead
                                </button>
                            )}
                        </div>

                        {message && (
                            <div className={`p-4 rounded-xl flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                                isError
                                    ? 'bg-rose-50 text-rose-600 border border-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20'
                                    : 'bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
                            }`}>
                                {isError ? <AlertCircle className="w-5 h-5 mr-2 shrink-0 animate-bounce" /> : <CheckCircle2 className="w-5 h-5 mr-2 shrink-0" />}
                                <span>{message}</span>
                            </div>
                        )}
                    </form>

                    <button
                        onClick={() => {
                            setRequires2FA(false);
                            setOtpDigits(['', '', '', '', '', '']);
                            setOtpCode('');
                            setPreSessionToken('');
                            setMessage('');
                            setIsError(false);
                            setIsRecoveryMode(false);
                        }}
                        className="mt-6 w-full flex items-center justify-center gap-2 text-gray-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold text-sm transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to login
                    </button>
                </div>
            </div>
        );
    }

    // ── Standard Login Screen ───────────────────────────────────
    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4 overflow-hidden relative">
            {/* Animated background orbs */}
            <div className="absolute top-10 left-10 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
            <div className="absolute top-10 right-10 w-72 h-72 bg-indigo-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '2s' }}></div>
            <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '4s' }}></div>

            <div className="max-w-md w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/40 dark:border-slate-800 relative z-10">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-black text-indigo-900 dark:text-indigo-300 mb-2">Welcome Back</h1>
                    <p className="text-gray-500 dark:text-slate-400 font-medium">Sign in to continue to SettleAU</p>
                </div>

                {/* Social Login Buttons */}
                <div className="space-y-3 mb-6">
                    <button
                        onClick={handleGoogleLogin}
                        disabled={socialLoading === 'google'}
                        className="w-full flex items-center justify-center gap-3 bg-white dark:bg-slate-900 border-2 border-gray-200 dark:border-slate-700 hover:border-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-300 font-bold py-3.5 px-4 rounded-xl transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        <GoogleIcon />
                        {socialLoading === 'google' ? 'Connecting...' : 'Continue with Google'}
                    </button>

                    <button
                        onClick={handleFacebookLogin}
                        disabled={socialLoading === 'facebook'}
                        className="w-full flex items-center justify-center gap-3 bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold py-3.5 px-4 rounded-xl transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        <FacebookIcon />
                        {socialLoading === 'facebook' ? 'Connecting...' : 'Continue with Facebook'}
                    </button>
                </div>

                {/* Divider */}
                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-200 dark:border-slate-700"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-4 bg-white/80 dark:bg-slate-900/80 text-gray-400 dark:text-slate-500 font-semibold">or sign in with email</span>
                    </div>
                </div>
                
                <form onSubmit={handleLogin} className="space-y-5">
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
                                className="w-full p-4 pl-12 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-slate-100 transition-all font-medium placeholder-gray-400 dark:placeholder-slate-500" 
                            />
                        </div>
                    </div>
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300">Password</label>
                            <Link href="/forgot-password" title="Reset your password" className="text-sm font-semibold text-indigo-600 hover:text-indigo-500 transition-colors">Forgot password?</Link>
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-5 h-5" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                                placeholder="••••••••"
                                className="w-full p-4 pl-12 pr-12 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-slate-100 transition-all font-medium placeholder-gray-400 dark:placeholder-slate-500"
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
                    </div>

                    <button type="submit" disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 disabled:hover:translate-y-0 text-white font-black py-4 px-4 rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center group">
                        {loading && <Loader2 className="w-5 h-5 animate-spin mr-2" />}
                        {loading ? 'Signing in...' : 'Sign In with Email'}
                        {!loading && <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />}
                    </button>

                    {message && (
                        <div className={`mt-4 p-4 rounded-xl flex items-center justify-center text-sm font-bold ${isError ? 'bg-rose-50 text-rose-600 border border-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20' : 'bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'}`}>
                            {isError ? <AlertCircle className="w-5 h-5 mr-2 shrink-0 animate-bounce" /> : <CheckCircle2 className="w-5 h-5 mr-2 shrink-0" />}
                            <span>{message}</span>
                        </div>
                    )}
                </form>

                <p className="mt-8 text-center text-gray-500 dark:text-slate-400 font-medium text-sm">
                    Don't have an account? <Link href="/register" className="text-indigo-600 hover:text-indigo-800 font-bold ml-1 transition-colors">Sign up</Link>
                </p>
            </div>
        </div>
    );
}

export default function Login() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex items-center justify-center p-4 text-indigo-600 font-bold">Loading...</div>}>
            <LoginForm />
        </Suspense>
    );
}
