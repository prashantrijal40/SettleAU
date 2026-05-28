"use client";
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { Mail, Lock, UserPlus, CheckCircle2, AlertCircle, Eye, EyeOff, ShieldCheck, Loader2, Sparkles, Users, Shield, Zap } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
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
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="white">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
);

// --- Testimonials Data ---
const testimonials = [
    { quote: "The signup took 30 seconds and I had my first room inquiry the same day!", author: "Ankit R.", role: "New Arrival" },
    { quote: "Finally a platform that actually verifies listings. No more scams.", author: "Emily W.", role: "Working Holiday Visa" },
    { quote: "Joined last month and already found a great flatshare near the CBD.", author: "Carlos D.", role: "International Student" },
];

// --- Brand Showcase Left Pane ---
function BrandPane() {
    const [activeTestimonial, setActiveTestimonial] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setActiveTestimonial(prev => (prev + 1) % testimonials.length);
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="hidden lg:flex flex-col justify-between relative bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 overflow-hidden">
            {/* Grid overlay */}
            <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }} />

            {/* Animated gradient orbs */}
            <div className="absolute top-20 -left-20 w-80 h-80 bg-emerald-600/20 rounded-full blur-3xl animate-pulse" />
            <div className="absolute bottom-20 -right-20 w-72 h-72 bg-teal-600/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '3s' }} />

            <div className="relative z-10 flex flex-col justify-center h-full px-12 xl:px-16 py-16">
                {/* Logo & Brand */}
                <div className="mb-12">
                    <Link href="/" className="flex items-center gap-4 mb-10 group w-fit">
                        <Image 
                            src="/logo.png" 
                            alt="SettleAU" 
                            width={64} 
                            height={64} 
                            className="w-14 h-14 md:w-16 md:h-16 object-contain drop-shadow-[0_0_16px_rgba(16,185,129,0.5)] group-hover:scale-105 group-hover:rotate-3 transition-all duration-300" 
                        />
                        <span className="text-3xl md:text-4xl font-black text-white tracking-tight">
                            Settle<span className="text-emerald-400">AU</span>
                        </span>
                    </Link>
                    <h2 className="text-3xl xl:text-4xl font-black text-white leading-tight mb-4">
                        Join thousands of<br />newcomers in Australia.
                    </h2>
                    <p className="text-emerald-200/70 text-base font-medium leading-relaxed max-w-sm">
                        Create your free account and start finding verified rooms, jobs, and community — in minutes.
                    </p>
                </div>

                {/* Trust Stats */}
                <div className="grid grid-cols-3 gap-4 mb-12">
                    {[
                        { icon: Users, label: 'Members', value: '12k+' },
                        { icon: Shield, label: 'Verified Ads', value: '8,500+' },
                        { icon: Zap, label: 'Free Forever', value: '100%' },
                    ].map(({ icon: Icon, label, value }) => (
                        <div key={label} className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm">
                            <Icon className="w-5 h-5 text-emerald-400 mb-2" />
                            <p className="text-xl font-black text-white">{value}</p>
                            <p className="text-[11px] font-semibold text-emerald-300/60 uppercase tracking-wider">{label}</p>
                        </div>
                    ))}
                </div>

                {/* Testimonial Slider */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                    <Sparkles className="w-5 h-5 text-amber-400 mb-3" />
                    <p className="text-white/90 font-semibold text-sm leading-relaxed mb-4 min-h-[3rem]">
                        &ldquo;{testimonials[activeTestimonial].quote}&rdquo;
                    </p>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-white font-bold text-sm">{testimonials[activeTestimonial].author}</p>
                            <p className="text-emerald-300/60 text-xs font-semibold">{testimonials[activeTestimonial].role}</p>
                        </div>
                        <div className="flex gap-1.5">
                            {testimonials.map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => setActiveTestimonial(i)}
                                    className={`w-2 h-2 rounded-full transition-all duration-300 cursor-pointer ${i === activeTestimonial ? 'bg-emerald-400 w-6' : 'bg-white/20 hover:bg-white/40'}`}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom security badge */}
            <div className="relative z-10 px-12 xl:px-16 pb-8">
                <div className="flex items-center gap-2 text-emerald-300/40 text-xs font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>256-bit SSL encrypted &bull; SOC 2 compliant</span>
                </div>
            </div>
        </div>
    );
}

