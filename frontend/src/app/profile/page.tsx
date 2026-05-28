"use client";
import { useEffect, useState, Suspense, useCallback, useMemo } from 'react';
import axios from 'axios';
import { useRouter, useSearchParams } from 'next/navigation';
import ListingCard from '../../components/ListingCard';
import { UserProfile, Listing, Application, RoomApplication, ReceivedApplication, MarketplaceInquiry } from '../../types';
import { PlusCircle, UserCircle, MessageCircle, Trash2, CheckCircle2, XCircle, Briefcase, Home, Eye, BadgeCheck, Clock, Pencil, Lock, Unlock, Layers, FileText, Search, X, Settings, Inbox, Shield, ChevronRight, AlertTriangle, Mail, Phone, MapPin, Building, Camera, Upload, Check, Loader2, MessageSquare, ShoppingBag, Car, Wrench, Calendar } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useProfile } from '../../hooks/useProfile';
import { validateAustralianPhone, validateMaxLength } from '../../lib/validation';
import { InquiriesPanel } from './_components/InquiriesPanel';
import { ProfileStatsStrip } from './_components/ProfileStatsStrip';

const ALLOWED_TABS = ['listings', 'applications', 'room-applications', 'received', 'inquiries', 'saved', 'reports'] as const;
type TabId = typeof ALLOWED_TABS[number];

