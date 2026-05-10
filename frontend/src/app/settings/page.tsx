"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    Loader2, CheckCircle2, XCircle, KeyRound, Eye, EyeOff,
    UserCircle, ChevronLeft, Settings as SettingsIcon, Shield
} from 'lucide-react';

export default function SettingsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<any>({});
    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        display_name: '',
        location: '',
        phone_number: '',
        contact_email: '',
        company_name: '',
        show_email: false,
        show_phone: false
    });
    const [saveLoading, setSaveLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

    const [pwdCurrent, setPwdCurrent] = useState('');
    const [pwdNew, setPwdNew] = useState('');
    const [pwdConfirm, setPwdConfirm] = useState('');
    const [pwdShowCurrent, setPwdShowCurrent] = useState(false);
    const [pwdShowNew, setPwdShowNew] = useState(false);
    const [pwdShowConfirm, setPwdShowConfirm] = useState(false);
    const [pwdLoading, setPwdLoading] = useState(false);
    const [pwdMessage, setPwdMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            router.push('/login');
            return;
        }
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => {
                setProfile(res.data);
                setFormData({
                    first_name: res.data.first_name || '',
                    last_name: res.data.last_name || '',
                    display_name: res.data.display_name || '',
                    location: res.data.location || '',
                    phone_number: res.data.phone_number || '',
                    contact_email: res.data.contact_email || '',
                    company_name: res.data.company_name || '',
                    show_email: res.data.show_email || false,
                    show_phone: res.data.show_phone || false
                });
                setLoading(false);
            })
            .catch(err => {
                if (err.response?.status === 401) {
                    localStorage.removeItem('access_token');
                    router.push('/login');
                }
                setLoading(false);
            });
    }, [router]);

    useEffect(() => {
        if (statusMessage && statusMessage.type === 'success') {
            const timer = setTimeout(() => setStatusMessage(null), 5000);
            return () => clearTimeout(timer);
        }
    }, [statusMessage]);

    const handleSaveProfile = async () => {
        setSaveLoading(true);
        setStatusMessage(null);
        try {
            const token = localStorage.getItem('access_token');
            const res = await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, formData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setProfile({
                ...profile,
                ...formData,
                is_contact_email_verified: res.data.is_contact_email_verified
            });
            let successText = "Profile updated successfully!";
            if (formData.contact_email && !res.data.is_contact_email_verified) {
                successText += " A verification link has been sent to your new email.";
            }
            setStatusMessage({ type: 'success', text: successText });
        } catch (err) {
            setStatusMessage({ type: 'error', text: "Failed to update profile. Please try again." });
        } finally {
            setSaveLoading(false);
        }
    };

    const handleChangePassword = async () => {
        setPwdMessage(null);
        if (pwdNew.length < 8) {
            setPwdMessage({ type: 'error', text: 'New password must be at least 8 characters.' });
            return;
        }
        if (pwdNew !== pwdConfirm) {
            setPwdMessage({ type: 'error', text: "New passwords don't match." });
            return;
        }
        setPwdLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/api/change-password/`,
                { current_password: pwdCurrent, new_password: pwdNew, confirm_password: pwdConfirm },
                { headers: { Authorization: `Bearer ${token}` } },
            );
            setPwdMessage({ type: 'success', text: 'Password updated successfully.' });
            setPwdCurrent('');
            setPwdNew('');
            setPwdConfirm('');
        } catch (err: any) {
            setPwdMessage({ type: 'error', text: err?.response?.data?.error || 'Failed to update password.' });
        } finally {
            setPwdLoading(false);
        }
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400 font-bold">Loading settings...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-12 px-4 font-sans">
            <div className="max-w-4xl mx-auto">
                {/* Header bar */}
                <div className="flex items-center justify-between mb-6 md:mb-8">
                    <button
                        onClick={() => router.back()}
                        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                    >
                        <ChevronLeft className="w-4 h-4" /> Back
                    </button>
                    <Link href="/profile" className="inline-flex items-center gap-2 text-sm font-bold text-indigo-600 dark:text-indigo-300 hover:underline">
                        <UserCircle className="w-4 h-4" /> Profile
                    </Link>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-6 md:p-10 shadow-sm">
                    <div className="flex items-center gap-3 mb-1">
                        <span className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                            <SettingsIcon className="w-5 h-5" />
                        </span>
                        <h1 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100">Settings</h1>
                    </div>
                    <p className="text-sm md:text-base text-gray-500 dark:text-slate-400 font-medium mb-6 md:mb-8">Manage your profile, contact details and password.</p>

                    {statusMessage && (
                        <div className={`mb-6 p-4 rounded-xl md:rounded-2xl flex items-center shadow-lg animate-in fade-in slide-in-from-top-4 duration-300 ${statusMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
                            {statusMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 mr-3 shrink-0" /> : <XCircle className="w-5 h-5 mr-3 shrink-0" />}
                            <span className="font-bold text-xs md:text-sm">{statusMessage.text}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 mb-10">
                        <div className="space-y-6">
                            <h3 className="text-[10px] md:text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Basic Information</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">First Name</label>
                                    <input type="text" value={formData.first_name} onChange={e => setFormData({...formData, first_name: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="First Name" />
                                </div>
                                <div>
                                    <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Last Name</label>
                                    <input type="text" value={formData.last_name} onChange={e => setFormData({...formData, last_name: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Last Name" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Display Name</label>
                                <input type="text" value={formData.display_name} onChange={e => setFormData({...formData, display_name: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Username" />
                            </div>
                            <div>
                                <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Organisation / Company Name</label>
                                <input type="text" value={formData.company_name} onChange={e => setFormData({...formData, company_name: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Company Ltd." />
                            </div>
                            <div>
                                <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Location</label>
                                <input type="text" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Darwin, NT" />
                            </div>
                        </div>

                        <div className="space-y-6">
                            <h3 className="text-[10px] md:text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Contact & Privacy</h3>
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-gray-900 dark:text-slate-100 font-bold text-xs md:text-sm">Contact Email</label>
                                    {profile.is_contact_email_verified ? (
                                        <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">VERIFIED</span>
                                    ) : formData.contact_email && (
                                        <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold">UNVERIFIED</span>
                                    )}
                                </div>
                                <input type="email" value={formData.contact_email} onChange={e => setFormData({...formData, contact_email: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="contact@example.com" />
                                <div className="flex items-center mt-3">
                                    <input type="checkbox" id="show_email" checked={formData.show_email} onChange={e => setFormData({...formData, show_email: e.target.checked})} className="w-4 h-4 md:w-5 md:h-5 rounded border-gray-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500" />
                                    <label htmlFor="show_email" className="ml-2 text-xs md:text-sm text-gray-900 dark:text-slate-100 font-bold">Show email publicly on listings</label>
                                </div>
                            </div>

                            <div>
                                <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Phone Number</label>
                                <input type="text" value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="+61 XXX XXX XXX" />
                                <div className="flex items-center mt-3">
                                    <input type="checkbox" id="show_phone" checked={formData.show_phone} onChange={e => setFormData({...formData, show_phone: e.target.checked})} className="w-4 h-4 md:w-5 md:h-5 rounded border-gray-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500" />
                                    <label htmlFor="show_phone" className="ml-2 text-xs md:text-sm text-gray-900 dark:text-slate-100 font-bold">Show phone publicly on listings</label>
                                </div>
                            </div>

                            <div className="p-4 md:p-6 bg-indigo-50 dark:bg-indigo-500/10 rounded-2xl md:rounded-3xl border border-indigo-100 dark:border-indigo-500/20">
                                <p className="text-[10px] md:text-xs text-indigo-700 dark:text-indigo-300 font-bold leading-relaxed flex items-start gap-2">
                                    <Shield className="w-4 h-4 mt-0.5 shrink-0" />
                                    <span><strong>Privacy Tip:</strong> Only verified contact information can be shared with other users. If you change your contact email, a new verification link will be sent.</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col items-center pt-6 border-t border-gray-100 dark:border-slate-800">
                        <button
                            onClick={handleSaveProfile}
                            disabled={saveLoading}
                            className="w-full md:w-auto bg-indigo-600 text-white font-black py-4 px-12 md:px-20 rounded-xl md:rounded-2xl hover:bg-indigo-700 transition-all shadow-xl hover:shadow-indigo-200 hover:-translate-y-1 disabled:opacity-50 flex items-center justify-center"
                        >
                            {saveLoading && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                            {saveLoading ? 'Updating Profile...' : 'Save Changes'}
                        </button>
                    </div>

                    {/* Change Password */}
                    <div className="mt-10 pt-8 border-t border-gray-100 dark:border-slate-800">
                        <div className="flex items-center gap-3 mb-2">
                            <span className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                                <KeyRound className="w-5 h-5" />
                            </span>
                            <div>
                                <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100">Change Password</h3>
                                <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Update your account password. Use at least 8 characters.</p>
                            </div>
                        </div>

                        {pwdMessage && (
                            <div className={`mt-4 p-3 rounded-xl flex items-start gap-2 text-xs md:text-sm font-bold ${
                                pwdMessage.type === 'success'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30'
                                    : 'bg-rose-50 text-rose-700 border border-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30'
                            }`}>
                                {pwdMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <XCircle className="w-4 h-4 mt-0.5 shrink-0" />}
                                <span>{pwdMessage.text}</span>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
                            <div>
                                <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Current Password</label>
                                <div className="relative">
                                    <input
                                        type={pwdShowCurrent ? 'text' : 'password'}
                                        value={pwdCurrent}
                                        onChange={e => setPwdCurrent(e.target.value)}
                                        placeholder="••••••••"
                                        autoComplete="current-password"
                                        className="w-full p-3 md:p-3.5 pr-11 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-shadow"
                                    />
                                    <button type="button" onClick={() => setPwdShowCurrent(s => !s)} aria-label={pwdShowCurrent ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                        {pwdShowCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">New Password</label>
                                <div className="relative">
                                    <input
                                        type={pwdShowNew ? 'text' : 'password'}
                                        value={pwdNew}
                                        onChange={e => setPwdNew(e.target.value)}
                                        placeholder="At least 8 characters"
                                        autoComplete="new-password"
                                        className="w-full p-3 md:p-3.5 pr-11 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-shadow"
                                    />
                                    <button type="button" onClick={() => setPwdShowNew(s => !s)} aria-label={pwdShowNew ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                        {pwdShowNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Confirm New Password</label>
                                <div className="relative">
                                    <input
                                        type={pwdShowConfirm ? 'text' : 'password'}
                                        value={pwdConfirm}
                                        onChange={e => setPwdConfirm(e.target.value)}
                                        placeholder="Re-enter new password"
                                        autoComplete="new-password"
                                        className={`w-full p-3 md:p-3.5 pr-11 bg-gray-50 dark:bg-slate-950 border rounded-xl focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-shadow ${
                                            pwdConfirm && pwdConfirm !== pwdNew
                                                ? 'border-rose-300 dark:border-rose-500/50'
                                                : 'border-gray-200 dark:border-slate-700'
                                        }`}
                                    />
                                    <button type="button" onClick={() => setPwdShowConfirm(s => !s)} aria-label={pwdShowConfirm ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                        {pwdShowConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                {pwdConfirm && pwdConfirm !== pwdNew && (
                                    <p className="mt-1.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">Passwords don't match.</p>
                                )}
                            </div>
                        </div>

                        <div className="mt-5 flex flex-col md:flex-row md:justify-end gap-2">
                            <button
                                onClick={handleChangePassword}
                                disabled={pwdLoading || !pwdNew || pwdNew !== pwdConfirm}
                                className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black px-8 py-3 rounded-xl shadow-md transition-all"
                            >
                                {pwdLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                                {pwdLoading ? 'Updating...' : 'Update Password'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
