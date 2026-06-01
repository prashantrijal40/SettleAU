"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    Loader2, CheckCircle2, XCircle, KeyRound, Eye, EyeOff,
    UserCircle, ChevronLeft, Settings as SettingsIcon, Shield,
    ShieldCheck, ShieldAlert, Copy, Check
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useProfile } from '../../hooks/useProfile';
import { safeBack } from '../../components/BackNavigation';
import { validateAustralianPhone, validateMaxLength, isPasswordStrong, trimFormData } from '../../lib/validation';

export default function SettingsPage() {
    const router = useRouter();
    const { profile: swrProfile, profileLoading, isLoggedIn, mutateProfile } = useProfile();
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
    const { showToast } = useToast();

    // 2FA state
    const [is2FAEnabled, setIs2FAEnabled] = useState(false);
    const [checking2FA, setChecking2FA] = useState(true);
    const [show2FASetup, setShow2FASetup] = useState(false);
    const [setupStep, setSetupStep] = useState(1);
    const [setupPassword, setSetupPassword] = useState('');
    const [showSetupPassword, setShowSetupPassword] = useState(false);
    const [provisioningUri, setProvisioningUri] = useState('');
    const [totpSecret, setTotpSecret] = useState('');
    const [confirmOtp, setConfirmOtp] = useState('');
    const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
    const [copiedCodes, setCopiedCodes] = useState(false);
    const [setupLoading, setSetupLoading] = useState(false);

    // Disable 2FA state
    const [show2FADisable, setShow2FADisable] = useState(false);
    const [disablePassword, setDisablePassword] = useState('');
    const [showDisablePassword, setShowDisablePassword] = useState(false);
    const [disableOtp, setDisableOtp] = useState('');
    const [disableLoading, setDisableLoading] = useState(false);

    const [pwdCurrent, setPwdCurrent] = useState('');
    const [pwdNew, setPwdNew] = useState('');
    const [pwdConfirm, setPwdConfirm] = useState('');
    const [pwdShowCurrent, setPwdShowCurrent] = useState(false);
    const [pwdShowNew, setPwdShowNew] = useState(false);
    const [pwdShowConfirm, setPwdShowConfirm] = useState(false);
    const [pwdLoading, setPwdLoading] = useState(false);

    // Auth redirect
    useEffect(() => {
        if (!profileLoading && !isLoggedIn) {
            router.push('/login');
        }
    }, [profileLoading, isLoggedIn, router]);

    const fetch2FAStatus = async () => {
        setChecking2FA(true);
        try {
            const token = localStorage.getItem('access_token');
            const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/security/2fa/status/`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setIs2FAEnabled(res.data.is_enabled);
        } catch (err) {
            console.error("Failed to fetch 2FA status", err);
        } finally {
            setChecking2FA(false);
        }
    };

    useEffect(() => {
        if (isLoggedIn) {
            fetch2FAStatus();
        }
    }, [isLoggedIn]);

    // Sync SWR profile to local state and form data
    useEffect(() => {
        if (swrProfile) {
            setProfile(swrProfile);
            setFormData({
                first_name: swrProfile.first_name || '',
                last_name: swrProfile.last_name || '',
                display_name: swrProfile.display_name || '',
                location: swrProfile.location || '',
                phone_number: swrProfile.phone_number || '',
                contact_email: swrProfile.contact_email || '',
                company_name: swrProfile.company_name || '',
                show_email: swrProfile.show_email || false,
                show_phone: swrProfile.show_phone || false
            });
            setLoading(false);
        }
    }, [swrProfile]);

    // Legacy statusMessage effect removed

    const handleSaveProfile = async () => {
        const trimmed = trimFormData(formData as Record<string, unknown>) as typeof formData;

        const phoneError = trimmed.phone_number ? validateAustralianPhone(trimmed.phone_number) : null;
        const firstNameError = validateMaxLength(trimmed.first_name || '', 150, 'First name');
        const lastNameError = validateMaxLength(trimmed.last_name || '', 150, 'Last name');
        const displayNameError = validateMaxLength(trimmed.display_name || '', 150, 'Display name');
        const locationError = validateMaxLength(trimmed.location || '', 255, 'Location');
        const companyError = validateMaxLength(trimmed.company_name || '', 255, 'Company name');
        const firstError = phoneError || firstNameError || lastNameError || displayNameError || locationError || companyError;
        if (firstError) {
            showToast(firstError, 'error');
            return;
        }

        setSaveLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            const res = await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, trimmed, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const updatedProfile = {
                ...profile,
                ...formData,
                is_contact_email_verified: res.data.is_contact_email_verified
            };
            setProfile(updatedProfile);
            // Update the global SWR cache so AuthNav and other pages reflect changes instantly
            mutateProfile(updatedProfile, false);
            let successText = "Profile updated successfully!";
            if (formData.contact_email && !res.data.is_contact_email_verified) {
                successText += " A verification link has been sent to your new email.";
            }
            showToast(successText, 'success');
        } catch (err) {
            showToast("Failed to update profile. Please try again.", 'error');
        } finally {
            setSaveLoading(false);
        }
    };

    const handleChangePassword = async () => {
        if (!isPasswordStrong(pwdNew)) {
            showToast('Password must be at least 8 characters and include an uppercase letter, lowercase letter, and number.', 'error');
            return;
        }
        if (pwdNew !== pwdConfirm) {
            showToast("New passwords don't match.", 'error');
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
            showToast('Password updated successfully.', 'success');
            setPwdCurrent('');
            setPwdNew('');
            setPwdConfirm('');
        } catch (err: any) {
            showToast(err?.response?.data?.error || 'Failed to update password.', 'error');
        } finally {
            setPwdLoading(false);
        }
    };

    const handleStart2FASetup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!setupPassword) return;
        setSetupLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/security/2fa/enable/`, {
                password: setupPassword
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setProvisioningUri(res.data.provisioning_uri);
            setTotpSecret(res.data.secret);
            setSetupStep(2);
        } catch (err: any) {
            showToast(err?.response?.data?.error || 'Verification failed. Please check your password.', 'error');
        } finally {
            setSetupLoading(false);
        }
    };

    const handleConfirm2FASetup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!confirmOtp) return;
        setSetupLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/security/2fa/confirm/`, {
                otp_token: confirmOtp
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setRecoveryCodes(res.data.recovery_codes || []);
            setSetupStep(3);
            setIs2FAEnabled(true);
        } catch (err: any) {
            showToast(err?.response?.data?.error || 'Verification failed. Please check the code.', 'error');
        } finally {
            setSetupLoading(false);
        }
    };

    const handleDisable2FA = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!disablePassword || !disableOtp) return;
        setDisableLoading(true);
        try {
            const token = localStorage.getItem('access_token');
            await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/security/2fa/disable/`, {
                password: disablePassword,
                otp_token: disableOtp
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            showToast('2FA has been disabled successfully.', 'success');
            setShow2FADisable(false);
            setDisablePassword('');
            setDisableOtp('');
            setIs2FAEnabled(false);
        } catch (err: any) {
            showToast(err?.response?.data?.error || 'Failed to disable 2FA. Please verify your credentials.', 'error');
        } finally {
            setDisableLoading(false);
        }
    };

    const handleCopyCodes = () => {
        navigator.clipboard.writeText(recoveryCodes.join('\n'));
        setCopiedCodes(true);
        showToast('Recovery codes copied to clipboard!', 'success');
        setTimeout(() => setCopiedCodes(false), 2000);
    };

    const handleCloseSetupModal = () => {
        setShow2FASetup(false);
        setSetupStep(1);
        setSetupPassword('');
        setProvisioningUri('');
        setTotpSecret('');
        setConfirmOtp('');
        setRecoveryCodes([]);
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
                        onClick={() => safeBack(router, '/profile')}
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

                    {/* Floating toasts handle save messages */}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 mb-10">
                        <div className="space-y-6">
                            <h3 className="text-[10px] md:text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Basic Information</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">First Name</label>
                                    <input type="text" value={formData.first_name} onChange={e => setFormData({...formData, first_name: e.target.value})} maxLength={150} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="First Name" />
                                </div>
                                <div>
                                    <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Last Name</label>
                                    <input type="text" value={formData.last_name} onChange={e => setFormData({...formData, last_name: e.target.value})} maxLength={150} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Last Name" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Display Name</label>
                                <input type="text" value={formData.display_name} onChange={e => setFormData({...formData, display_name: e.target.value})} maxLength={150} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Username" />
                            </div>
                            <div>
                                <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Organisation / Company Name</label>
                                <input type="text" value={formData.company_name} onChange={e => setFormData({...formData, company_name: e.target.value})} maxLength={255} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Company Ltd." />
                            </div>
                            <div>
                                <label className="block text-gray-900 dark:text-slate-100 font-bold mb-2 text-xs md:text-sm">Location</label>
                                <input type="text" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} maxLength={255} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="Darwin, NT" />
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
                                <input type="tel" value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} maxLength={20} className="w-full p-3 md:p-4 bg-gray-50 dark:bg-slate-950 border-none rounded-xl md:rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 text-sm md:text-base" placeholder="+61 412 345 678 or 04xx xxx xxx" />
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

                        {/* Floating toasts handle password update messages */}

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

                    {/* Two-Factor Authentication (2FA) */}
                    <div className="mt-10 pt-8 border-t border-gray-100 dark:border-slate-800">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                    is2FAEnabled
                                        ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                        : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'
                                }`}>
                                    {is2FAEnabled ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                                </span>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100">
                                            Two-Factor Authentication (2FA)
                                        </h3>
                                        {checking2FA ? (
                                            <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                                        ) : (
                                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                                is2FAEnabled
                                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                                                    : 'bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-slate-400'
                                            }`}>
                                                {is2FAEnabled ? 'ENABLED' : 'DISABLED'}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium max-w-xl mt-0.5 leading-relaxed">
                                        Keep your account secure by requiring a 6-digit verification code from your authenticator app (Google Authenticator, Authy, etc.) when you log in.
                                    </p>
                                </div>
                            </div>
                            <div className="sm:self-center shrink-0">
                                {is2FAEnabled ? (
                                    <button
                                        onClick={() => setShow2FADisable(true)}
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-rose-200 dark:border-rose-955 text-rose-605 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 font-bold px-6 py-3 rounded-xl transition-all text-sm"
                                    >
                                        Disable 2FA
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => setShow2FASetup(true)}
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black px-6 py-3 rounded-xl transition-all shadow-md text-sm hover:-translate-y-0.5"
                                    >
                                        Enable 2FA
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Setup 2FA Modal */}
                    {show2FASetup && (
                        <div className="fixed inset-0 bg-slate-950/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl w-full max-w-md p-6 md:p-8 shadow-2xl relative overflow-hidden transition-all duration-300">
                                <div className="text-center mb-6">
                                    <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 flex items-center justify-center gap-2">
                                        <ShieldCheck className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                                        Enable Two-Factor Security
                                    </h3>
                                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                                        Step {setupStep} of 3
                                    </p>
                                </div>

                                {setupStep === 1 && (
                                    <form onSubmit={handleStart2FASetup} className="space-y-4">
                                        <p className="text-sm text-gray-600 dark:text-slate-300 font-medium">
                                            To set up two-factor authentication, please enter your password to confirm your identity.
                                        </p>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-2">Password</label>
                                            <div className="relative">
                                                <input
                                                    type={showSetupPassword ? 'text' : 'password'}
                                                    value={setupPassword}
                                                    onChange={e => setSetupPassword(e.target.value)}
                                                    required
                                                    placeholder="Enter your current password"
                                                    className="w-full p-3.5 pr-11 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 text-sm"
                                                />
                                                <button type="button" onClick={() => setShowSetupPassword(s => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 transition-colors">
                                                    {showSetupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="flex gap-3 pt-2">
                                            <button
                                                type="button"
                                                onClick={handleCloseSetupModal}
                                                className="w-1/2 border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 font-bold py-3 rounded-xl text-sm transition-all"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={setupLoading || !setupPassword}
                                                className="w-1/2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2"
                                            >
                                                {setupLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                                                Continue
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {setupStep === 2 && (
                                    <form onSubmit={handleConfirm2FASetup} className="space-y-4">
                                        <div className="space-y-3">
                                            <p className="text-xs md:text-sm text-gray-600 dark:text-slate-300 font-semibold text-center">
                                                Scan this QR code in your Authenticator app.
                                            </p>
                                            <div className="flex justify-center bg-white p-4 rounded-2xl border border-gray-100 max-w-[180px] mx-auto">
                                                <img
                                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(provisioningUri)}`}
                                                    alt="2FA QR Code"
                                                    className="w-full h-auto"
                                                    crossOrigin="anonymous"
                                                />
                                            </div>
                                            <div className="p-3 bg-gray-50 dark:bg-slate-950 rounded-xl text-center">
                                                <p className="text-[10px] text-gray-400 dark:text-slate-500 uppercase tracking-widest font-black">
                                                    Manual Secret Key
                                                </p>
                                                <p className="text-xs font-mono font-bold text-gray-800 dark:text-slate-200 tracking-wider break-all mt-1 select-all">
                                                    {totpSecret}
                                                </p>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-2">
                                                Enter 6-digit verification code
                                            </label>
                                            <input
                                                type="text"
                                                value={confirmOtp}
                                                onChange={e => setConfirmOtp(e.target.value.replace(/\D/g, ''))}
                                                required
                                                maxLength={6}
                                                placeholder="e.g. 123456"
                                                className="w-full p-3.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-slate-100 font-mono font-bold tracking-widest text-center text-lg placeholder-gray-400 dark:placeholder-slate-500 placeholder:tracking-normal"
                                            />
                                        </div>

                                        <div className="flex gap-3 pt-2">
                                            <button
                                                type="button"
                                                onClick={() => setSetupStep(1)}
                                                className="w-1/3 border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 font-bold py-3 rounded-xl text-sm transition-all"
                                            >
                                                Back
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={setupLoading || confirmOtp.length !== 6}
                                                className="w-2/3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2"
                                            >
                                                {setupLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                                                Verify & Activate
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {setupStep === 3 && (
                                    <div className="space-y-4">
                                        <div className="bg-emerald-50 dark:bg-emerald-500/10 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-500/20 text-center">
                                            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
                                            <p className="text-sm font-black text-emerald-800 dark:text-emerald-300">
                                                Two-Factor Authentication Enabled
                                            </p>
                                        </div>
                                        
                                        <div className="space-y-2">
                                            <p className="text-xs text-gray-500 dark:text-slate-400 font-medium leading-relaxed text-center">
                                                Please write down or copy these backup recovery codes. You can use them to log in if you lose access to your authenticator app. <strong>They will not be shown again.</strong>
                                            </p>
                                            <div className="grid grid-cols-2 gap-2 bg-gray-50 dark:bg-slate-950 p-4 rounded-2xl font-mono text-xs text-center border border-gray-100 dark:border-slate-800">
                                                {recoveryCodes.map((code, idx) => (
                                                    <div key={idx} className="p-1 font-bold text-gray-800 dark:text-slate-200">
                                                        {code}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="flex gap-3 pt-2">
                                            <button
                                                onClick={handleCopyCodes}
                                                className="w-1/2 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 font-bold py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2"
                                            >
                                                {copiedCodes ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                                                {copiedCodes ? 'Copied!' : 'Copy Codes'}
                                            </button>
                                            <button
                                                onClick={handleCloseSetupModal}
                                                className="w-1/2 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-3 rounded-xl text-sm transition-all"
                                            >
                                                Done
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Disable 2FA Modal */}
                    {show2FADisable && (
                        <div className="fixed inset-0 bg-slate-950/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                            <form onSubmit={handleDisable2FA} className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-3xl w-full max-w-md p-6 md:p-8 shadow-2xl relative overflow-hidden transition-all duration-300 space-y-4">
                                <div className="text-center mb-6">
                                    <h3 className="text-lg md:text-xl font-black text-rose-600 dark:text-rose-400 flex items-center justify-center gap-2">
                                        <XCircle className="w-6 h-6 text-rose-600 dark:text-rose-400" />
                                        Disable Two-Factor Security
                                    </h3>
                                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                                        This will reduce your account security.
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-2">Password</label>
                                    <div className="relative">
                                        <input
                                            type={showDisablePassword ? 'text' : 'password'}
                                            value={disablePassword}
                                            onChange={e => setDisablePassword(e.target.value)}
                                            required
                                            placeholder="Enter your current password"
                                            className="w-full p-3.5 pr-11 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-rose-500 text-gray-900 dark:text-slate-100 font-medium placeholder-gray-400 dark:placeholder-slate-500 text-sm"
                                        />
                                        <button type="button" onClick={() => setShowDisablePassword(s => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 transition-colors">
                                            {showDisablePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-2">Verification Code</label>
                                    <input
                                        type="text"
                                        value={disableOtp}
                                        onChange={e => setDisableOtp(e.target.value.replace(/\D/g, ''))}
                                        required
                                        maxLength={6}
                                        placeholder="e.g. 123456"
                                        className="w-full p-3.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-rose-500 text-gray-900 dark:text-slate-100 font-mono font-bold tracking-widest text-center text-lg placeholder-gray-400 dark:placeholder-slate-500 placeholder:tracking-normal"
                                    />
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => { setShow2FADisable(false); setDisablePassword(''); setDisableOtp(''); }}
                                        className="w-1/2 border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 font-bold py-3 rounded-xl text-sm transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={disableLoading || !disablePassword || disableOtp.length !== 6}
                                        className="w-1/2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-black py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2"
                                    >
                                        {disableLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                                        Disable Security
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