// --- Animated Password Strength Bar ---
function PasswordStrengthBar({ password }: { password: string }) {
    const s = checkPasswordStrength(password);
    const criteriaMet = [s.length, s.uppercase, s.lowercase, s.digit].filter(Boolean).length;

    const getStrengthConfig = () => {
        if (criteriaMet === 0) return { width: '0%', color: 'bg-slate-200 dark:bg-slate-700', label: '', textColor: '' };
        if (criteriaMet === 1) return { width: '25%', color: 'bg-rose-500', label: 'Weak', textColor: 'text-rose-500' };
        if (criteriaMet === 2) return { width: '50%', color: 'bg-amber-500', label: 'Fair', textColor: 'text-amber-500' };
        if (criteriaMet === 3) return { width: '75%', color: 'bg-amber-400', label: 'Good', textColor: 'text-amber-500' };
        return { width: '100%', color: 'bg-emerald-500', label: 'Strong', textColor: 'text-emerald-500' };
    };

    const config = getStrengthConfig();

    if (!password) return null;

    return (
        <div className="mt-3 space-y-2">
            {/* Progress bar */}
            <div className="flex items-center gap-3">
                <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                        className={`h-full rounded-full transition-all duration-500 ease-out ${config.color}`}
                        style={{ width: config.width }}
                    />
                </div>
                {config.label && (
                    <span className={`text-xs font-bold ${config.textColor} min-w-[3.5rem] text-right`}>
                        {config.label}
                    </span>
                )}
            </div>

            {/* Criteria checklist */}
            <div className="grid grid-cols-2 gap-1">
                {([
                    { label: '8+ characters', met: s.length },
                    { label: 'Uppercase letter', met: s.uppercase },
                    { label: 'Lowercase letter', met: s.lowercase },
                    { label: 'Number', met: s.digit },
                ] as const).map(({ label, met }) => (
                    <div key={label} className={`flex items-center gap-1.5 text-xs font-medium transition-colors duration-200 ${met ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 transition-colors duration-200 ${met ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`} />
                        {label}
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function Register() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);
    const [loading, setLoading] = useState(false);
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
        setLoading(true);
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
        } finally {
            setLoading(false);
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

    // Input base classes
    const inputClass = "w-full p-4 pl-12 border border-slate-200 dark:border-slate-700/80 bg-slate-50/30 dark:bg-slate-900/50 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 dark:focus:border-emerald-400 text-gray-900 dark:text-slate-100 transition-all duration-200 font-medium placeholder-slate-400 dark:placeholder-slate-500 outline-none";

    return (
        <div className="min-h-screen grid lg:grid-cols-2">
            <BrandPane />

            <div className="flex items-center justify-center p-6 sm:p-10 bg-white dark:bg-slate-950 relative">
                {/* Mobile-only logo */}
                <div className="lg:hidden absolute top-6 left-6">
                    <Link href="/" className="flex items-center gap-2 group">
                        <Image src="/logo.png" alt="SettleAU" width={36} height={36} className="w-8 h-8 object-contain" />
                        <span className="text-xl font-black text-emerald-700 dark:text-emerald-400 tracking-tight">
                            Settle<span className="text-emerald-500 dark:text-emerald-400">AU</span>
                        </span>
                    </Link>
                </div>

                <div className="max-w-md w-full">
                    <div className="mb-8">
                        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white mb-2">Create your account</h1>
                        <p className="text-slate-500 dark:text-slate-400 font-medium">Join SettleAU — it&apos;s free, forever.</p>
                    </div>

                    {/* Social Sign Up Buttons */}
                    <div className="grid grid-cols-2 gap-3 mb-6">
                        <button
                            onClick={handleGoogleLogin}
                            disabled={socialLoading === 'google'}
                            className="flex items-center justify-center gap-2.5 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold py-3.5 px-4 rounded-2xl transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                        >
                            {socialLoading === 'google' ? <Loader2 className="w-5 h-5 animate-spin" /> : <GoogleIcon />}
                            <span className="text-sm">Google</span>
                        </button>

                        <button
                            onClick={handleFacebookLogin}
                            disabled={socialLoading === 'facebook'}
                            className="flex items-center justify-center gap-2.5 bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold py-3.5 px-4 rounded-2xl transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                        >
                            {socialLoading === 'facebook' ? <Loader2 className="w-5 h-5 animate-spin" /> : <FacebookIcon />}
                            <span className="text-sm">Facebook</span>
                        </button>
                    </div>

                    {/* Divider */}
                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                        </div>
                        <div className="relative flex justify-center text-xs">
                            <span className="px-4 bg-white dark:bg-slate-950 text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">or register with email</span>
                        </div>
                    </div>
                    
                    <form onSubmit={handleRegister} className="space-y-5">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500 w-5 h-5" />
                                <input 
                                    type="email" 
                                    value={email} 
                                    onChange={e => setEmail(e.target.value)} 
                                    required 
                                    placeholder="you@example.com"
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500 w-5 h-5" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    required
                                    minLength={8}
                                    placeholder="At least 8 characters"
                                    className={`${inputClass} pr-12`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(s => !s)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                            <PasswordStrengthBar password={password} />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Confirm Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500 w-5 h-5" />
                                <input
                                    type={showConfirm ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={e => setConfirmPassword(e.target.value)}
                                    required
                                    placeholder="Re-enter your password"
                                    className={`${inputClass} pr-12 ${
                                        confirmPassword && confirmPassword !== password
                                            ? 'border-rose-300 dark:border-rose-500/50 focus:ring-rose-500/10 focus:border-rose-500'
                                            : ''
                                    }`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm(s => !s)}
                                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                    {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                            {confirmPassword && confirmPassword !== password && (
                                <p className="mt-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">Passwords don&apos;t match.</p>
                            )}
                        </div>

                        <button type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:hover:bg-emerald-600 disabled:hover:translate-y-0 text-white font-black py-4 px-4 rounded-2xl transition-all duration-200 shadow-lg shadow-emerald-600/20 hover:shadow-xl hover:shadow-emerald-600/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] flex items-center justify-center group cursor-pointer">
                            {loading && <Loader2 className="w-5 h-5 animate-spin mr-2" />}
                            {loading ? 'Creating account...' : 'Create Account'}
                            {!loading && <UserPlus className="w-5 h-5 ml-2 group-hover:scale-110 transition-transform" />}
                        </button>

                        {message && (
                            <div className={`p-4 rounded-2xl flex items-center justify-center text-sm font-bold ${isError ? 'bg-rose-50 text-rose-600 border border-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20' : 'bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'}`}>
                                {isError ? <AlertCircle className="w-5 h-5 mr-2 shrink-0" /> : <CheckCircle2 className="w-5 h-5 mr-2 shrink-0" />}
                                <span>{message}</span>
                            </div>
                        )}
                    </form>
                    
                    <p className="mt-8 text-center text-slate-500 dark:text-slate-400 font-medium text-sm">
                        Already have an account? <Link href="/login" className="text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300 font-bold ml-1 transition-colors">Log in</Link>
                    </p>

                    {/* Bottom security note */}
                    <div className="mt-6 flex items-center justify-center gap-2 text-slate-400 dark:text-slate-500 text-xs font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Protected by industry-standard encryption</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