function ProfileDashboardContent() {
    const searchParams = useSearchParams();
    const { showToast } = useToast();
    const { showConfirm } = useConfirm();
    const initialTab: TabId = (() => {
        const t = searchParams.get('tab');
        return (ALLOWED_TABS as readonly string[]).includes(t || '') ? (t as TabId) : 'listings';
    })();

    const [listings, setListings] = useState<Listing[]>([]);
    const [applications, setApplications] = useState<Application[]>([]);
    const [roomApplications, setRoomApplications] = useState<RoomApplication[]>([]);
    const [savedListings, setSavedListings] = useState<Listing[]>([]);
    const [receivedApps, setReceivedApps] = useState<ReceivedApplication[]>([]);
    const [reports, setReports] = useState<any[]>([]);
    const [inquiries, setInquiries] = useState<MarketplaceInquiry[]>([]);
    const [inquiriesLoading, setInquiriesLoading] = useState(true);

    const fetchInquiries = useCallback(async () => {
        const token = localStorage.getItem('access_token');
        if (!token) return;
        try {
            const res = await axios.get<{ total: number; results: MarketplaceInquiry[] }>(
                `${process.env.NEXT_PUBLIC_API_URL}/api/marketplace/inquiries/mine/`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setInquiries(res.data.results || []);
        } catch (err) {
            console.error('Failed to load inquiries:', err);
        } finally {
            setInquiriesLoading(false);
        }
    }, []);

    const inquiriesTotal = inquiries.length;
    const inquiriesUnread = useMemo(() => inquiries.filter(i => !i.is_read).length, [inquiries]);

    useEffect(() => {
        fetchInquiries();
    }, [fetchInquiries]);

    useEffect(() => {
        const interval = setInterval(() => { fetchInquiries(); }, 30_000);
        const onFocus = () => { fetchInquiries(); };
        window.addEventListener('focus', onFocus);
        const handleNotification = () => {
            fetchInquiries();
        };
        window.addEventListener('notification-received', handleNotification);

        return () => {
            clearInterval(interval);
            window.removeEventListener('focus', onFocus);
            window.removeEventListener('notification-received', handleNotification);
        };
    }, [fetchInquiries]);
    const [activeTab, setActiveTab] = useState<TabId>(initialTab);
    const [listingFilter, setListingFilter] = useState<'all' | 'job' | 'room' | 'item' | 'vehicle' | 'service' | 'event'>('all');
    // Per-tab search inputs (kept separate so switching tabs doesn't carry stale searches across)
    const [listingSearch, setListingSearch] = useState('');
    const [applicationSearch, setApplicationSearch] = useState('');
    const [roomApplicationSearch, setRoomApplicationSearch] = useState('');
    const [savedSearch, setSavedSearch] = useState('');
    // Status filters for applications + type filter for saved
    const [appStatusFilter, setAppStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
    const [roomAppStatusFilter, setRoomAppStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
    const [savedFilter, setSavedFilter] = useState<'all' | 'job' | 'room' | 'item' | 'vehicle' | 'service' | 'event'>('all');
    const [receivedSearch, setReceivedSearch] = useState('');
    const [receivedStatusFilter, setReceivedStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
    const [receivedTypeFilter, setReceivedTypeFilter] = useState<'all' | 'job' | 'room'>('all');
    const { profile: swrProfile, profileLoading, profileError, isLoggedIn, mutateProfile } = useProfile();
    const [profile, setProfile] = useState<UserProfile>({} as UserProfile);
    const [, setDataLoading] = useState(true);
    const [mounted, setMounted] = useState(false);

    const [isEditingBio, setIsEditingBio] = useState(false);
    const [bioText, setBioText] = useState('');
    const [isEditingContact, setIsEditingContact] = useState(false);
    const [contactForm, setContactForm] = useState({ phone_number: '', location: '', company_name: '' });
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    /** On mobile/tablet, bio + contact are collapsed by default; toggled by a button.
     *  On lg+ they're always shown (CSS override). */
    const [showSidebarDetails, setShowSidebarDetails] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const loading = !mounted || profileLoading;

    const router = useRouter();

    // Sync SWR profile to local state and update local forms
    useEffect(() => {
        if (swrProfile) {
            setProfile(swrProfile);
            setBioText(swrProfile.bio || '');
            setContactForm({
                phone_number: swrProfile.phone_number || '',
                location: swrProfile.location || '',
                company_name: swrProfile.company_name || ''
            });
        }
    }, [swrProfile]);

    const handleSaveBio = async () => {
        const bioError = validateMaxLength(bioText, 5000, 'Bio');
        if (bioError) { showToast(bioError, 'error'); return; }
        try {
            const token = localStorage.getItem('access_token');
            await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, {
                ...profile,
                bio: bioText
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const updatedProfile = { ...profile, bio: bioText };
            setProfile(updatedProfile);
            mutateProfile(updatedProfile, false);
            setIsEditingBio(false);
            showToast('Bio updated successfully.', 'success');
        } catch (err) {
            showToast('Failed to update bio.', 'error');
        }
    };

    const handleSaveContact = async () => {
        const phoneError = contactForm.phone_number.trim() ? validateAustralianPhone(contactForm.phone_number.trim()) : null;
        const locationError = validateMaxLength(contactForm.location, 255, 'Location');
        const companyError = validateMaxLength(contactForm.company_name, 255, 'Company name');
        if (phoneError || locationError || companyError) {
            showToast((phoneError || locationError || companyError) as string, 'error');
            return;
        }
        try {
            const token = localStorage.getItem('access_token');
            await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, {
                ...profile,
                phone_number: contactForm.phone_number,
                location: contactForm.location,
                company_name: contactForm.company_name
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const updatedProfile = {
                ...profile,
                phone_number: contactForm.phone_number,
                location: contactForm.location,
                company_name: contactForm.company_name
            };
            setProfile(updatedProfile);
            mutateProfile(updatedProfile, false);
            setIsEditingContact(false);
            showToast('Contact details updated.', 'success');
        } catch (err) {
            showToast('Failed to update contact details.', 'error');
        }
    };

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        if (!file.type.startsWith('image/')) {
            showToast('Please select a valid image file.', 'error');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            showToast('Image size must be less than 5MB.', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('profile_picture', file);
        
        setUploadingAvatar(true);
        try {
            const token = localStorage.getItem('access_token');
            const res = await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, formData, {
                headers: { 
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            
            const newPicUrl = res.data.profile_picture;
            const updatedProfile = { ...profile, profile_picture: newPicUrl };
            setProfile(updatedProfile);
            mutateProfile(updatedProfile, true);
            showToast('Profile picture updated.', 'success');
        } catch (err) {
            showToast('Failed to upload profile picture.', 'error');
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleAvatarDelete = async () => {
        if (!(await showConfirm({
            title: 'Remove Profile Picture',
            message: 'Are you sure you want to remove your profile picture?',
            confirmText: 'Remove',
            type: 'danger'
        }))) return;

        setUploadingAvatar(true);
        try {
            const token = localStorage.getItem('access_token');
            await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/`, {
                remove_profile_picture: 'true'
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            const updatedProfile = { ...profile, profile_picture: null };
            setProfile(updatedProfile);
            mutateProfile(updatedProfile, true);
            showToast('Profile picture removed.', 'success');
        } catch (err) {
            showToast('Failed to remove profile picture.', 'error');
        } finally {
            setUploadingAvatar(false);
        }
    };

    // Auth redirect
    useEffect(() => {
        if (!profileLoading && !isLoggedIn) {
            router.push('/login');
        }
    }, [profileLoading, isLoggedIn, router]);

    const matchesText = (q: string, ...fields: any[]) => {
        const needle = q.trim().toLowerCase();
        if (!needle) return true;
        return fields.some(f => typeof f === 'string' && f.toLowerCase().includes(needle));
    };

    const statusEq = (filter: string, status: string) => {
        if (filter === 'all') return true;
        return (status || '').toLowerCase() === filter;
    };

    const filteredListings = listings.filter(item =>
        (listingFilter === 'all' || item.type === listingFilter) &&
        matchesText(listingSearch, item.title, item.location)
    );

    const filteredApplications = applications.filter(app =>
        statusEq(appStatusFilter, app.status) &&
        matchesText(applicationSearch, app.job_title, app.job_location)
    );

    const filteredRoomApplications = roomApplications.filter(app =>
        statusEq(roomAppStatusFilter, app.status) &&
        matchesText(roomApplicationSearch, app.room_title, app.room_location)
    );

    const filteredSaved = savedListings.filter(item =>
        (savedFilter === 'all' || item.type === savedFilter) &&
        matchesText(savedSearch, item.title, item.location)
    );

    const filteredReceived = receivedApps.filter(a =>
        statusEq(receivedStatusFilter, a.status) &&
        (receivedTypeFilter === 'all' || a.listing_type === receivedTypeFilter) &&
        matchesText(receivedSearch, a.applicant_name, a.applicant_email, a.listing_title)
    );

    const receivedPendingCount = receivedApps.filter(a => (a.status || '').toLowerCase() === 'pending').length;

    const handleWithdrawApplication = async (app: any, kind: 'job' | 'room') => {
        if (!(await showConfirm({
            title: 'Withdraw Application',
            message: 'Withdraw this application? This cannot be undone.',
            confirmText: 'Withdraw',
            type: 'danger'
        }))) return;
        const token = localStorage.getItem('access_token');
        if (!token) return;
        const slugOrId = kind === 'job' ? (app.job_slug || app.job) : (app.room_slug || app.room);
        try {
            await axios.delete(
                `${process.env.NEXT_PUBLIC_API_URL}/api/${kind === 'job' ? 'jobs' : 'rooms'}/${slugOrId}/my-application/`,
                { headers: { Authorization: `Bearer ${token}` } },
            );
            if (kind === 'job') {
                setApplications(prev => prev.filter(a => a.id !== app.id));
            } else {
                setRoomApplications(prev => prev.filter(a => a.id !== app.id));
            }
            showToast('Application withdrawn successfully.', 'success');
        } catch (err: any) {
            showToast(err?.response?.data?.detail || 'Failed to withdraw application.', 'error');
        }
    };

    const handleReceivedStatusChange = (app: any, status: string) => {
        const token = localStorage.getItem('access_token');
        if (!token) return;
        const endpoint = app.listing_type === 'job'
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/applications/${app.id}/status/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/room-applications/${app.id}/status/`;
        axios.put(endpoint, { status }, { headers: { Authorization: `Bearer ${token}` } })
            .then(() => {
                setReceivedApps(prev => prev.map(a =>
                    (a.id === app.id && a.listing_type === app.listing_type) ? { ...a, status } : a
                ));
                showToast(`Application ${status.toLowerCase()} successfully.`, 'success');
            })
            .catch(() => showToast('Failed to update status.', 'error'));
    };

    const timeAgo = (iso?: string) => {
        if (!iso) return '';
        const t = new Date(iso).getTime();
        if (isNaN(t)) return '';
        const diff = Math.max(0, Date.now() - t);
        const min = Math.floor(diff / 60000);
        if (min < 1) return 'now';
        if (min < 60) return `${min}m`;
        const hr = Math.floor(min / 60);
        if (hr < 24) return `${hr}h`;
        const day = Math.floor(hr / 24);
        if (day < 7) return `${day}d`;
        return new Date(iso).toLocaleDateString();
    };

    const handleReportAction = async (reportId: number, action: string) => {
        if (!(await showConfirm({
            title: 'Confirm Action',
            message: `Are you sure you want to perform action: ${action}?`,
            confirmText: 'Confirm',
            type: 'warning'
        }))) return;
        try {
            await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/feed/reports/${reportId}/action/`, { action }, { headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` } });
            setReports(prev => prev.filter(r => r.id !== reportId));
            showToast('Action performed successfully.', 'success');
        } catch (err: any) {
            showToast(err.response?.data?.error || 'Failed to perform action.', 'error');
        }
    };

    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab && (ALLOWED_TABS as readonly string[]).includes(tab)) {
            setActiveTab(tab as TabId);
        }
    }, [searchParams]);

    // Fetch tab-specific data (not profile — that comes from SWR)
    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        const headers = { Authorization: `Bearer ${token}` };
        const API = process.env.NEXT_PUBLIC_API_URL;

        // Reports (staff only) — depends on profile being loaded
        if (profile?.is_staff) {
            axios.get(`${API}/api/feed/reports/`, { headers })
                .then(res => setReports(res.data))
                .catch(err => console.error('Failed to fetch reports:', err));
        }

        const fetchTab = (path: string, setter: (data: any) => void) =>
            axios.get(`${API}${path}`, { headers })
                .then(res => setter(res.data))
                .catch(err => console.error(`Fetch failed for ${path}:`, err));

        let firstResolved = false;
        const markFirstResolved = () => {
            if (!firstResolved) {
                firstResolved = true;
                setDataLoading(false);
            }
        };

        const wrap = (p: Promise<any>) => p.finally(markFirstResolved);

        wrap(fetchTab('/api/listings/my/', setListings));
        wrap(fetchTab('/api/listings/my-applications/', setApplications));
        wrap(fetchTab('/api/listings/my-room-applications/', setRoomApplications));
        wrap(fetchTab('/api/listings/saved/', setSavedListings));
        wrap(fetchTab('/api/listings/received-applications/', setReceivedApps));

        // Note: Marketplace inquiries are now fetched and handled by the lifted inquiries state effect.
    }, [profile?.id, profile?.is_staff]);

    // Refetch received applications when its tab activates so newly-received apps appear without a page reload
    useEffect(() => {
        if (activeTab !== 'received') return;
        const token = localStorage.getItem('access_token');
        if (!token) return;
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/listings/received-applications/`, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => setReceivedApps(res.data))
            .catch(err => console.error('Failed to refresh received applications:', err));
    }, [activeTab]);

    const handleDelete = async (id: string | number, type: string, e: any) => {
        e.preventDefault();
        e.stopPropagation();
        if (await showConfirm({
            title: 'Delete Listing',
            message: 'Are you sure you want to delete this listing?',
            confirmText: 'Delete',
            type: 'danger'
        })) {
            const token = localStorage.getItem('access_token');
            const endpoint = `${type}s`;
            axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/api/${endpoint}/${id}/`, {
                headers: { Authorization: `Bearer ${token}` }
            }).then(() => {
                setListings(listings.filter(l => l.id !== id));
                showToast('Listing deleted successfully.', 'success');
            }).catch(() => {
                showToast('Failed to delete listing.', 'error');
            });
        }
    };

    const handleToggleStatus = async (id: string | number, type: string, isActive: boolean) => {
        const newStatus = !isActive;
        const action = newStatus ? "Re-open" : "Close";
        if (await showConfirm({
            title: 'Update Status',
            message: `${action} this listing?`,
            confirmText: action,
            type: 'info'
        })) {
            const token = localStorage.getItem('access_token');
            const endpoint = `${type}s`;
            axios.patch(`${process.env.NEXT_PUBLIC_API_URL}/api/${endpoint}/${id}/`, 
                { is_active: newStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            ).then(() => {
                setListings(listings.map(l => l.id === id ? { ...l, is_active: newStatus } : l));
                showToast(`Listing ${newStatus ? 're-opened' : 'closed'} successfully.`, 'success');
            }).catch(() => {
                showToast(`Failed to ${action.toLowerCase()} listing.`, 'error');
            });
        }
    };

    const formatDate = (dateString?: string) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString();
    };

    const slugify = (text: string) => {
        return text.toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/[-\s]+/g, '-')
            .trim();
    };

    const statusBadgeClass = (status: string) => {
        const s = (status || '').toLowerCase();
        if (s === 'approved' || s === 'accepted')
            return 'bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
        if (s === 'rejected' || s === 'declined')
            return 'bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
        return 'bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
    };

    const buildChatHref = (kind: 'job' | 'room', listingSlug: string | undefined, listingId: any, title: string) => {
        const slugOrId = listingSlug || listingId;
        const tech = `${kind}_${slugOrId}_user_${profile.id}`;
return `/chat/${slugify(title || kind)}--${tech}?from=${kind === 'job' ? 'applications' : 'room-applications'}`;
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400 font-bold">Loading your dashboard...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-12 px-4 font-sans">
            <div className="max-w-7xl mx-auto">
                {/* Welcome Banner */}
                <div className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 p-4 sm:p-5 md:p-7 mb-4 md:mb-5">
                    {/* Slim accent gradient on top */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-5">
                        <div className="flex items-center gap-3 sm:gap-4 md:gap-5 min-w-0">
                            <div className="shrink-0 w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 p-0.5">
                                <div className="w-full h-full rounded-[14px] bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                                    {profile.profile_picture ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={profile.profile_picture} alt={profile.display_name || 'Profile'} className="w-full h-full object-cover rounded-[12px]" />
                                    ) : (
                                        <UserCircle className="w-7 h-7 sm:w-9 sm:h-9 md:w-11 md:h-11 text-indigo-600 dark:text-indigo-400" />
                                    )}
                                </div>
                            </div>
                            <div className="min-w-0 flex-1">
                                <h1 className="text-base sm:text-lg md:text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                    <span className="truncate">Welcome, {profile.display_name || profile.first_name || 'User'}</span>
                                    {profile.is_verified && (
                                        <span title="Verified user" className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[9px] md:text-[10px] font-black uppercase tracking-wider">
                                            <BadgeCheck className="w-3 h-3 md:w-3.5 md:h-3.5" />
                                            Verified
                                        </span>
                                    )}
                                </h1>
                                <p className="text-[11px] sm:text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-2 sm:truncate">
                                    Manage your listings, applicants, inquiries and saved items.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
                            <Link
                                href="/settings"
                                aria-label="Profile settings"
                                title="Profile settings"
                                className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <Settings className="w-4 h-4" />
                            </Link>
                            {profile.is_staff && (
                                <a
                                    href={`${process.env.NEXT_PUBLIC_API_URL}/admin/`}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label="Open admin console"
                                    title="Admin console"
                                    className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-xl bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                                >
                                    <Shield className="w-4 h-4" />
                                </a>
                            )}
                            <Link
                                href="/post"
                                className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-sm font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 active:scale-95 transition-all shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Post a listing</span>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Stats strip */}
                <div className="mb-6 md:mb-8">
                    <ProfileStatsStrip stats={[
                        { id: 'listings',  label: 'My listings',      value: listings.length,        onClick: () => setActiveTab('listings') },
                        { id: 'received',  label: 'Applicants',       value: receivedApps.length,    urgent: receivedPendingCount, onClick: () => setActiveTab('received') },
                        { id: 'inquiries', label: 'Inquiries',        value: inquiriesTotal,          urgent: inquiriesUnread, onClick: () => setActiveTab('inquiries') },
                        { id: 'saved',     label: 'Saved listings',   value: savedListings.length,    onClick: () => setActiveTab('saved') },
                    ]} />
                </div>

                {/* Split Column Grid — on mobile/tablet the main panels come first;
                    the profile sidebar drops below so users hit the actionable tabs sooner. */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-start">

                    {/* Left Sticky Sidebar (visual order on lg+; pushed to end on <lg) */}
                    <div className="order-2 lg:order-1 lg:col-span-4 lg:sticky lg:top-6 space-y-6">
                        <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-gray-100 dark:border-slate-800/80 p-4 sm:p-5 md:p-6 shadow-sm flex flex-col items-center">

                            {/* Avatar section */}
                            <div className="relative w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-full group overflow-hidden border-4 border-indigo-50/50 dark:border-slate-800 shadow-inner flex items-center justify-center bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-black text-3xl md:text-4xl">
                                {profile.profile_picture ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img 
                                        src={profile.profile_picture} 
                                        alt={profile.display_name || "Profile Avatar"} 
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                ) : (
                                    (profile.display_name || profile.first_name || 'U').slice(0, 2).toUpperCase()
                                )}

                                {/* Hover overlay for uploading */}
                                <div 
                                    onClick={() => document.getElementById('avatar-input')?.click()}
                                    className="absolute inset-0 bg-black/50 backdrop-blur-xs flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
                                    title="Upload profile picture"
                                >
                                    <Camera className="w-6 h-6 mb-1" />
                                    <span className="text-[10px] font-black uppercase tracking-wider">Upload</span>
                                </div>

                                {/* Uploading spinner overlay */}
                                {uploadingAvatar && (
                                    <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center text-white">
                                        <Loader2 className="w-8 h-8 animate-spin" />
                                    </div>
                                )}
                            </div>

                            <input 
                                id="avatar-input" 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={handleAvatarUpload}
                            />

                            {/* Remove Avatar Button */}
                            {profile.profile_picture && !uploadingAvatar && (
                                <button 
                                    onClick={handleAvatarDelete}
                                    className="text-[10px] text-rose-500 hover:text-rose-600 font-bold hover:underline mt-2 flex items-center gap-1"
                                >
                                    <Trash2 className="w-3.5 h-3.5" /> Remove picture
                                </button>
                            )}

                            <h2 className="text-lg sm:text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 mt-3 sm:mt-4 flex items-center gap-1.5 text-center">
                                <span>{profile.display_name || `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'User Account'}</span>
                                {profile.is_verified && <BadgeCheck className="w-5 h-5 text-blue-500 shrink-0" />}
                            </h2>
                            <p className="text-[11px] sm:text-xs text-gray-400 dark:text-slate-500 font-semibold tracking-wider uppercase mt-1">
                                {profile.is_staff ? 'Administrator' : 'Community Member'}
                            </p>

                            {/* Compact "Show details" toggle (visible only <lg) */}
                            <button
                                type="button"
                                onClick={() => setShowSidebarDetails((v) => !v)}
                                aria-expanded={showSidebarDetails}
                                aria-controls="sidebar-details"
                                className="lg:hidden mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-gray-50 dark:bg-slate-800/60 text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showSidebarDetails ? 'rotate-90' : ''}`} />
                                {showSidebarDetails ? 'Hide profile details' : 'Show profile details'}
                            </button>

                            {/* Bio + Contact wrapper — collapsed on <lg, always visible on lg+ */}
                            <div
                                id="sidebar-details"
                                className={`${showSidebarDetails ? 'block' : 'hidden'} lg:block w-full`}
                            >

                            {/* Bio / About section */}
                            <div className="w-full border-t border-gray-100 dark:border-slate-800/80 pt-5 mt-5">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">About</span>
                                    {!isEditingBio && (
                                        <button 
                                            onClick={() => setIsEditingBio(true)}
                                            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-bold flex items-center gap-1"
                                        >
                                            <Pencil className="w-3.5 h-3.5" /> Edit
                                        </button>
                                    )}
                                </div>

                                {isEditingBio ? (
                                    <div className="space-y-3">
                                        <textarea
                                            value={bioText}
                                            onChange={e => setBioText(e.target.value)}
                                            maxLength={5000}
                                            rows={4}
                                            className="w-full p-3 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 focus:outline-none transition-shadow"
                                            placeholder="Write a brief introduction about yourself..."
                                        />
                                        <p className="text-right text-xs text-gray-400 dark:text-slate-500 -mt-1">{bioText.length} / 5000</p>
                                        <div className="flex justify-end gap-2">
                                            <button 
                                                onClick={() => setIsEditingBio(false)}
                                                className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-50 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                            >
                                                Cancel
                                            </button>
                                            <button 
                                                onClick={handleSaveBio}
                                                className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-1 shadow-sm transition-colors"
                                            >
                                                <Check className="w-3.5 h-3.5" /> Save
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-600 dark:text-slate-300 font-medium leading-relaxed whitespace-pre-wrap">
                                        {profile.bio || "No professional bio added yet. Click 'Edit' to tell SettleAU users about yourself, your background, or what you are looking for."}
                                    </p>
                                )}
                            </div>

                            {/* Contact Details section */}
                            <div className="w-full border-t border-gray-100 dark:border-slate-800/80 pt-5 mt-5">
                                <div className="flex justify-between items-center mb-3">
                                    <span className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest">Contact Details</span>
                                    {!isEditingContact && (
                                        <button 
                                            onClick={() => setIsEditingContact(true)}
                                            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-bold flex items-center gap-1"
                                        >
                                            <Pencil className="w-3.5 h-3.5" /> Edit
                                        </button>
                                    )}
                                </div>

                                {isEditingContact ? (
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase mb-1">Company / Org</label>
                                            <input
                                                type="text"
                                                value={contactForm.company_name}
                                                onChange={e => setContactForm({ ...contactForm, company_name: e.target.value })}
                                                maxLength={255}
                                                className="w-full p-2.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                                                placeholder="e.g. Acme Agency"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase mb-1">Phone Number</label>
                                            <input
                                                type="tel"
                                                value={contactForm.phone_number}
                                                onChange={e => setContactForm({ ...contactForm, phone_number: e.target.value })}
                                                maxLength={20}
                                                className="w-full p-2.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                                                placeholder="+61 412 345 678 or 04xx xxx xxx"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase mb-1">Location</label>
                                            <input
                                                type="text"
                                                value={contactForm.location}
                                                onChange={e => setContactForm({ ...contactForm, location: e.target.value })}
                                                maxLength={255}
                                                className="w-full p-2.5 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-xl text-sm text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                                                placeholder="e.g. Sydney, NSW"
                                            />
                                        </div>
                                        <div className="flex justify-end gap-2 pt-1">
                                            <button 
                                                onClick={() => setIsEditingContact(false)}
                                                className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-50 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                            >
                                                Cancel
                                            </button>
                                            <button 
                                                onClick={handleSaveContact}
                                                className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-1 shadow-sm transition-colors"
                                            >
                                                <Check className="w-3.5 h-3.5" /> Save
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-3.5">
                                        <div className="flex items-start gap-3">
                                            <Mail className="w-4 h-4 text-gray-400 dark:text-slate-500 shrink-0 mt-0.5" />
                                            <div className="min-w-0">
                                                <span className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase">Email</span>
                                                <span className="text-sm font-semibold text-gray-800 dark:text-slate-200 break-all">{profile.contact_email || profile.email}</span>
                                                {profile.contact_email && (
                                                    <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-full mt-1 ${
                                                        profile.is_contact_email_verified 
                                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' 
                                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                                                    }`}>
                                                        {profile.is_contact_email_verified ? 'Verified' : 'Pending Verification'}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <Phone className="w-4 h-4 text-gray-400 dark:text-slate-500 shrink-0 mt-0.5" />
                                            <div>
                                                <span className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase">Phone</span>
                                                <span className="text-sm font-semibold text-gray-800 dark:text-slate-200">
                                                    {profile.phone_number || "Not provided"}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <MapPin className="w-4 h-4 text-gray-400 dark:text-slate-500 shrink-0 mt-0.5" />
                                            <div>
                                                <span className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase">Location</span>
                                                <span className="text-sm font-semibold text-gray-800 dark:text-slate-200">
                                                    {profile.location || "Not specified"}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <Building className="w-4 h-4 text-gray-400 dark:text-slate-500 shrink-0 mt-0.5" />
                                            <div>
                                                <span className="block text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase">Organization</span>
                                                <span className="text-sm font-semibold text-gray-800 dark:text-slate-200">
                                                    {profile.company_name || "Independent"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            </div>
                            {/* /sidebar-details */}

                        </div>
                    </div>

                    {/* Right Panels (main content — appears first on <lg, second on lg+) */}
                    <div className="order-1 lg:order-2 lg:col-span-8 space-y-6">
                        
                        {/* Tabs Header — horizontally scrollable on narrow screens with a soft fade hint at the right edge. */}
                        <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-1.5 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto no-scrollbar -mx-1.5 px-1.5">
                                <nav className="flex space-x-1 w-max">
                                <button 
                                    onClick={() => setActiveTab('listings')}
                                    className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap ${
                                        activeTab === 'listings' 
                                            ? 'bg-indigo-600 text-white shadow-md' 
                                            : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    My Listings ({listings.length})
                                </button>
                                
                                <button
                                    onClick={() => setActiveTab('received')}
                                    className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                        activeTab === 'received'
                                            ? 'bg-indigo-600 text-white shadow-md'
                                            : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    <Inbox className="w-3.5 h-3.5" />
                                    <span>Applicants ({receivedApps.length})</span>
                                    {receivedPendingCount > 0 && (
                                        <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-black ${
                                            activeTab === 'received' ? 'bg-white text-indigo-600' : 'bg-amber-500 text-white'
                                        }`}>
                                            {receivedPendingCount}
                                        </span>
                                    )}
                                </button>

                                <button
                                    onClick={() => setActiveTab('inquiries')}
                                    className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                        activeTab === 'inquiries'
                                            ? 'bg-indigo-600 text-white shadow-md'
                                            : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    <span>Inquiries ({inquiriesTotal})</span>
                                    {inquiriesUnread > 0 && (
                                        <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-black ${
                                            activeTab === 'inquiries' ? 'bg-white text-indigo-600' : 'bg-amber-500 text-white'
                                        }`}>
                                            {inquiriesUnread}
                                        </span>
                                    )}
                                </button>

                                <button 
                                    onClick={() => setActiveTab('applications')}
                                    className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap ${
                                        activeTab === 'applications' 
                                            ? 'bg-indigo-600 text-white shadow-md' 
                                            : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    Jobs Applied ({applications.length})
                                </button>
                                
                                <button 
                                    onClick={() => setActiveTab('room-applications')}
                                    className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap ${
                                        activeTab === 'room-applications' 
                                            ? 'bg-indigo-600 text-white shadow-md' 
                                            : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    Rooms Applied ({roomApplications.length})
                                </button>

                                <button 
                                    onClick={() => setActiveTab('saved')}
                                    className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap ${
                                        activeTab === 'saved' 
                                            ? 'bg-indigo-600 text-white shadow-md' 
                                            : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    Saved ({savedListings.length})
                                </button>

                                {profile.is_staff && (
                                    <button 
                                        onClick={() => setActiveTab('reports')}
                                        className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1 ${
                                            activeTab === 'reports' 
                                                ? 'bg-rose-600 text-white shadow-md' 
                                                : 'text-rose-600/80 dark:text-rose-400/80 hover:bg-rose-50 dark:hover:bg-rose-950/20'
                                        }`}
                                    >
                                        <AlertTriangle className="w-3.5 h-3.5" /> Reports ({reports.length})
                                    </button>
                                )}
                                </nav>
                            </div>
                            {/* Scroll-hint fade on the right (hidden on lg+ when all tabs fit) */}
                            <div aria-hidden className="pointer-events-none absolute top-0 right-0 bottom-0 w-8 bg-gradient-to-l from-white dark:from-slate-900 to-transparent rounded-r-2xl lg:hidden" />
                        </div>

                        {/* Panels Wrapper */}
                        <div className="space-y-6">

                            {/* Received Applications (Applicants) Tab */}
                            {activeTab === 'received' && (
                                receivedApps.length === 0 ? (
                                    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-16 text-center shadow-sm animate-in fade-in duration-300">
                                        <Inbox className="w-16 h-16 text-gray-305 dark:text-slate-700/60 mx-auto mb-4" />
                                        <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No incoming applicants yet</h3>
                                        <p className="text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto">When candidates apply to your job vacancies or flat share listings, their profiles and applications will be displayed here.</p>
                                    </div>
                                ) : (
                                    <div className="animate-in fade-in duration-300">
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                                        <div className="relative flex-1 min-w-0 sm:max-w-md">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={receivedSearch}
                                                onChange={e => setReceivedSearch(e.target.value)}
                                                placeholder="Search applicant name, email or listing title..."
                                                className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                            />
                                            {receivedSearch && (
                                                <button type="button" onClick={() => setReceivedSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                        <div className="flex flex-col xs:flex-row sm:flex-row gap-2 sm:ml-auto">
                                            {/* Status filter */}
                                            <div className="grid grid-cols-4 sm:flex items-stretch sm:items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                                {([
                                                    { id: 'all',      label: 'All',      Icon: Layers,        activeBg: 'bg-indigo-600' },
                                                    { id: 'pending',  label: 'Pending',  Icon: Clock,         activeBg: 'bg-amber-500' },
                                                    { id: 'approved', label: 'Approved', Icon: CheckCircle2,  activeBg: 'bg-emerald-500' },
                                                    { id: 'rejected', label: 'Rejected', Icon: XCircle,       activeBg: 'bg-rose-500' },
                                                ] as const).map(({ id, label, Icon, activeBg }) => {
                                                    const active = receivedStatusFilter === id;
                                                    const count = id === 'all' ? receivedApps.length : receivedApps.filter(a => (a.status || '').toLowerCase() === id).length;
                                                    return (
                                                        <button
                                                            key={id}
                                                            onClick={() => setReceivedStatusFilter(id)}
                                                            aria-pressed={active}
                                                            title={label}
                                                            className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all min-w-0 ${
                                                                active ? `${activeBg} text-white shadow-sm` : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                                            }`}
                                                        >
                                                            <Icon className="w-3.5 h-3.5 shrink-0" />
                                                            <span className="hidden sm:inline truncate">{label}</span>
                                                            <span className={`text-[9px] px-1 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            {/* Type filter */}
                                            <div className="grid grid-cols-3 sm:flex items-stretch sm:items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                                {[
                                                    { id: 'all',  label: 'All',   Icon: Layers,    count: receivedApps.length },
                                                    { id: 'job',  label: 'Jobs',  Icon: Briefcase, count: receivedApps.filter(a => a.listing_type === 'job').length },
                                                    { id: 'room', label: 'Rooms', Icon: Home,      count: receivedApps.filter(a => a.listing_type === 'room').length },
                                                ].map(({ id, label, Icon, count }) => {
                                                    const active = receivedTypeFilter === id;
                                                    return (
                                                        <button
                                                            key={id}
                                                            onClick={() => setReceivedTypeFilter(id as any)}
                                                            aria-pressed={active}
                                                            className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all min-w-0 ${
                                                                active ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100'
                                                            }`}
                                                        >
                                                            <Icon className="w-3.5 h-3.5 shrink-0" />
                                                            <span className="hidden sm:inline truncate">{label}</span>
                                                            <span className={`text-[9px] px-1 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                    {filteredReceived.length === 0 ? (
                                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-8 text-center shadow-sm">
                                            <h3 className="text-base font-black text-gray-900 dark:text-slate-100 mb-1">No applicants match</h3>
                                            <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">Try checking a different status or keyword.</p>
                                        </div>
                                    ) : (
                                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800/80">
                                            {filteredReceived.map(app => {
                                                const isJobApp = app.listing_type === 'job';
                                                const initials = (app.applicant_name || '').match(/\b\w/g)?.slice(0, 2).join('').toUpperCase() || '?';
                                                const detailHref = `/listing/${app.listing_type}/${app.listing_slug || app.listing_id}/applications`;
                                                const chatHref = `/chat/${slugify(app.listing_title || '')}--${app.listing_type}_${app.listing_slug || app.listing_id}_user_${app.applicant_id}`;
                                                return (
                                                    <div key={`${app.listing_type}-${app.id}`} className="flex flex-col md:flex-row md:items-center gap-4 p-5 hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors">
                                                        <div className="flex items-center gap-4 flex-1 min-w-0">
                                                            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-sm shadow-sm shrink-0">
                                                                {initials}
                                                            </div>
                                                            <div className="flex-grow min-w-0">
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <span className="text-base font-black text-gray-900 dark:text-slate-100 truncate">{app.applicant_name || 'Anonymous'}</span>
                                                                    {app.applicant_is_verified && <BadgeCheck className="w-4.5 h-4.5 text-blue-500 shrink-0" />}
                                                                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest shrink-0 ${statusBadgeClass(app.status)}`}>{app.status || 'pending'}</span>
                                                                </div>
                                                                <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                                                                    <span className={`text-[9px] uppercase tracking-widest font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                                                                        isJobApp ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300' : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                                                                    }`}>{isJobApp ? 'Job' : 'Room'}</span>
                                                                    <span className="truncate text-gray-700 dark:text-slate-300">{app.listing_title}</span>
                                                                </p>
                                                                <p className="flex items-center gap-1 text-[10px] text-gray-400 dark:text-slate-500 mt-1 font-semibold">
                                                                    <Clock className="w-3.5 h-3.5" /> Received {formatDate(app.applied_at || app.created_at)}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2 md:shrink-0 flex-wrap">
                                                            {(app.status || '').toLowerCase() === 'pending' && (
                                                                <>
                                                                    <button onClick={() => handleReceivedStatusChange(app, 'Approved')} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors">
                                                                        <CheckCircle2 className="w-4 h-4" /> Approve
                                                                    </button>
                                                                    <button onClick={() => handleReceivedStatusChange(app, 'Rejected')} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors">
                                                                        <XCircle className="w-4 h-4" /> Reject
                                                                    </button>
                                                                </>
                                                            )}
                                                            <Link href={chatHref} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm">
                                                                <MessageCircle className="w-4 h-4" /> Chat
                                                            </Link>
                                                            <Link href={detailHref} className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors" title="Open full applicant detail">
                                                                <ChevronRight className="w-4.5 h-4.5" />
                                                            </Link>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                    </div>
                                )
                            )}

                            {/* Marketplace Inquiries Tab */}
                            {activeTab === 'inquiries' && (
                                <InquiriesPanel
                                    inquiries={inquiries}
                                    setInquiries={setInquiries}
                                    loading={inquiriesLoading}
                                    fetchInquiries={fetchInquiries}
                                />
                            )}

                            {/* Job Applications Tab */}
                            {activeTab === 'applications' && (
                                applications.length === 0 ? (
                                    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-16 text-center shadow-sm animate-in fade-in duration-300">
                                        <div className="w-16 h-16 bg-slate-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Briefcase className="w-8 h-8 text-gray-300 dark:text-slate-700" />
                                        </div>
                                        <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No job applications</h3>
                                        <p className="text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto mb-6">You haven't submitted any job applications yet. Find career opportunities in the listings!</p>
                                        <Link href="/jobs" className="inline-flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-md transition-all">
                                            Search Jobs
                                        </Link>
                                    </div>
                                ) : (
                                    <div className="animate-in fade-in duration-300">
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                                        <div className="relative flex-1 min-w-0 sm:max-w-md">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={applicationSearch}
                                                onChange={e => setApplicationSearch(e.target.value)}
                                                placeholder="Search applied jobs..."
                                                className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                            />
                                            {applicationSearch && (
                                                <button type="button" onClick={() => setApplicationSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-4 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1 sm:ml-auto bg-white dark:bg-slate-900 p-1 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                            {([
                                                { id: 'all',      label: 'All',      Icon: Layers,        activeBg: 'bg-indigo-600' },
                                                { id: 'pending',  label: 'Pending',  Icon: Clock,         activeBg: 'bg-amber-500' },
                                                { id: 'approved', label: 'Approved', Icon: CheckCircle2,  activeBg: 'bg-emerald-500' },
                                                { id: 'rejected', label: 'Rejected', Icon: XCircle,       activeBg: 'bg-rose-500' },
                                            ] as const).map(({ id, label, Icon, activeBg }) => {
                                                const active = appStatusFilter === id;
                                                const count = id === 'all' ? applications.length : applications.filter(a => (a.status || '').toLowerCase() === id).length;
                                                return (
                                                    <button
                                                        key={id}
                                                        onClick={() => setAppStatusFilter(id)}
                                                        aria-pressed={active}
                                                        title={label}
                                                        className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all min-w-0 ${
                                                            active ? `${activeBg} text-white shadow-sm` : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                                        }`}
                                                    >
                                                        <Icon className="w-3.5 h-3.5 shrink-0" />
                                                        <span className="hidden sm:inline truncate">{label}</span>
                                                        <span className={`text-[9px] px-1 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {filteredApplications.length === 0 ? (
                                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-8 text-center shadow-sm">
                                            <h3 className="text-base font-black text-gray-900 dark:text-slate-100 mb-1">No applications match</h3>
                                            <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">Try a different keyword or status filter.</p>
                                        </div>
                                    ) : (
                                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800/80">
                                        {filteredApplications.map(app => (
                                            <div key={app.id} className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors">
                                                <div className="hidden sm:flex w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 items-center justify-center shrink-0 shadow-sm border border-indigo-100/30">
                                                    <Briefcase className="w-5 h-5" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2 mb-0.5 min-w-0">
                                                        <h4 className="text-base font-black text-gray-900 dark:text-slate-100 truncate min-w-0 max-w-full">{app.job_title}</h4>
                                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest shrink-0 ${statusBadgeClass(app.status)}`}>
                                                            {app.status || 'pending'}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-gray-400 dark:text-slate-500 font-semibold">{app.job_location}</p>
                                                    <p className="flex items-center gap-1.5 text-gray-400 dark:text-slate-500 font-medium text-[10px] mt-1">
                                                        <Clock className="w-3.5 h-3.5" /> Applied on {formatDate(app.applied_at || app.created_at)}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-2 sm:shrink-0 flex-wrap">
                                                    <Link
                                                        href={`/listing/job/${app.job_slug || app.job}`}
                                                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors border border-transparent hover:border-gray-200/50"
                                                    >
                                                        <Eye className="w-4 h-4" /> View Post
                                                    </Link>
                                                    <Link
                                                        href={buildChatHref('job', app.job_slug, app.job, app.job_title)}
                                                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                                                    >
                                                        <MessageCircle className="w-4 h-4" /> Chat Owner
                                                    </Link>
                                                    <button
                                                        onClick={() => handleWithdrawApplication(app, 'job')}
                                                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-rose-600 bg-rose-50 hover:bg-rose-100/60 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 transition-colors"
                                                    >
                                                        Withdraw
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    )}
                                    </div>
                                )
                            )}

                            {/* Room Applications Tab */}
                            {activeTab === 'room-applications' && (
                                roomApplications.length === 0 ? (
                                    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-16 text-center shadow-sm animate-in fade-in duration-300">
                                        <div className="w-16 h-16 bg-slate-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Home className="w-8 h-8 text-gray-300 dark:text-slate-700" />
                                        </div>
                                        <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No room applications</h3>
                                        <p className="text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto mb-6">You haven't applied to any rooms or sharehouses yet. Explore listings to secure your stay.</p>
                                        <Link href="/rooms" className="inline-flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-md transition-all">
                                            Search Rooms
                                        </Link>
                                    </div>
                                ) : (
                                    <div className="animate-in fade-in duration-300">
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                                        <div className="relative flex-1 min-w-0 sm:max-w-md">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={roomApplicationSearch}
                                                onChange={e => setRoomApplicationSearch(e.target.value)}
                                                placeholder="Search applied rooms..."
                                                className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                            />
                                            {roomApplicationSearch && (
                                                <button type="button" onClick={() => setRoomApplicationSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-4 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1 sm:ml-auto bg-white dark:bg-slate-900 p-1 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                            {([
                                                { id: 'all',      label: 'All',      Icon: Layers,        activeBg: 'bg-indigo-600' },
                                                { id: 'pending',  label: 'Pending',  Icon: Clock,         activeBg: 'bg-amber-500' },
                                                { id: 'approved', label: 'Approved', Icon: CheckCircle2,  activeBg: 'bg-emerald-500' },
                                                { id: 'rejected', label: 'Rejected', Icon: XCircle,       activeBg: 'bg-rose-500' },
                                            ] as const).map(({ id, label, Icon, activeBg }) => {
                                                const active = roomAppStatusFilter === id;
                                                const count = id === 'all' ? roomApplications.length : roomApplications.filter(a => (a.status || '').toLowerCase() === id).length;
                                                return (
                                                    <button
                                                        key={id}
                                                        onClick={() => setRoomAppStatusFilter(id)}
                                                        aria-pressed={active}
                                                        title={label}
                                                        className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all min-w-0 ${
                                                            active ? `${activeBg} text-white shadow-sm` : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                                                        }`}
                                                    >
                                                        <Icon className="w-3.5 h-3.5 shrink-0" />
                                                        <span className="hidden sm:inline truncate">{label}</span>
                                                        <span className={`text-[9px] px-1 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {filteredRoomApplications.length === 0 ? (
                                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-8 text-center shadow-sm">
                                            <h3 className="text-base font-black text-gray-900 dark:text-slate-100 mb-1">No applications match</h3>
                                            <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">Try a different keyword or status filter.</p>
                                        </div>
                                    ) : (
                                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-slate-800/80">
                                        {filteredRoomApplications.map(app => (
                                            <div key={app.id} className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors">
                                                <div className="hidden sm:flex w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 items-center justify-center shrink-0 shadow-sm border border-emerald-100/30">
                                                    <Home className="w-5 h-5" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2 mb-0.5 min-w-0">
                                                        <h4 className="text-base font-black text-gray-900 dark:text-slate-100 truncate min-w-0 max-w-full">{app.room_title}</h4>
                                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest shrink-0 ${statusBadgeClass(app.status)}`}>
                                                            {app.status || 'pending'}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-gray-400 dark:text-slate-500 font-semibold">{app.room_location}</p>
                                                    <p className="flex items-center gap-1.5 text-gray-400 dark:text-slate-500 font-medium text-[10px] mt-1">
                                                        <Clock className="w-3.5 h-3.5" /> Applied on {formatDate(app.applied_at || app.created_at)}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-2 sm:shrink-0 flex-wrap">
                                                    <Link
                                                        href={`/listing/room/${app.room_slug || app.room}`}
                                                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-gray-50 hover:bg-gray-100 text-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors border border-transparent hover:border-gray-200/50"
                                                    >
                                                        <Eye className="w-4 h-4" /> View Post
                                                    </Link>
                                                    <Link
                                                        href={buildChatHref('room', app.room_slug, app.room, app.room_title)}
                                                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
                                                    >
                                                        <MessageCircle className="w-4 h-4" /> Chat Owner
                                                    </Link>
                                                    <button
                                                        onClick={() => handleWithdrawApplication(app, 'room')}
                                                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-rose-600 bg-rose-50 hover:bg-rose-100/60 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 transition-colors"
                                                    >
                                                        Withdraw
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    )}
                                    </div>
                                )
                            )}

                            {/* Saved Listings Tab */}
                            {activeTab === 'saved' && (
                                savedListings.length === 0 ? (
                                    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-16 text-center shadow-sm animate-in fade-in duration-300">
                                        <div className="w-16 h-16 bg-slate-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Layers className="w-8 h-8 text-gray-300 dark:text-slate-700" />
                                        </div>
                                        <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-2">No saved listings</h3>
                                        <p className="text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto mb-6">Bookmark your favorite rooms and jobs to easily revisit them later.</p>
                                    </div>
                                ) : (
                                    <div className="animate-in fade-in duration-300">
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                                        <div className="relative flex-1 min-w-0 sm:max-w-md">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={savedSearch}
                                                onChange={e => setSavedSearch(e.target.value)}
                                                placeholder="Search saved items..."
                                                className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-shadow"
                                            />
                                            {savedSearch && (
                                                <button type="button" onClick={() => setSavedSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1 sm:ml-auto bg-white dark:bg-slate-900 p-1 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                            {[
                                                { id: 'all',     label: 'All',      Icon: Layers,      count: savedListings.length },
                                                { id: 'job',     label: 'Jobs',     Icon: Briefcase,   count: savedListings.filter(l => l.type === 'job').length },
                                                { id: 'room',    label: 'Rooms',    Icon: Home,        count: savedListings.filter(l => l.type === 'room').length },
                                                { id: 'item',    label: 'Items',    Icon: ShoppingBag, count: savedListings.filter(l => l.type === 'item').length },
                                                { id: 'vehicle', label: 'Vehicles', Icon: Car,         count: savedListings.filter(l => l.type === 'vehicle').length },
                                                { id: 'service', label: 'Services', Icon: Wrench,      count: savedListings.filter(l => l.type === 'service').length },
                                                { id: 'event',   label: 'Events',   Icon: Calendar,    count: savedListings.filter(l => l.type === 'event').length },
                                            ].map(({ id, label, Icon, count }) => {
                                                const active = savedFilter === id;
                                                return (
                                                    <button
                                                        key={id}
                                                        onClick={() => setSavedFilter(id as any)}
                                                        aria-pressed={active}
                                                        className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all min-w-0 ${
                                                            active ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100'
                                                        }`}
                                                    >
                                                        <Icon className="w-3.5 h-3.5 shrink-0" />
                                                        <span className="truncate">{label}</span>
                                                        <span className={`text-[9px] px-1 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {filteredSaved.length === 0 ? (
                                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-8 text-center shadow-sm">
                                            <h3 className="text-base font-black text-gray-900 dark:text-slate-100 mb-1">No saved listings match</h3>
                                            <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">Try a different keyword or filter.</p>
                                        </div>
                                    ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        {filteredSaved.map(item => (
                                            <ListingCard key={item.id} listing={item} from="saved" />
                                        ))}
                                    </div>
                                    )}
                                    </div>
                                )
                            )}

                            {/* My Listings Tab */}
                            {activeTab === 'listings' && (
                                <div className="animate-in fade-in duration-300">
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
                                        <div className="relative flex-1 min-w-0 sm:max-w-md">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={listingSearch}
                                                onChange={e => setListingSearch(e.target.value)}
                                                placeholder="Search your listings..."
                                                className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
                                            />
                                            {listingSearch && (
                                                <button type="button" onClick={() => setListingSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1 sm:ml-auto bg-white dark:bg-slate-900 p-1 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm w-full sm:w-fit">
                                            {[
                                                { id: 'all',     label: 'All',      short: 'All',      Icon: Layers,      count: listings.length },
                                                { id: 'job',     label: 'Jobs',     short: 'Jobs',     Icon: Briefcase,   count: listings.filter(l => l.type === 'job').length },
                                                { id: 'room',    label: 'Rooms',    short: 'Rooms',    Icon: Home,        count: listings.filter(l => l.type === 'room').length },
                                                { id: 'item',    label: 'Items',    short: 'Items',    Icon: ShoppingBag, count: listings.filter(l => l.type === 'item').length },
                                                { id: 'vehicle', label: 'Vehicles', short: 'Vehicles', Icon: Car,         count: listings.filter(l => l.type === 'vehicle').length },
                                                { id: 'service', label: 'Services', short: 'Services', Icon: Wrench,      count: listings.filter(l => l.type === 'service').length },
                                                { id: 'event',   label: 'Events',   short: 'Events',   Icon: Calendar,    count: listings.filter(l => l.type === 'event').length },
                                            ].map(({ id, label, short, Icon, count }) => {
                                                const active = listingFilter === id;
                                                return (
                                                    <button
                                                        key={id}
                                                        onClick={() => setListingFilter(id as any)}
                                                        aria-pressed={active}
                                                        className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all min-w-0 ${
                                                            active ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100'
                                                        }`}
                                                    >
                                                        <Icon className="w-3.5 h-3.5 shrink-0" />
                                                        <span className="hidden sm:inline truncate">{label}</span>
                                                        <span className="sm:hidden truncate">{short}</span>
                                                        <span className={`text-[9px] px-1 rounded-md font-black tabular-nums shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400'}`}>{count}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {filteredListings.length === 0 ? (
                                        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-16 text-center shadow-sm">
                                            <div className="w-16 h-16 bg-slate-50 dark:bg-slate-950 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <PlusCircle className="w-8 h-8 text-gray-300 dark:text-slate-700" />
                                            </div>
                                            <h3 className="text-xl font-black text-gray-900 dark:text-slate-100 mb-2">
                                                {listingSearch.trim() ? 'No matching listings' : `No ${listingFilter === 'all' ? '' : listingFilter + ' '}listings found`}
                                            </h3>
                                            <p className="text-gray-500 dark:text-slate-400 font-medium max-w-sm mx-auto mb-6">
                                                {listingSearch.trim()
                                                    ? "We couldn't find any listings matching your query. Try a different search word."
                                                    : (listingFilter === 'all'
                                                        ? "Create room listings or job offers to connect with people moving to Australia."
                                                        : `You don't have any active ${listingFilter} listings at the moment.`)}
                                            </p>
                                            {!listingSearch.trim() && (
                                                <Link href="/post" className="inline-flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-md transition-all">
                                                    Post a Listing
                                                </Link>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                            {filteredListings.map(listing => (
                                                <div key={`${listing.type}-${listing.id}`} className="relative group rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-lg overflow-hidden flex flex-col transition-all duration-300 md:hover:-translate-y-0.5 bg-white dark:bg-slate-900">
                                                    {/* Status pill */}
                                                    <span className={`absolute top-3 left-3 z-20 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm ${
                                                        listing.is_active
                                                            ? 'bg-emerald-500 text-white'
                                                            : 'bg-gray-700 text-white'
                                                    }`}>
                                                        {listing.is_active ? 'Active' : 'Closed'}
                                                    </span>

                                                    {/* Delete button */}
                                                    <button
                                                        onClick={(e) => handleDelete(listing.id, listing.type, e)}
                                                        className="absolute top-3 right-3 z-20 p-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-rose-500 rounded-full shadow-md md:opacity-0 md:group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all duration-200 active:scale-90"
                                                        title="Delete listing"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>

                                                    <ListingCard listing={listing} showButton={false} showSaveButton={false} from="listings" />

                                                    {/* Management bar */}
                                                    <div className="flex flex-col border-t border-gray-100 dark:border-slate-800/85 mt-auto">
                                                        {(listing.type === 'job' || listing.type === 'room') && (
                                                            <Link
                                                                href={`/listing/${listing.type}/${listing.slug || listing.id}/applications`}
                                                                className="w-full flex items-center justify-center gap-1.5 py-3 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
                                                            >
                                                                <FileText className="w-4 h-4" /> View Applications
                                                            </Link>
                                                        )}
                                                        <div className={`grid grid-cols-2 divide-x divide-gray-100 dark:divide-slate-800 ${(listing.type === 'job' || listing.type === 'room') ? 'border-t border-gray-100 dark:border-slate-800' : ''}`}>
                                                            <Link
                                                                href={`/post?edit=${listing.id}&type=${listing.type}`}
                                                                className="flex items-center justify-center gap-1.5 py-3 text-xs font-black text-gray-705 dark:text-slate-300 bg-gray-50/50 dark:bg-slate-800/40 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" /> Edit
                                                            </Link>
                                                            <button
                                                                onClick={() => handleToggleStatus(listing.id, listing.type, listing.is_active)}
                                                                className={`flex items-center justify-center gap-1.5 py-3 text-xs font-black transition-colors ${
                                                                    listing.is_active
                                                                        ? 'text-rose-600 dark:text-rose-400 bg-rose-50/20 dark:bg-rose-950/10 hover:bg-rose-100/50 dark:hover:bg-rose-950/30'
                                                                        : 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/20 dark:bg-emerald-950/10 hover:bg-emerald-100/50 dark:hover:bg-emerald-950/30'
                                                                }`}
                                                            >
                                                                {listing.is_active ? (
                                                                    <><Lock className="w-3.5 h-3.5" /> Close</>
                                                                ) : (
                                                                    <><Unlock className="w-3.5 h-3.5" /> Re-open</>
                                                                )}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Reports Tab */}
                            {activeTab === 'reports' && profile.is_staff && (
                                <div className="animate-in fade-in duration-300">
                                    <div className="mb-4">
                                        <h2 className="text-xl font-black text-gray-900 dark:text-slate-100 flex items-center gap-2">
                                            <AlertTriangle className="w-6 h-6 text-rose-500" />
                                            <span>Reported Posts</span>
                                        </h2>
                                        <p className="text-sm text-gray-500 dark:text-slate-400">Review and take action on posts flagged by users.</p>
                                    </div>
                                    
                                    {reports.length === 0 ? (
                                        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-12 text-center shadow-sm">
                                            <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-900/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                                            </div>
                                            <h3 className="text-lg font-black text-gray-900 dark:text-slate-100 mb-1">Clean slate!</h3>
                                            <p className="text-sm text-gray-500 dark:text-slate-400">There are no pending reports to review.</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {reports.map(report => (
                                                <div key={report.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-100 dark:border-rose-950/40 shadow-sm overflow-hidden p-5">
                                                    <div className="flex flex-col md:flex-row md:items-start gap-4">
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                                <span className="px-2.5 py-0.5 bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 text-xs font-black rounded-lg uppercase tracking-wider">
                                                                    Report #{report.id}
                                                                </span>
                                                                <span className="text-xs text-gray-400 dark:text-slate-500 tabular-nums font-semibold">
                                                                    {timeAgo(report.created_at)}
                                                                </span>
                                                            </div>
                                                            <h4 className="text-xs font-black uppercase text-gray-400 dark:text-slate-500 mb-1">Reason for report:</h4>
                                                            <p className="text-sm text-rose-600 dark:text-rose-400 font-bold mb-3">{report.reason}</p>
                                                            
                                                            <h4 className="text-xs font-black uppercase text-gray-400 dark:text-slate-500 mb-1">Post Content:</h4>
                                                            <p className="text-sm text-gray-700 dark:text-slate-300 bg-gray-50 dark:bg-slate-950 p-4 rounded-xl border border-gray-100 dark:border-slate-800 break-words leading-relaxed">
                                                                {report.post_content || "(No text content)"}
                                                            </p>
                                                            
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs font-medium text-gray-500 dark:text-slate-400">
                                                                <div className="bg-gray-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-gray-100/50 dark:border-slate-800">
                                                                    <span className="block text-[10px] uppercase font-black text-gray-400 dark:text-slate-500 mb-0.5">Reporter</span>
                                                                    <span className="text-gray-900 dark:text-slate-200 font-bold break-all">{report.reporter_email}</span>
                                                                </div>
                                                                <div className="bg-gray-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-gray-100/50 dark:border-slate-800">
                                                                    <span className="block text-[10px] uppercase font-black text-gray-400 dark:text-slate-500 mb-0.5">Author</span>
                                                                    <span className="text-gray-900 dark:text-slate-200 font-bold break-all">{report.author_email}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="w-full md:w-48 shrink-0 flex flex-col gap-2 border-t md:border-t-0 md:border-l border-gray-100 dark:border-slate-800 pt-4 md:pt-0 md:pl-4">
                                                            <span className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-2">Actions</span>
                                                            <button onClick={() => handleReportAction(report.id, 'hide_post')} className="w-full text-left px-3 py-2 text-xs font-black text-orange-700 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/20 dark:hover:bg-orange-950/40 rounded-xl transition-colors">
                                                                Hide Post
                                                            </button>
                                                            <button onClick={() => handleReportAction(report.id, 'delete_post')} className="w-full text-left px-3 py-2 text-xs font-black text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 rounded-xl transition-colors">
                                                                Delete Post
                                                            </button>
                                                            <button onClick={() => handleReportAction(report.id, 'ban_user')} className="w-full text-left px-3 py-2 text-xs font-black text-red-700 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 rounded-xl transition-colors">
                                                                Ban Author
                                                            </button>
                                                            <button onClick={() => handleReportAction(report.id, 'dismiss')} className="w-full text-left px-3 py-2 text-xs font-black text-gray-600 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 rounded-xl transition-colors mt-2">
                                                                Dismiss Report
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                    </div>
                </div>

            </div>
        </div>
    );
}

export default function ProfileDashboard() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading Profile...</div>}>
            <ProfileDashboardContent />
        </Suspense>
    );
}
