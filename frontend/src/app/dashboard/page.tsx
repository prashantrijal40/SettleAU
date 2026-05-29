"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    Camera, Loader2, Trash2, Pencil, Check, Mail, Phone, MapPin, Building,
    BadgeCheck, Inbox, MessageSquare, ArrowRight, PlusCircle, Sparkles,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useProfile } from '../../hooks/useProfile';
import { validateAustralianPhone, validateMaxLength } from '../../lib/validation';
import { ProfileStatsStrip } from './_components/ProfileStatsStrip';
import { ProfileCompletion } from './_components/ProfileCompletion';
import { useDashboardCounts } from './_components/DashboardCountsContext';
import { statusBadgeClass, timeAgo } from './_components/section-utils';

const API = process.env.NEXT_PUBLIC_API_URL;

export default function DashboardOverview() {
    const router = useRouter();
    const { showToast } = useToast();
    const { showConfirm } = useConfirm();
    const { profile, mutateProfile } = useProfile();
    const { summary } = useDashboardCounts();

    const [isEditingBio, setIsEditingBio] = useState(false);
    const [bioText, setBioText] = useState('');
    const [isEditingContact, setIsEditingContact] = useState(false);
    const [contactForm, setContactForm] = useState({ phone_number: '', location: '', company_name: '' });
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    useEffect(() => {
        if (profile) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setBioText(profile.bio || '');
            setContactForm({
                phone_number: profile.phone_number || '',
                location: profile.location || '',
                company_name: profile.company_name || '',
            });
        }
    }, [profile]);

    if (!profile) {
        return (
            <div className="flex items-center justify-center py-24 text-gray-500 dark:text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin" />
            </div>
        );
    }

    const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('access_token')}` });

    const handleSaveBio = async () => {
        const err = validateMaxLength(bioText, 5000, 'Bio');
        if (err) { showToast(err, 'error'); return; }
        try {
            await axios.put(`${API}/api/profile/`, { ...profile, bio: bioText }, { headers: authHeaders() });
            mutateProfile({ ...profile, bio: bioText }, false);
            setIsEditingBio(false);
            showToast('Bio updated successfully.', 'success');
        } catch { showToast('Failed to update bio.', 'error'); }
    };

    const handleSaveContact = async () => {
        const phoneErr = contactForm.phone_number.trim() ? validateAustralianPhone(contactForm.phone_number.trim()) : null;
        const locErr = validateMaxLength(contactForm.location, 255, 'Location');
        const coErr = validateMaxLength(contactForm.company_name, 255, 'Company name');
        if (phoneErr || locErr || coErr) { showToast((phoneErr || locErr || coErr) as string, 'error'); return; }
        try {
            const updated = { ...profile, ...contactForm };
            await axios.put(`${API}/api/profile/`, updated, { headers: authHeaders() });
            mutateProfile(updated, false);
            setIsEditingContact(false);
            showToast('Contact details updated.', 'success');
        } catch { showToast('Failed to update contact details.', 'error'); }
    };

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) { showToast('Please select a valid image file.', 'error'); return; }
        if (file.size > 5 * 1024 * 1024) { showToast('Image size must be less than 5MB.', 'error'); return; }
        const fd = new FormData();
        fd.append('profile_picture', file);
        setUploadingAvatar(true);
        try {
            const res = await axios.put(`${API}/api/profile/`, fd, { headers: { ...authHeaders(), 'Content-Type': 'multipart/form-data' } });
            mutateProfile({ ...profile, profile_picture: res.data.profile_picture }, true);
            showToast('Profile picture updated.', 'success');
        } catch { showToast('Failed to upload profile picture.', 'error'); }
        finally { setUploadingAvatar(false); }
    };

    const handleAvatarDelete = async () => {
        if (!(await showConfirm({ title: 'Remove Profile Picture', message: 'Remove your profile picture?', confirmText: 'Remove', type: 'danger' }))) return;
        setUploadingAvatar(true);
        try {
            await axios.put(`${API}/api/profile/`, { remove_profile_picture: 'true' }, { headers: authHeaders() });
            mutateProfile({ ...profile, profile_picture: null }, true);
            showToast('Profile picture removed.', 'success');
        } catch { showToast('Failed to remove profile picture.', 'error'); }
        finally { setUploadingAvatar(false); }
    };

    const initials = (profile.display_name || profile.first_name || 'U').slice(0, 2).toUpperCase();
    const pendingApplicants = summary?.applicants.pending ?? 0;
    const unreadInquiries = summary?.inquiries.unread ?? 0;
    const recentApplicants = summary?.recent_applicants ?? [];
    const recentInquiries = summary?.recent_inquiries ?? [];

    return (
        <div className="space-y-5 md:space-y-6">
            {/* Greeting */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                    <h1 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-slate-100 tracking-tight">
                        Welcome back, {profile.display_name || profile.first_name || 'there'}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-slate-400 font-medium mt-0.5">
                        Here&apos;s everything happening across your listings and activity.
                    </p>
                </div>
                <Link href="/post" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 active:scale-95 transition-all shadow-md">
                    <PlusCircle className="w-4 h-4" /> Post a listing
                </Link>
            </div>

            {/* KPI tiles */}
            <ProfileStatsStrip stats={[
                { id: 'listings', label: 'My listings', value: summary?.listings.total ?? 0, onClick: () => router.push('/dashboard/listings') },
                { id: 'received', label: 'Applicants', value: summary?.applicants.total ?? 0, urgent: pendingApplicants, onClick: () => router.push('/dashboard/applicants') },
                { id: 'inquiries', label: 'Inquiries', value: summary?.inquiries.total ?? 0, urgent: unreadInquiries, onClick: () => router.push('/dashboard/inquiries') },
                { id: 'saved', label: 'Saved listings', value: summary?.saved.total ?? 0, onClick: () => router.push('/dashboard/saved') },
            ]} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-start">
                {/* Left: editable identity */}
                <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-5 md:p-6 shadow-sm">
                    <div className="flex flex-col items-center">
                        <div className="relative w-24 h-24 md:w-28 md:h-28 rounded-full group overflow-hidden border-4 border-indigo-50/50 dark:border-slate-800 shadow-inner flex items-center justify-center bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-black text-3xl">
                            {profile.profile_picture ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={profile.profile_picture} alt={profile.display_name || 'Profile'} className="w-full h-full object-cover" />
                            ) : initials}
                            <div onClick={() => document.getElementById('dash-avatar-input')?.click()} className="absolute inset-0 bg-black/50 backdrop-blur-xs flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer" title="Upload profile picture">
                                <Camera className="w-6 h-6 mb-1" />
                                <span className="text-[10px] font-black uppercase tracking-wider">Upload</span>
                            </div>
                            {uploadingAvatar && (
                                <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white"><Loader2 className="w-7 h-7 animate-spin" /></div>
                            )}
                        </div>
                        <input id="dash-avatar-input" type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                        {profile.profile_picture && !uploadingAvatar && (
                            <button onClick={handleAvatarDelete} className="text-[10px] text-rose-500 hover:text-rose-600 font-bold hover:underline mt-2 flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Remove picture</button>
                        )}
                        <h2 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100 mt-3 flex items-center gap-1.5 text-center">
                            <span>{profile.display_name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'User Account'}</span>
                            {profile.is_verified && <BadgeCheck className="w-5 h-5 text-blue-500 shrink-0" />}
                        </h2>
                        <p className="text-[11px] text-gray-400 dark:text-slate-500 font-semibold tracking-wider uppercase mt-1 mb-4">
                            {profile.is_staff ? 'Administrator' : 'Community member'}
                        </p>
                    </div>

                    <ProfileCompletion
                        profile={profile}
                        onAddPhoto={() => document.getElementById('dash-avatar-input')?.click()}
                        onEditBio={() => setIsEditingBio(true)}
                        onEditContact={() => setIsEditingContact(true)}
                    />

                    {/* About */}
                    <div className="w-full border-t border-gray-100 dark:border-slate-800/80 pt-5 mt-5">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">About</span>
                            {!isEditingBio && <button onClick={() => setIsEditingBio(true)} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-bold flex items-center gap-1"><Pencil className="w-3.5 h-3.5" /> Edit</button>}
                        </div>
                        {isEditingBio ? (
                            <div className="space-y-3">
                                <textarea value={bioText} onChange={e => setBioText(e.target.value)} maxLength={5000} rows={4} className="w-full p-3 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 focus:outline-none" placeholder="Write a brief introduction about yourself…" />
                                <div className="flex justify-end gap-2">
                                    <button onClick={() => setIsEditingBio(false)} className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-50 dark:bg-slate-800 dark:text-slate-300 rounded-lg transition-colors">Cancel</button>
                                    <button onClick={handleSaveBio} className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-1 shadow-sm transition-colors"><Check className="w-3.5 h-3.5" /> Save</button>
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-600 dark:text-slate-300 font-medium leading-relaxed whitespace-pre-wrap">
                                {profile.bio || "No professional bio added yet. Click 'Edit' to tell SettleAU users about yourself."}
                            </p>
                        )}
                    </div>

                    {/* Contact */}
                    <div className="w-full border-t border-gray-100 dark:border-slate-800/80 pt-5 mt-5">
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Contact details</span>
                            {!isEditingContact && <button onClick={() => setIsEditingContact(true)} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-bold flex items-center gap-1"><Pencil className="w-3.5 h-3.5" /> Edit</button>}
                        </div>
                        {isEditingContact ? (
                            <div className="space-y-3">
                                <div><label className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase mb-1">Company / Org</label><input type="text" value={contactForm.company_name} onChange={e => setContactForm({ ...contactForm, company_name: e.target.value })} maxLength={255} className="w-full p-2.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500" placeholder="e.g. Acme Agency" /></div>
                                <div><label className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase mb-1">Phone number</label><input type="tel" value={contactForm.phone_number} onChange={e => setContactForm({ ...contactForm, phone_number: e.target.value })} maxLength={20} className="w-full p-2.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500" placeholder="04xx xxx xxx" /></div>
                                <div><label className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase mb-1">Location</label><input type="text" value={contactForm.location} onChange={e => setContactForm({ ...contactForm, location: e.target.value })} maxLength={255} className="w-full p-2.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500" placeholder="e.g. Sydney, NSW" /></div>
                                <div className="flex justify-end gap-2 pt-1">
                                    <button onClick={() => setIsEditingContact(false)} className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-50 dark:bg-slate-800 dark:text-slate-300 rounded-lg transition-colors">Cancel</button>
                                    <button onClick={handleSaveContact} className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-1 shadow-sm transition-colors"><Check className="w-3.5 h-3.5" /> Save</button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-3.5">
                                <ContactRow icon={<Mail className="w-4 h-4" />} label="Email" value={profile.contact_email || profile.email || '—'} />
                                <ContactRow icon={<Phone className="w-4 h-4" />} label="Phone" value={profile.phone_number || 'Not provided'} />
                                <ContactRow icon={<MapPin className="w-4 h-4" />} label="Location" value={profile.location || 'Not specified'} />
                                <ContactRow icon={<Building className="w-4 h-4" />} label="Organization" value={profile.company_name || 'Independent'} />
                            </div>
                        )}
                    </div>
                </div>

                {/* Right: needs attention + recent activity */}
                <div className="lg:col-span-7 space-y-5 md:space-y-6">
                    {/* Needs attention */}
                    <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 p-5 md:p-6 shadow-sm">
                        <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-gray-700 dark:text-slate-200 mb-4">
                            <Sparkles className="w-4 h-4 text-amber-500" /> Needs your attention
                        </h3>
                        {pendingApplicants === 0 && unreadInquiries === 0 ? (
                            <p className="text-sm text-gray-500 dark:text-slate-400 font-medium py-2">You&apos;re all caught up — no pending applicants or unread inquiries. 🎉</p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {pendingApplicants > 0 && (
                                    <AttentionCard href="/dashboard/applicants" icon={<Inbox className="w-5 h-5" />} tone="amber" count={pendingApplicants} label={`pending applicant${pendingApplicants === 1 ? '' : 's'}`} cta="Review" />
                                )}
                                {unreadInquiries > 0 && (
                                    <AttentionCard href="/dashboard/inquiries" icon={<MessageSquare className="w-5 h-5" />} tone="indigo" count={unreadInquiries} label={`unread inquir${unreadInquiries === 1 ? 'y' : 'ies'}`} cta="Open" />
                                )}
                            </div>
                        )}
                    </div>

                    {/* Recent applicants */}
                    <RecentList
                        title="Recent applicants"
                        href="/dashboard/applicants"
                        emptyText="No applicants yet."
                        items={recentApplicants.map(a => ({
                            key: `${a.listing_type}-${a.id}`,
                            primary: a.applicant_name || 'Anonymous',
                            secondary: a.listing_title,
                            badge: a.status,
                            time: a.applied_at || a.created_at,
                        }))}
                    />

                    {/* Recent inquiries */}
                    <RecentList
                        title="Recent inquiries"
                        href="/dashboard/inquiries"
                        emptyText="No inquiries yet."
                        items={recentInquiries.map(i => ({
                            key: `inq-${i.id}`,
                            primary: i.sender_name || i.contact_email || 'Anonymous',
                            secondary: i.listing_title,
                            badge: i.is_read ? undefined : 'New',
                            time: i.created_at,
                        }))}
                    />
                </div>
            </div>
        </div>
    );
}

function ContactRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <div className="flex items-start gap-3">
            <span className="text-gray-400 dark:text-slate-500 shrink-0 mt-0.5">{icon}</span>
            <div className="min-w-0">
                <span className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase">{label}</span>
                <span className="text-sm font-semibold text-gray-800 dark:text-slate-200 break-all">{value}</span>
            </div>
        </div>
    );
}

function AttentionCard({ href, icon, tone, count, label, cta }: { href: string; icon: React.ReactNode; tone: 'amber' | 'indigo'; count: number; label: string; cta: string }) {
    const tones = tone === 'amber'
        ? 'from-amber-50 to-orange-50 dark:from-amber-500/10 dark:to-orange-500/5 border-amber-200/60 dark:border-amber-500/25 text-amber-700 dark:text-amber-300'
        : 'from-indigo-50 to-violet-50 dark:from-indigo-500/10 dark:to-violet-500/5 border-indigo-200/60 dark:border-indigo-500/25 text-indigo-700 dark:text-indigo-300';
    return (
        <Link href={href} className={`group flex items-center gap-3 p-4 rounded-2xl border bg-gradient-to-br ${tones} transition-all hover:shadow-md`}>
            <span className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/70 dark:bg-slate-900/50">{icon}</span>
            <div className="min-w-0 flex-1">
                <div className="text-xl font-black tabular-nums leading-none">{count}</div>
                <div className="text-xs font-bold mt-0.5 truncate">{label}</div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-black shrink-0">{cta} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" /></span>
        </Link>
    );
}

interface RecentItem { key: string; primary: string; secondary: string; badge?: string; time?: string }

function RecentList({ title, href, items, emptyText }: { title: string; href: string; items: RecentItem[]; emptyText: string }) {
    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 md:px-6 py-4 border-b border-gray-100 dark:border-slate-800">
                <h3 className="text-sm font-black uppercase tracking-wider text-gray-700 dark:text-slate-200">{title}</h3>
                <Link href={href} className="inline-flex items-center gap-1 text-xs font-black text-indigo-600 dark:text-indigo-300 hover:underline">View all <ArrowRight className="w-3.5 h-3.5" /></Link>
            </div>
            {items.length === 0 ? (
                <p className="px-5 md:px-6 py-6 text-sm text-gray-500 dark:text-slate-400 font-medium">{emptyText}</p>
            ) : (
                <ul className="divide-y divide-gray-100 dark:divide-slate-800/80">
                    {items.map(it => (
                        <li key={it.key}>
                            <Link href={href} className="flex items-center gap-3 px-5 md:px-6 py-3 hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-gray-900 dark:text-slate-100 truncate">{it.primary}</span>
                                        {it.badge && (
                                            <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider shrink-0 ${it.badge === 'New' ? 'bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300' : statusBadgeClass(it.badge)}`}>{it.badge}</span>
                                        )}
                                    </div>
                                    <span className="block text-xs text-gray-500 dark:text-slate-400 truncate">{it.secondary}</span>
                                </div>
                                {it.time && <span className="text-[11px] text-gray-400 dark:text-slate-500 font-semibold shrink-0">{timeAgo(it.time)}</span>}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
