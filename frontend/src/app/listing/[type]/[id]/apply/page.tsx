"use client";
import { useEffect, useState, Suspense } from 'react';
import axios from 'axios';
import { useParams, useRouter } from 'next/navigation';
import {
    ArrowLeft, Briefcase, Home, Send, Loader2, CheckCircle2, AlertCircle,
    Mail, Phone, Upload, Calendar, FileText, Clock, DollarSign, BadgeInfo,
} from 'lucide-react';
import { validateAustralianPhone, validateMaxLength, validateFutureDate } from '../../../../../lib/validation';
import { canGoBackInApp } from '../../../../../components/BackNavigation';

function ApplyContent() {
    const params = useParams();
    const router = useRouter();
    const type = (params.type as string) || 'job';
    const id = params.id as string;
    const isJob = type === 'job';

    const [listing, setListing] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string>('');
    const [success, setSuccess] = useState(false);

    // Common
    const [phone, setPhone] = useState('');
    const [contactEmail, setContactEmail] = useState('');

    // Job fields
    const [coverLetter, setCoverLetter] = useState('');
    const [yearsExperience, setYearsExperience] = useState('');
    const [availableStart, setAvailableStart] = useState('');
    const [resume, setResume] = useState<File | null>(null);

    // Room fields
    const [message, setMessage] = useState('');
    const [occupation, setOccupation] = useState('');
    const [monthlyIncome, setMonthlyIncome] = useState('');
    const [moveInDate, setMoveInDate] = useState('');

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            router.push(`/login?redirect=/listing/${type}/${id}/apply`);
            return;
        }

        Promise.all([
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/${isJob ? 'jobs' : 'rooms'}/${id}/`),
            axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, { headers: { Authorization: `Bearer ${token}` } }),
        ])
        .then(([listingRes, profRes]) => {
            setListing(listingRes.data);
            setProfile(profRes.data);
            // Pre-fill from profile
            if (profRes.data.phone_number) setPhone(profRes.data.phone_number);
            if (profRes.data.contact_email) setContactEmail(profRes.data.contact_email);
            else if (profRes.data.email) setContactEmail(profRes.data.email);
            setLoading(false);
        })
        .catch(err => {
            console.error(err);
            if (err.response?.status === 401) {
                localStorage.removeItem('access_token');
                router.push('/login');
                return;
            }
            setError('Failed to load listing.');
            setLoading(false);
        });
    }, [type, id, isJob, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const phoneError = phone.trim() ? validateAustralianPhone(phone.trim()) : null;
        if (phoneError) { setError(phoneError); return; }

        if (isJob) {
            const clError = validateMaxLength(coverLetter, 3000, 'Cover letter');
            if (clError) { setError(clError); return; }
            const dateError = availableStart ? validateFutureDate(availableStart, 'Available start date') : null;
            if (dateError) { setError(dateError); return; }
        } else {
            const msgError = validateMaxLength(message, 3000, 'Message');
            if (msgError) { setError(msgError); return; }
            const dateError = moveInDate ? validateFutureDate(moveInDate, 'Move-in date') : null;
            if (dateError) { setError(dateError); return; }
        }

        setSubmitting(true);
        const token = localStorage.getItem('access_token');
        if (!token) {
            router.push(`/login?redirect=/listing/${type}/${id}/apply`);
            return;
        }

        const formData = new FormData();
        formData.append('phone', phone);
        formData.append('contact_email', contactEmail);

        if (isJob) {
            formData.append('cover_letter', coverLetter);
            formData.append('years_experience', yearsExperience);
            if (availableStart) formData.append('available_start', availableStart);
            if (resume) formData.append('resume', resume);
        } else {
            formData.append('message', message);
            formData.append('occupation', occupation);
            formData.append('monthly_income', monthlyIncome);
            if (moveInDate) formData.append('move_in_date', moveInDate);
        }

        try {
            await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/api/${isJob ? 'jobs' : 'rooms'}/${id}/apply/`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'multipart/form-data',
                    },
                }
            );
            setSuccess(true);
            setTimeout(() => {
                // Replace the apply page in history so the user can't tap "back" into it.
                router.replace(`/profile?tab=${isJob ? 'applications' : 'room-applications'}`);
            }, 1500);
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.detail || 'Failed to submit application. Please try again.');
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950">
                <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
            </div>
        );
    }

    if (!listing) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400 font-bold">
                Listing not found.
            </div>
        );
    }

    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 px-4">
                <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 p-8 md:p-10 text-center">
                    <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-5">
                        <CheckCircle2 className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-2">Application sent!</h2>
                    <p className="text-gray-500 dark:text-slate-400 font-medium text-sm">
                        Redirecting to your applications...
                    </p>
                </div>
            </div>
        );
    }

    const labelCls = "block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2";
    // Per-axis padding so a responsive shorthand can never reset the left padding and let the leading icon overlap the text.
    const inputCls = "w-full py-3 md:py-3.5 px-3 md:px-3.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow";
    const inputWithIconCls = "w-full py-3 md:py-3.5 pl-11 pr-3 md:pr-3.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow";

    // Pop history (rather than push another listing entry) so the back button
    // walks the user to wherever they came from instead of looping into apply.
    // When there's no in-app history (deep link), replace into the listing so the
    // visitor lands on something useful instead of leaving the site.
    const goBackToListing = () => {
        if (canGoBackInApp()) {
            router.back();
        } else {
            router.replace(`/listing/${type}/${id}`);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-12 px-4">
            <div className="max-w-3xl mx-auto">
                <button
                    type="button"
                    onClick={goBackToListing}
                    className="mb-6 inline-flex items-center text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 font-bold transition-colors group"
                >
                    <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
                    Back to listing
                </button>

                {/* Listing summary card */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 p-5 md:p-6 mb-6">
                    <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                            isJob
                                ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                                : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                        }`}>
                            {isJob ? <Briefcase className="w-6 h-6" /> : <Home className="w-6 h-6" />}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-1">
                                Applying for {isJob ? 'Job' : 'Room'}
                            </p>
                            <h1 className="text-lg md:text-2xl font-black text-gray-900 dark:text-slate-100 leading-tight break-words">
                                {listing.title}
                            </h1>
                            <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium mt-1">
                                {listing.location}
                                {isJob && listing.salary_range && <span className="ml-2">• {listing.salary_range}</span>}
                                {!isJob && listing.price_per_week && <span className="ml-2">• ${listing.price_per_week}/wk</span>}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 p-5 md:p-8 space-y-6">
                    {error && (
                        <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50 text-rose-700 dark:text-rose-300">
                            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            <p className="text-sm font-bold">{error}</p>
                        </div>
                    )}

                    {/* Contact info — common */}
                    <div>
                        <h3 className="flex items-center gap-2 text-sm md:text-base font-black text-gray-900 dark:text-slate-100 mb-1">
                            <BadgeInfo className="w-4 h-4 text-indigo-500" /> Contact information
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-slate-400 mb-4 font-medium">How the {isJob ? 'employer' : 'host'} will reach you. Pre-filled from your profile.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className={labelCls}>Email <span className="text-rose-500">*</span></label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
                                    <input type="email" required value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="you@example.com" className={inputWithIconCls} />
                                </div>
                            </div>
                            <div>
                                <label className={labelCls}>Phone</label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
                                    <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+61 412 345 678 or 04xx xxx xxx" maxLength={20} className={inputWithIconCls} />
                                </div>
                            </div>
                        </div>
                    </div>

                    {isJob ? (
                        <>
                            {/* Job-specific */}
                            <div>
                                <h3 className="flex items-center gap-2 text-sm md:text-base font-black text-gray-900 dark:text-slate-100 mb-1">
                                    <FileText className="w-4 h-4 text-indigo-500" /> Cover letter
                                </h3>
                                <p className="text-xs text-gray-500 dark:text-slate-400 mb-4 font-medium">Tell the employer why you're a good fit.</p>
                                <textarea
                                    value={coverLetter}
                                    onChange={e => setCoverLetter(e.target.value)}
                                    placeholder="I'm excited to apply for this role because..."
                                    rows={6}
                                    maxLength={3000}
                                    className={`${inputCls} resize-y min-h-[140px]`}
                                />
                                <p className="text-right text-xs text-gray-400 dark:text-slate-500 mt-1">{coverLetter.length} / 3000</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelCls}>Years of experience</label>
                                    <div className="relative">
                                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
                                        <input type="text" value={yearsExperience} onChange={e => setYearsExperience(e.target.value)} placeholder="e.g. 3 years" className={inputWithIconCls} />
                                    </div>
                                </div>
                                <div>
                                    <label className={labelCls}>Available to start</label>
                                    <div className="relative">
                                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
                                        <input type="date" value={availableStart} onChange={e => setAvailableStart(e.target.value)} className={inputWithIconCls} />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className={labelCls}>Resume / CV</label>
                                <label className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-slate-950 border border-dashed border-gray-300 dark:border-slate-700 rounded-xl cursor-pointer hover:border-indigo-500 dark:hover:border-indigo-400 transition-colors">
                                    <Upload className="w-5 h-5 text-indigo-500" />
                                    <div className="flex-1 min-w-0">
                                        {resume ? (
                                            <p className="text-sm font-bold text-gray-900 dark:text-slate-100 truncate">{resume.name}</p>
                                        ) : (
                                            <p className="text-sm font-bold text-gray-700 dark:text-slate-300">Upload your resume</p>
                                        )}
                                        <p className="text-[11px] text-gray-500 dark:text-slate-400 font-medium mt-0.5">PDF, DOC, or DOCX</p>
                                    </div>
                                    <input
                                        type="file"
                                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                        onChange={e => setResume(e.target.files?.[0] || null)}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                        </>
                    ) : (
                        <>
                            {/* Room-specific */}
                            <div>
                                <h3 className="flex items-center gap-2 text-sm md:text-base font-black text-gray-900 dark:text-slate-100 mb-1">
                                    <FileText className="w-4 h-4 text-indigo-500" /> About you
                                </h3>
                                <p className="text-xs text-gray-500 dark:text-slate-400 mb-4 font-medium">Help the host get to know you — lifestyle, work, etc.</p>
                                <textarea
                                    value={message}
                                    onChange={e => setMessage(e.target.value)}
                                    placeholder="Hi, I'm a quiet professional looking for a long-term place..."
                                    rows={5}
                                    maxLength={3000}
                                    className={`${inputCls} resize-y min-h-[120px]`}
                                />
                                <p className="text-right text-xs text-gray-400 dark:text-slate-500 mt-1">{message.length} / 3000</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelCls}>Occupation</label>
                                    <div className="relative">
                                        <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
                                        <input type="text" value={occupation} onChange={e => setOccupation(e.target.value)} placeholder="Software Engineer" maxLength={120} className={inputWithIconCls} />
                                    </div>
                                </div>
                                <div>
                                    <label className={labelCls}>Monthly income</label>
                                    <div className="relative">
                                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
                                        <input type="text" value={monthlyIncome} onChange={e => setMonthlyIncome(e.target.value)} placeholder="$5,000" className={inputWithIconCls} />
                                    </div>
                                </div>
                                <div className="md:col-span-2">
                                    <label className={labelCls}>Preferred move-in date</label>
                                    <div className="relative">
                                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500" />
                                        <input type="date" value={moveInDate} onChange={e => setMoveInDate(e.target.value)} className={inputWithIconCls} />
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row gap-3 justify-end">
                        <button
                            type="button"
                            onClick={goBackToListing}
                            className="px-5 py-3 rounded-xl text-sm font-black text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-center transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting || !contactEmail.trim()}
                            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-md shadow-indigo-500/20 active:scale-[0.98]"
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" /> Sending...
                                </>
                            ) : (
                                <>
                                    <Send className="w-4 h-4" /> Submit application
                                </>
                            )}
                        </button>
                    </div>
                </form>

                <p className="text-[11px] md:text-xs text-center text-gray-400 dark:text-slate-500 mt-6 font-medium">
                    By submitting, you agree to share your details with the listing owner.
                </p>
            </div>
        </div>
    );
}

export default function ApplyPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-gray-50 dark:bg-slate-950" />}>
            <ApplyContent />
        </Suspense>
    );
}
