"use client";
import { useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { Mail, Lock, UserPlus, CheckCircle2, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function Register() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);
    const router = useRouter();

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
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

    return (
        <div className="min-h-screen bg-gradient-to-bl from-emerald-50 to-teal-50 flex items-center justify-center p-4 overflow-hidden relative">
            <div className="absolute top-0 right-20 w-80 h-80 bg-emerald-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
            <div className="absolute top-20 left-10 w-72 h-72 bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '2s' }}></div>
            <div className="absolute -bottom-10 left-1/2 w-80 h-80 bg-cyan-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '4s' }}></div>

            <div className="max-w-md w-full bg-white/80 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/40 relative z-10">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-black text-emerald-900 mb-2">Create Account</h1>
                    <p className="text-gray-500 font-medium">Join us and start exploring the marketplace</p>
                </div>
                
                <form onSubmit={handleRegister} className="space-y-6">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input 
                                type="email" 
                                value={email} 
                                onChange={e => setEmail(e.target.value)} 
                                required 
                                placeholder="you@example.com"
                                className="w-full p-4 pl-12 border border-gray-200 bg-white/50 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 transition-all font-medium placeholder-gray-400" 
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input 
                                type="password" 
                                value={password} 
                                onChange={e => setPassword(e.target.value)} 
                                required 
                                placeholder="••••••••"
                                className="w-full p-4 pl-12 border border-gray-200 bg-white/50 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-gray-900 transition-all font-medium placeholder-gray-400" 
                            />
                        </div>
                    </div>
                    
                    <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 px-4 rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center group">
                        Sign Up
                        <UserPlus className="w-5 h-5 ml-2 group-hover:scale-110 transition-transform" />
                    </button>

                    {message && (
                        <div className={`mt-4 p-4 rounded-xl flex items-center justify-center text-sm font-bold ${isError ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                            {isError ? <AlertCircle className="w-5 h-5 mr-2" /> : <CheckCircle2 className="w-5 h-5 mr-2" />}
                            {message}
                        </div>
                    )}
                </form>
                
                <p className="mt-8 text-center text-gray-500 font-medium text-sm">
                    Already have an account? <Link href="/login" className="text-emerald-600 hover:text-emerald-800 font-bold ml-1 transition-colors">Log in</Link>
                </p>
            </div>
        </div>
    );
}
