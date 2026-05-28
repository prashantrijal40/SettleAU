"use client";
import { useState, useRef, ChangeEvent, useEffect, Suspense, useCallback } from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
    UploadCloud, Image as ImageIcon, Briefcase, Home, MapPin, DollarSign, List, FileText,
    CheckCircle2, X, Loader2, ChevronLeft, ChevronRight, Trash2, FilePlus2, Pencil,
    Wifi, Car, Bath, Wind, Utensils, Bed, Dumbbell, Droplet, Plus, Disc
} from 'lucide-react';
import { useConfirm } from '../../context/ConfirmContext';
import { validateRequired, validateMaxLength } from '../../lib/validation';
import 'react-quill-new/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

const DRAFTS_KEY = 'settleau_drafts';

type DraftType = 'job' | 'room';

type Draft = {
    id: string;
    type: DraftType;
    title: string;
    location: string;
    description: string;
    salaryRange: string;
    jobType: string;
    requirements: string;
    pricePerWeek: string;
    roomType: string;
    amenities: string;
    updatedAt: string;
};

const emptyDraft = (type: DraftType): Draft => ({
    id: '',
    type,
    title: '',
    location: '',
    description: '',
    salaryRange: '',
    jobType: 'FT',
    requirements: '',
    pricePerWeek: '',
    roomType: 'PR',
    amenities: '',
    updatedAt: new Date().toISOString(),
});

const readDrafts = (): Draft[] => {
    if (typeof window === 'undefined') return [];
    try {
        const raw = localStorage.getItem(DRAFTS_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const writeDrafts = (drafts: Draft[]) => {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
    } catch { }
};

const draftHasContent = (d: Draft): boolean => {
    return Boolean(
        d.title.trim() ||
        d.location.trim() ||
        (d.description && d.description.replace(/<[^>]*>/g, '').trim()) ||
        (d.type === 'job'
            ? (d.salaryRange.trim() || d.requirements.trim())
            : (d.pricePerWeek.trim() || d.amenities.trim()))
    );
};

function PostChooser({ onPick }: { onPick: (type: DraftType) => void }) {
    const router = useRouter();
    const [drafts, setDrafts] = useState<Draft[]>([]);

    useEffect(() => {
        setDrafts(readDrafts().sort((a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        ));
    }, []);

    const handleDeleteDraft = (id: string) => {
        if (!confirm('Delete this draft?')) return;
        const next = drafts.filter(d => d.id !== id);
        setDrafts(next);
        writeDrafts(next);
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-slate-950 dark:to-slate-900 py-6 md:py-12 px-4 text-gray-900 dark:text-slate-100 font-sans">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <button
                        onClick={() => router.back()}
                        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                    >
                        <ChevronLeft className="w-4 h-4" /> Back
                    </button>
                    <Link href="/" className="text-xs font-bold text-gray-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-300">Cancel</Link>
                </div>

                <div className="text-center mb-8 md:mb-12">
                    <h1 className="text-2xl md:text-4xl font-black text-indigo-900 dark:text-indigo-300 mb-3 md:mb-4 tracking-tight">
                        What would you like to post?
                    </h1>
                    <p className="text-gray-500 dark:text-slate-400 text-sm md:text-lg max-w-2xl mx-auto">
                        Choose the type of listing to create, or pick up where you left off.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 md:gap-8 mb-10 md:mb-14">
                    <button
                        onClick={() => onPick('job')}
                        className="group relative overflow-hidden bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-7 md:p-9 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all text-left"
                    >
                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-100 dark:bg-indigo-500/15 rounded-full blur-3xl group-hover:scale-110 transition-transform" />
                        <div className="relative">
                            <div className="w-14 h-14 rounded-2xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mb-5">
                                <Briefcase className="w-7 h-7" />
                            </div>
                            <h2 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 mb-2">Post a Job</h2>
                            <p className="text-sm text-gray-500 dark:text-slate-400 font-medium mb-5">Hire workers, contractors or casual staff in your area.</p>
                            <span className="inline-flex items-center gap-1 text-sm font-black text-indigo-600 dark:text-indigo-300">
                                Get started <ChevronRight className="w-4 h-4" />
                            </span>
                        </div>
                    </button>

                    <button
                        onClick={() => onPick('room')}
                        className="group relative overflow-hidden bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-7 md:p-9 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all text-left"
                    >
                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-100 dark:bg-emerald-500/15 rounded-full blur-3xl group-hover:scale-110 transition-transform" />
                        <div className="relative">
                            <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 flex items-center justify-center mb-5">
                                <Home className="w-7 h-7" />
                            </div>
                            <h2 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 mb-2">Post a Room</h2>
                            <p className="text-sm text-gray-500 dark:text-slate-400 font-medium mb-5">List a room, studio or shared space available for rent.</p>
                            <span className="inline-flex items-center gap-1 text-sm font-black text-emerald-600 dark:text-emerald-300">
                                Get started <ChevronRight className="w-4 h-4" />
                            </span>
                        </div>
                    </button>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-5 md:p-8 shadow-sm">
                    <div className="flex items-center gap-3 mb-4 md:mb-6">
                        <span className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300 flex items-center justify-center">
                            <FilePlus2 className="w-5 h-5" />
                        </span>
                        <div>
                            <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100">Drafts</h3>
                            <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium">Continue a listing you started earlier.</p>
                        </div>
                    </div>

                    {drafts.length === 0 ? (
                        <div className="py-8 md:py-10 text-center text-gray-400 dark:text-slate-500 text-sm font-medium">
                            No drafts yet. Anything you start will be auto-saved here if you back out.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3">
                            {drafts.map(d => {
                                const isJob = d.type === 'job';
                                return (
                                    <div
                                        key={d.id}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 md:p-4 rounded-2xl border border-gray-100 dark:border-slate-800 hover:shadow-md transition-all bg-gray-50/70 dark:bg-slate-950/40"
                                    >
                                        <div className="flex items-center gap-3 md:gap-4 min-w-0 flex-1">
                                            <span className={`w-10 h-10 md:w-11 md:h-11 rounded-xl flex items-center justify-center shrink-0 ${isJob
                                                ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                                                : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                                                }`}>
                                                {isJob ? <Briefcase className="w-5 h-5" /> : <Home className="w-5 h-5" />}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2 mb-0.5 min-w-0">
                                                    <span className={`text-[9px] md:text-[10px] uppercase tracking-widest font-black px-1.5 py-0.5 rounded-md shrink-0 ${isJob ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                                                        : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                                        }`}>{isJob ? 'Job' : 'Room'}</span>
                                                    <h4 className="text-sm md:text-base font-black text-gray-900 dark:text-slate-100 truncate">
                                                        {d.title || <span className="italic text-gray-400 dark:text-slate-500 font-bold">Untitled draft</span>}
                                                    </h4>
                                                </div>
                                                <p className="text-[11px] md:text-xs text-gray-500 dark:text-slate-400 font-medium">
                                                    Last edited {new Date(d.updatedAt).toLocaleString()}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-end gap-2 shrink-0 sm:w-auto w-full border-t border-gray-100 dark:border-slate-800/60 pt-3 sm:pt-0 sm:border-t-0">
                                            <Link
                                                href={`/post?type=${d.type}&draft=${d.id}`}
                                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors flex-1 sm:flex-initial"
                                            >
                                                <Pencil className="w-3.5 h-3.5" /> Resume
                                            </Link>
                                            <button
                                                onClick={() => handleDeleteDraft(d.id)}
                                                title="Delete draft"
                                                className="inline-flex items-center justify-center p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function PostAdContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const editId = searchParams.get('edit');
    const editType = searchParams.get('type') as DraftType | null;
    const draftId = searchParams.get('draft');
    const isEdit = !!editId;
    const hasType = editType === 'job' || editType === 'room';

    const [checkingAuth, setCheckingAuth] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            const currentUrl = window.location.pathname + window.location.search;
            router.push(`/login?redirect=${encodeURIComponent(currentUrl)}`);
        } else {
            setCheckingAuth(false);
        }
    }, [router]);

    if (checkingAuth) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-indigo-600 dark:text-indigo-300 font-bold bg-gray-50 dark:bg-slate-950">
                <Loader2 className="w-10 h-10 animate-spin mb-4" /> Verifying Authentication...
            </div>
        );
    }

    if (!isEdit && !hasType) {
        return <PostChooser onPick={(type) => router.push(`/post?type=${type}`)} />;
    }

    return <PostForm
        editId={editId}
        editType={editType as DraftType}
        draftId={draftId}
        isEdit={isEdit}
    />;
}

function PostForm({ editId, editType, draftId, isEdit }: {
    editId: string | null;
    editType: DraftType;
    draftId: string | null;
    isEdit: boolean;
}) {
    const router = useRouter();
    const { showConfirm } = useConfirm();
    const adCategory: DraftType = editType;
    const [message, setMessage] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(isEdit);
    const [activeDraftId, setActiveDraftId] = useState<string | null>(draftId);

    const [title, setTitle] = useState('');
    const [location, setLocation] = useState('');
    const [salaryRange, setSalaryRange] = useState('');
    const [jobType, setJobType] = useState('FT');
    const [requirements, setRequirements] = useState('');
    const [pricePerWeek, setPricePerWeek] = useState('');
    const [roomType, setRoomType] = useState('PR');
    const [amenities, setAmenities] = useState('');

    const [requirementsList, setRequirementsList] = useState<string[]>([]);
    const [reqInput, setReqInput] = useState('');
    const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
    const [customAmenityInput, setCustomAmenityInput] = useState('');

    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
    const [submitting, setSubmitting] = useState(false);

    const formRef = useRef<HTMLFormElement>(null);

    // Color definitions based on listing category
    const isJob = adCategory === 'job';
    const accentText = isJob ? 'text-indigo-600 dark:text-indigo-400' : 'text-emerald-600 dark:text-emerald-400';
    const accentHeading = isJob ? 'text-indigo-900 dark:text-indigo-300' : 'text-emerald-900 dark:text-emerald-300';
    const accentBg = isJob
        ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 shadow-[0_4px_14px_rgba(79,70,229,0.35)] hover:shadow-[0_6px_20px_rgba(79,70,229,0.45)]'
        : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-emerald-500 shadow-[0_4px_14px_rgba(16,185,129,0.35)] hover:shadow-[0_6px_20px_rgba(16,185,129,0.45)]';
    const accentRing = isJob ? 'focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500' : 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500';
    const accentFocusWithin = isJob ? 'focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500' : 'focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500';
    const accentHoverBorder = isJob ? 'hover:border-indigo-400' : 'hover:border-emerald-400';
    const accentUploadText = isJob ? 'text-indigo-600' : 'text-emerald-600';
    const accentHoverIcon = isJob ? 'group-hover:text-indigo-500' : 'group-hover:text-emerald-500';
    const accentBadge = isJob
        ? 'bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200 dark:border-indigo-800/30'
        : 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800/30';
    const blurOrbColor = isJob
        ? 'bg-indigo-50 dark:bg-indigo-900/20'
        : 'bg-emerald-50 dark:bg-emerald-900/20';

    // Premium Input/Select/Textarea Styling Classes
    const inputFieldClass = `w-full p-3.5 md:p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700/80 rounded-xl focus:outline-none ${accentRing} transition-all font-medium text-sm md:text-base text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 shadow-sm`;
    const selectFieldClass = `w-full p-3.5 md:p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700/80 rounded-xl focus:outline-none ${accentRing} transition-all font-medium text-sm md:text-base text-gray-700 dark:text-slate-300 shadow-sm`;
    const textareaFieldClass = `w-full p-3.5 md:p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700/80 rounded-xl focus:outline-none ${accentRing} transition-all font-medium text-sm md:text-base text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 shadow-sm`;

    const PREDEFINED_AMENITIES = [
        { label: 'WiFi', icon: Wifi },
        { label: 'Parking', icon: Car },
        { label: 'Private Bathroom', icon: Bath },
        { label: 'Air Conditioning', icon: Wind },
        { label: 'Kitchen Access', icon: Utensils },
        { label: 'Furnished', icon: Bed },
        { label: 'Gym', icon: Dumbbell },
        { label: 'Swimming Pool', icon: Droplet },
        { label: 'Laundry/Washing Machine', icon: Disc }
    ];

    const updateRequirements = (newList: string[]) => {
        setRequirementsList(newList);
        setRequirements(newList.join('\n'));
    };

    const updateAmenities = (newList: string[]) => {
        setSelectedAmenities(newList);
        setAmenities(newList.join(', '));
    };

    const handleAddCustomAmenity = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const trimmed = customAmenityInput.trim();
        if (trimmed && !selectedAmenities.includes(trimmed)) {
            const next = [...selectedAmenities, trimmed];
            updateAmenities(next);
        }
        setCustomAmenityInput('');
    };

    const handleTogglePredefinedAmenity = (label: string) => {
        let next: string[];
        if (selectedAmenities.includes(label)) {
            next = selectedAmenities.filter(item => item !== label);
        } else {
            next = [...selectedAmenities, label];
        }
        updateAmenities(next);
    };

    const handleRemoveAmenityBadge = (val: string) => {
        const next = selectedAmenities.filter(item => item !== val);
        updateAmenities(next);
    };

    const handleAddRequirement = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const trimmed = reqInput.trim();
        if (trimmed && !requirementsList.includes(trimmed)) {
            const next = [...requirementsList, trimmed];
            updateRequirements(next);
        }
        setReqInput('');
    };

    const handleRemoveRequirement = (index: number) => {
        const next = requirementsList.filter((_, idx) => idx !== index);
        updateRequirements(next);
    };

    // Load existing draft when ?draft=ID is present
    useEffect(() => {
        if (isEdit) return;
        if (!draftId) return;
        const drafts = readDrafts();
        const d = drafts.find(x => x.id === draftId);
        if (!d) return;
        setTitle(d.title);
        setLocation(d.location);
        setDescription(d.description);
        setSalaryRange(d.salaryRange);
        setJobType(d.jobType || 'FT');
        setRequirements(d.requirements);
        setRequirementsList(d.requirements ? d.requirements.split('\n').map(r => r.trim()).filter(Boolean) : []);
        setPricePerWeek(d.pricePerWeek);
        setRoomType(d.roomType || 'PR');
        setAmenities(d.amenities);
        setSelectedAmenities(d.amenities ? d.amenities.split(',').map(a => a.trim()).filter(Boolean) : []);
    }, [draftId, isEdit]);

    // Load existing listing when editing
    useEffect(() => {
        if (!isEdit || !editId) return;
        const token = localStorage.getItem('access_token');
        const endpoint = editType === 'job'
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${editId}/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/rooms/${editId}/`;

        axios.get(endpoint, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => {
                const data = res.data;
                setTitle(data.title);
                setLocation(data.location);
                setDescription(data.description);

                if (editType === 'job') {
                    setSalaryRange(data.salary_range);
                    setJobType(data.job_type);
                    setRequirements(data.requirements);
                    setRequirementsList(data.requirements ? data.requirements.split('\n').map((r: string) => r.trim()).filter(Boolean) : []);
                } else {
                    setPricePerWeek(data.price_per_week);
                    setRoomType(data.room_type);
                    setAmenities(data.amenities);
                    setSelectedAmenities(data.amenities ? data.amenities.split(',').map((a: string) => a.trim()).filter(Boolean) : []);
                }

                if (data.cover_image) {
                    let coverUrl = data.cover_image.startsWith('http') ? data.cover_image : `${process.env.NEXT_PUBLIC_API_URL}${data.cover_image}`;
                    if (process.env.NEXT_PUBLIC_API_URL?.startsWith('https://') && coverUrl.startsWith('http://')) {
                        coverUrl = coverUrl.replace('http://', 'https://');
                    }
                    setCoverPreview(coverUrl);
                }
                if (data.gallery) {
                    let galleryUrls = data.gallery;
                    if (process.env.NEXT_PUBLIC_API_URL?.startsWith('https://')) {
                        galleryUrls = galleryUrls.map((url: string) => url.startsWith('http://') ? url.replace('http://', 'https://') : url);
                    }
                    setGalleryPreviews(galleryUrls);
                }
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                const status = err.response?.status;
                const detail = err.response?.data?.detail || '';
                if (status === 401 || detail.includes('token') || detail.includes('Token')) {
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('refresh_token');
                    setMessage('Session expired. Redirecting to login...');
                    setTimeout(() => {
                        const currentUrl = window.location.pathname + window.location.search;
                        router.push(`/login?redirect=${encodeURIComponent(currentUrl)}`);
                    }, 1500);
                } else {
                    setMessage('Error loading listing data');
                }
                setLoading(false);
            });
    }, [isEdit, editId, editType, router]);

    const buildDraft = useCallback((): Draft => ({
        id: activeDraftId || `${Date.now()}`,
        type: adCategory,
        title,
        location,
        description,
        salaryRange,
        jobType,
        requirements,
        pricePerWeek,
        roomType,
        amenities,
        updatedAt: new Date().toISOString(),
    }), [activeDraftId, adCategory, title, location, description, salaryRange, jobType, requirements, pricePerWeek, roomType, amenities]);

    const persistDraft = useCallback((): Draft | null => {
        const d = buildDraft();
        if (!draftHasContent(d)) return null;
        const all = readDrafts();
        const existing = all.findIndex(x => x.id === d.id);
        if (existing >= 0) {
            all[existing] = d;
        } else {
            all.push(d);
        }
        writeDrafts(all);
        if (!activeDraftId) setActiveDraftId(d.id);
        return d;
    }, [buildDraft, activeDraftId]);

    const removeActiveDraft = useCallback(() => {
        if (!activeDraftId) return;
        const all = readDrafts().filter(x => x.id !== activeDraftId);
        writeDrafts(all);
    }, [activeDraftId]);

    const handleBack = () => {
        if (isEdit) {
            router.back();
            return;
        }
        const saved = persistDraft();
        if (saved) {
            router.push('/post');
        } else {
            router.back();
        }
    };

    const handleCancel = () => {
        if (isEdit) {
            router.push('/profile');
            return;
        }
        const d = buildDraft();
        if (draftHasContent(d)) {
            const keep = confirm('Save this listing as a draft before leaving?');
            if (keep) {
                persistDraft();
            } else if (activeDraftId) {
                removeActiveDraft();
            }
        }
        router.push('/');
    };

    const handleCoverSelect = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setCoverFile(file);
            setCoverPreview(URL.createObjectURL(file));
        }
    };

    const handleGallerySelect = (e: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        const newFiles = [...galleryFiles, ...files];
        setGalleryFiles(newFiles);
        const newLocalPreviews = files.map(f => URL.createObjectURL(f));
        setGalleryPreviews(prev => [...prev, ...newLocalPreviews]);
        e.target.value = '';
    };

    const removeGalleryFile = (index: number) => {
        const newPreviews = [...galleryPreviews];
        newPreviews.splice(index, 1);
        setGalleryPreviews(newPreviews);
        const localIdx = index - (galleryPreviews.length - galleryFiles.length);
        if (localIdx >= 0) {
            const newFiles = [...galleryFiles];
            newFiles.splice(localIdx, 1);
            setGalleryFiles(newFiles);
        }
    };

    const removeCoverFile = () => {
        setCoverFile(null);
        setCoverPreview(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const titleError = validateRequired(title, 'Title') || validateMaxLength(title, 255, 'Title');
        const locationError = validateRequired(location, 'Location') || validateMaxLength(location, 255, 'Location');
        const descPlainLength = (description || '').replace(/<[^>]*>/g, '').length;
        const descError = descPlainLength > 10000 ? 'Description cannot exceed 10,000 characters.' : null;
        const reqsError = adCategory === 'job' ? validateMaxLength(requirements, 5000, 'Requirements') : null;
        
        let validationError = titleError || locationError || descError || reqsError;
        if (!validationError) {
            if (adCategory === 'job' && requirementsList.length === 0) {
                validationError = 'Please add at least one job requirement.';
            } else if (adCategory === 'room' && selectedAmenities.length === 0) {
                validationError = 'Please select or add at least one amenity.';
            }
        }

        const firstError = validationError;
        if (firstError) {
            setMessage(firstError);
            return;
        }

        setMessage('Submitting...');
        setSubmitting(true);

        const token = localStorage.getItem('access_token');
        const headers = {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
        };

        let endpoint = adCategory === 'job'
            ? `${process.env.NEXT_PUBLIC_API_URL}/api/jobs/`
            : `${process.env.NEXT_PUBLIC_API_URL}/api/rooms/`;

        if (isEdit) {
            endpoint += `${editId}/`;
        }

        const formData = new FormData();
        formData.append('title', title);
        formData.append('location', location);
        formData.append('description', description);

        if (adCategory === 'job') {
            formData.append('salary_range', salaryRange);
            formData.append('job_type', jobType);
            formData.append('requirements', requirements);
        } else {
            formData.append('price_per_week', pricePerWeek);
            formData.append('room_type', roomType);
            formData.append('amenities', amenities);
        }

        if (coverFile) {
            formData.append('cover_image', coverFile);
        } else if (isEdit && !coverPreview) {
            formData.append('cover_image', '');
        }

        galleryFiles.forEach(file => {
            formData.append('images', file);
        });

        if (isEdit) {
            const keptExisting = galleryPreviews.filter(url => !url.startsWith('blob:'));
            formData.append('kept_gallery_images', JSON.stringify(keptExisting));
        }

        try {
            if (isEdit) {
                await axios.patch(endpoint, formData, { headers });
                setMessage('Ad updated successfully!');
            } else {
                await axios.post(endpoint, formData, { headers });
                setMessage('Ad posted successfully!');
                removeActiveDraft();
            }
            setTimeout(() => router.push('/profile'), 1500);
        } catch (err: any) {
            console.error(err);
            const status = err.response?.status;
            const detail = err.response?.data?.detail || 'Error saving ad';
            if (status === 401 || detail.includes('token') || detail.includes('Token')) {
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
                setMessage('Session expired. Redirecting to login...');
                setTimeout(() => {
                    const currentUrl = window.location.pathname + window.location.search;
                    router.push(`/login?redirect=${encodeURIComponent(currentUrl)}`);
                }, 1500);
            } else {
                setMessage(detail);
            }
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-slate-950 dark:to-slate-900 py-6 md:py-12 px-4 text-gray-900 dark:text-slate-100 font-sans">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between mb-4 md:mb-6">
                    <button
                        onClick={handleBack}
                        className={`inline-flex items-center gap-2 text-sm font-bold text-gray-500 dark:text-slate-400 hover:${accentText} transition-colors cursor-pointer`}
                    >
                        <ChevronLeft className="w-4 h-4" /> Back
                    </button>
                    <span className={`text-[10px] md:text-xs uppercase tracking-widest px-2.5 py-1 rounded-full ${accentBadge}`}>
                        {adCategory === 'job' ? 'Job listing' : 'Room listing'}
                    </span>
                </div>

                <div className="text-center mb-6 md:mb-10">
                    <h1 className={`text-2xl md:text-4xl font-black ${accentHeading} mb-3 md:mb-4 tracking-tight`}>
                        {isEdit ? 'Edit Your Listing' : (adCategory === 'job' ? 'Create a Job Listing' : 'Create a Room Listing')}
                    </h1>
                    <p className="text-gray-500 dark:text-slate-400 text-sm md:text-lg max-w-2xl mx-auto">
                        {isEdit ? 'Update the details below to refresh your listing on SettleAU.' : 'Fill out the details below to publish your ad to our marketplace.'}
                    </p>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 sm:p-8 rounded-2xl md:rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800/80 relative overflow-hidden">
                    <div className={`absolute top-0 right-0 w-64 h-64 ${blurOrbColor} rounded-full blur-3xl -z-10 opacity-50 transform translate-x-1/2 -translate-y-1/2`}></div>

                    <form ref={formRef} onSubmit={handleSubmit} className="space-y-6 md:space-y-8">

                        {/* Panel 1: Basic Information */}
                        <div className="bg-gray-50/50 dark:bg-slate-950/20 border border-gray-100 dark:border-slate-800/60 rounded-2xl p-5 md:p-6 space-y-4 md:space-y-6 shadow-sm hover:shadow-md transition-shadow">
                            <h2 className="text-base md:text-lg font-extrabold text-gray-800 dark:text-slate-200 pb-3 border-b border-gray-100 dark:border-slate-800/80 flex items-center gap-2.5">
                                <span className={`w-8 h-8 rounded-lg ${isJob ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'} flex items-center justify-center shrink-0`}>
                                    <FileText className="w-4 h-4" />
                                </span>
                                <span>Basic Information</span>
                            </h2>

                            <div>
                                <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-305 mb-2">Listing Title</label>
                                <div className="relative">
                                    <Pencil className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-4 h-4 md:w-5 md:h-5 shrink-0" />
                                    <input
                                        value={title}
                                        onChange={e => setTitle(e.target.value)}
                                        required
                                        maxLength={255}
                                        placeholder={adCategory === 'job' ? "e.g. Senior Frontend Developer" : "e.g. Spacious Studio Apartment"}
                                        className={`${inputFieldClass} pl-11 md:pl-12`}
                                    />
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-305">Description</label>
                                    <span className="text-[10px] text-gray-400 dark:text-slate-500 font-semibold">Write detailed information</span>
                                </div>
                                <div className={`bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700/80 overflow-hidden transition-all duration-200 ${accentFocusWithin}`}>
                                    <ReactQuill theme="snow" value={description} onChange={setDescription} className="h-48 md:h-64 border-none" />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-305 mb-2">Location</label>
                                <div className="relative">
                                    <MapPin className={`absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-4 h-4 md:w-5 md:h-5`} />
                                    <input
                                        value={location}
                                        onChange={e => setLocation(e.target.value)}
                                        required
                                        maxLength={255}
                                        placeholder="City, Suburb, or exact address"
                                        className={`${inputFieldClass} pl-11 md:pl-12`}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Panel 2: Media & Images */}
                        <div className="bg-gray-50/50 dark:bg-slate-950/20 border border-gray-100 dark:border-slate-800/60 rounded-2xl p-5 md:p-6 space-y-4 md:space-y-6 shadow-sm hover:shadow-md transition-shadow">
                            <h2 className="text-base md:text-lg font-extrabold text-gray-800 dark:text-slate-200 pb-3 border-b border-gray-100 dark:border-slate-800/80 flex items-center gap-2.5">
                                <span className={`w-8 h-8 rounded-lg ${isJob ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'} flex items-center justify-center shrink-0`}>
                                    <ImageIcon className="w-4 h-4" />
                                </span>
                                <span>Media & Gallery</span>
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-8">
                                <div>
                                    <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-305 mb-2">Cover Image</label>
                                    {!coverPreview ? (
                                        <label className={`flex flex-col items-center justify-center w-full h-40 md:h-48 border-2 border-dashed border-gray-305 dark:border-slate-700 rounded-2xl cursor-pointer bg-white dark:bg-slate-900 hover:bg-gray-50/50 dark:hover:bg-slate-800/40 transition-all duration-300 group ${accentHoverBorder} shadow-sm`}>
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                                                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300">
                                                    <UploadCloud className={`w-5 h-5 md:w-6 md:h-6 text-indigo-500 dark:text-indigo-400`} />
                                                </div>
                                                <p className="mb-1 text-xs md:text-sm text-gray-600 dark:text-slate-300 font-semibold">
                                                    Click to upload cover image
                                                </p>
                                                <p className="text-[10px] text-gray-400 dark:text-slate-500">Supports PNG, JPG, or WEBP (Max 5MB)</p>
                                            </div>
                                            <input type="file" accept="image/*" className="hidden" onChange={handleCoverSelect} />
                                        </label>
                                    ) : (
                                        <div className="relative w-full h-40 md:h-48 rounded-2xl overflow-hidden group shadow-md border border-gray-200 dark:border-slate-800">
                                            <img src={coverPreview} className="w-full h-full object-cover" alt="Cover Preview" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3">
                                                <button type="button" onClick={removeCoverFile} className="bg-rose-600 text-white p-2.5 rounded-full hover:bg-rose-700 transition-all transform hover:scale-110 shadow-lg cursor-pointer">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-305 mb-2">Gallery Images</label>
                                    <label className={`flex flex-col items-center justify-center w-full h-40 md:h-48 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-2xl cursor-pointer bg-white dark:bg-slate-900 hover:bg-gray-50/50 dark:hover:bg-slate-800/40 transition-all duration-300 group ${accentHoverBorder} shadow-sm`}>
                                        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                                            <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300">
                                                <ImageIcon className={`w-5 h-5 md:w-6 md:h-6 text-emerald-500 dark:text-emerald-400`} />
                                            </div>
                                            <p className="mb-1 text-xs md:text-sm text-gray-600 dark:text-slate-300 font-semibold">
                                                Click to upload listing photos
                                            </p>
                                            <p className="text-[10px] text-gray-400 dark:text-slate-500">Add up to 5 photos for your listing</p>
                                        </div>
                                        <input type="file" multiple accept="image/*" className="hidden" onChange={handleGallerySelect} />
                                    </label>
                                </div>
                            </div>

                            {galleryPreviews.length > 0 && (
                                <div className="mt-4">
                                    <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-2">Gallery Preview ({galleryPreviews.length}/5)</p>
                                    <div className="flex gap-4 overflow-x-auto pb-4 pt-1 hide-scrollbar">
                                        {galleryPreviews.map((src, idx) => (
                                            <div key={idx} className="relative w-28 h-28 flex-shrink-0 rounded-2xl overflow-hidden group shadow-md border border-gray-200 dark:border-slate-800 hover:scale-[1.02] transition-transform duration-300">
                                                <img src={src} className="w-full h-full object-cover" alt={`Gallery preview ${idx}`} />
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => removeGalleryFile(idx)}
                                                        className="bg-rose-600 text-white p-2 rounded-full hover:bg-rose-700 transition-all transform hover:scale-110 shadow-lg cursor-pointer"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                                <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md text-[9px] font-black text-white px-2 py-0.5 rounded-md">
                                                    Photo {idx + 1}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Panel 3: Specific Details */}
                        <div className="bg-gray-50/50 dark:bg-slate-950/20 border border-gray-100 dark:border-slate-800/60 rounded-2xl p-5 md:p-6 space-y-4 md:space-y-6 shadow-sm hover:shadow-md transition-shadow">
                            <h2 className="text-base md:text-lg font-extrabold text-gray-800 dark:text-slate-200 pb-3 border-b border-gray-100 dark:border-slate-800/80 flex items-center gap-2.5">
                                <span className={`w-8 h-8 rounded-lg ${isJob ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'} flex items-center justify-center shrink-0`}>
                                    <List className="w-4 h-4" />
                                </span>
                                <span>Specific Details</span>
                            </h2>

                            {adCategory === 'job' ? (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Salary Range</label>
                                            <div className="relative">
                                                <DollarSign className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-4 h-4 md:w-5 md:h-5 shrink-0" />
                                                <input
                                                    value={salaryRange}
                                                    onChange={e => setSalaryRange(e.target.value)}
                                                    required
                                                    placeholder="$50k - $70k or $25/hr"
                                                    className={`${inputFieldClass} pl-11 md:pl-12`}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Job Type</label>
                                            <div className="relative">
                                                <Briefcase className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-4 h-4 md:w-5 md:h-5 shrink-0" />
                                                <select value={jobType} onChange={e => setJobType(e.target.value)} className={`${selectFieldClass} pl-11 md:pl-12`}>
                                                    <option value="FT">Full-time</option>
                                                    <option value="PT">Part-time</option>
                                                    <option value="CT">Contract</option>
                                                    <option value="CS">Casual</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300">Key Requirements</label>
                                            <span className="text-[10px] text-indigo-500 dark:text-indigo-400 font-bold">Add specific requirements/skills one by one</span>
                                        </div>

                                        <div className="flex gap-2">
                                            <input
                                                value={reqInput}
                                                onChange={e => setReqInput(e.target.value)}
                                                onKeyDown={e => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        handleAddRequirement();
                                                    }
                                                }}
                                                placeholder="e.g. 2+ years of experience in hospitality, Food Safety Supervisor certificate"
                                                className="w-full p-3.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 shadow-sm"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleAddRequirement()}
                                                className="px-5 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-sm transition-all duration-200 active:scale-[0.98] flex items-center gap-1.5 shrink-0"
                                            >
                                                <Plus className="w-4 h-4" /> Add
                                            </button>
                                        </div>

                                        {/* Requirements List Display */}
                                        {requirementsList.length > 0 ? (
                                            <div className="space-y-2.5">
                                                {requirementsList.map((req, idx) => (
                                                    <div
                                                        key={idx}
                                                        className="flex items-start justify-between gap-4 p-3.5 bg-gray-50/70 dark:bg-slate-950/40 rounded-xl border border-gray-100 dark:border-slate-800/80 hover:shadow-sm transition-all"
                                                    >
                                                        <div className="flex gap-3 min-w-0">
                                                            <span className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-extrabold text-xs shrink-0 mt-0.5">
                                                                {idx + 1}
                                                            </span>
                                                            <p className="text-sm font-semibold text-gray-750 dark:text-slate-300 leading-relaxed break-words min-w-0">
                                                                {req}
                                                            </p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveRequirement(idx)}
                                                            className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 p-1.5 rounded-lg transition-colors shrink-0"
                                                            title="Remove requirement"
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="py-6 border-2 border-dashed border-gray-200 dark:border-slate-800/80 rounded-xl text-center text-gray-400 dark:text-slate-500 text-sm font-medium">
                                                No requirements added yet. Minimum 1 requirement recommended.
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Price per Week ($)</label>
                                            <div className="relative">
                                                <DollarSign className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-4 h-4 md:w-5 md:h-5 shrink-0" />
                                                <input
                                                    value={pricePerWeek}
                                                    onChange={e => setPricePerWeek(e.target.value)}
                                                    type="number"
                                                    step="0.01"
                                                    required
                                                    placeholder="e.g. 250"
                                                    className={`${inputFieldClass} pl-11 md:pl-12`}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">Room Type</label>
                                            <div className="relative">
                                                <Home className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-500 w-4 h-4 md:w-5 md:h-5 shrink-0" />
                                                <select value={roomType} onChange={e => setRoomType(e.target.value)} className={`${selectFieldClass} pl-11 md:pl-12`}>
                                                    <option value="ST">Studio</option>
                                                    <option value="SH">Shared Room</option>
                                                    <option value="PR">Private Room</option>
                                                    <option value="UN">Unit</option>
                                                    <option value="AP">Apartment</option>
                                                    <option value="HO">House</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="block text-sm font-bold text-gray-700 dark:text-slate-305">Included Amenities</label>
                                            <span className="text-[10px] text-emerald-500 dark:text-emerald-400 font-bold">Select from below or add custom ones</span>
                                        </div>
                                        
                                        {/* Predefined Icon Grid */}
                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                                            {PREDEFINED_AMENITIES.map((item) => {
                                                const IconComponent = item.icon;
                                                const isSelected = selectedAmenities.includes(item.label);
                                                return (
                                                    <button
                                                        key={item.label}
                                                        type="button"
                                                        onClick={() => handleTogglePredefinedAmenity(item.label)}
                                                        className={`flex items-center gap-3 p-3.5 rounded-xl border text-sm font-bold transition-all duration-200 text-left active:scale-[0.98] ${
                                                            isSelected
                                                                ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-sm'
                                                                : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-650 dark:text-slate-400 hover:border-gray-300 dark:hover:border-slate-700 hover:bg-gray-50/50 dark:hover:bg-slate-800/40'
                                                        }`}
                                                    >
                                                        <IconComponent className={`w-4 h-4 shrink-0 ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-slate-500'}`} />
                                                        <span className="truncate">{item.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {/* Custom Amenity Builder */}
                                        <div className="space-y-3">
                                            <div className="flex gap-2">
                                                <input
                                                    value={customAmenityInput}
                                                    onChange={e => setCustomAmenityInput(e.target.value)}
                                                    onKeyDown={e => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            handleAddCustomAmenity();
                                                        }
                                                    }}
                                                    placeholder="Add other amenity (e.g. Balcony, Study Desk)"
                                                    className="w-full p-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 shadow-sm"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleAddCustomAmenity()}
                                                    className="px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-sm transition-all duration-200 active:scale-[0.98] flex items-center gap-1.5 shrink-0"
                                                >
                                                    <Plus className="w-4 h-4" /> Add
                                                </button>
                                            </div>

                                            {/* Render Selected Amenities as Badges */}
                                            {selectedAmenities.length > 0 && (
                                                <div className="flex flex-wrap gap-2 pt-1">
                                                    {selectedAmenities.map((val) => {
                                                        const isPredefined = PREDEFINED_AMENITIES.some(p => p.label === val);
                                                        return (
                                                            <span
                                                                key={val}
                                                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm border transition-all ${
                                                                    isPredefined
                                                                        ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-100/60 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                                                                        : 'bg-indigo-50/60 dark:bg-indigo-950/20 border-indigo-100/60 dark:border-indigo-900/30 text-indigo-700 dark:text-indigo-300'
                                                                }`}
                                                            >
                                                                {val}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveAmenityBadge(val)}
                                                                    className="hover:bg-black/10 dark:hover:bg-white/10 rounded-full p-0.5 transition-colors shrink-0"
                                                                >
                                                                    <X className="w-3 h-3" />
                                                                </button>
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Submit and Action Buttons */}
                        <div className="pt-6 border-t border-gray-100 dark:border-slate-800/80 mt-8 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4">
                            {/* Left Side: Cancel */}
                            <div>
                                <button
                                    type="button"
                                    onClick={isEdit ? () => router.push('/profile') : handleCancel}
                                    className="w-full sm:w-auto bg-transparent border border-transparent hover:border-gray-200 dark:hover:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/50 text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-slate-200 font-bold py-3 px-5 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-sm cursor-pointer"
                                >
                                    <X className="w-4 h-4" /> Cancel
                                </button>
                            </div>

                            {/* Right Side: Save Draft & Publish */}
                            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                                {!isEdit && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const saved = persistDraft();
                                            if (saved) {
                                                setMessage('Draft saved.');
                                            } else {
                                                setMessage('Add some content first.');
                                            }
                                        }}
                                        className="w-full sm:w-auto bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-gray-300 dark:hover:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-800/60 font-bold py-3 px-5 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-sm cursor-pointer shadow-sm"
                                    >
                                        <FilePlus2 className="w-4 h-4 text-gray-500 dark:text-slate-400" /> Save as Draft
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className={`w-full sm:w-auto text-white font-extrabold py-3.5 px-6 rounded-xl transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0 ${accentBg} flex items-center justify-center gap-2 text-sm md:text-base cursor-pointer`}
                                >
                                    {submitting ? (
                                        <><Loader2 className="w-4 h-4 animate-spin" /> {isEdit ? 'Updating…' : 'Publishing…'}</>
                                    ) : (
                                        <><CheckCircle2 className="w-4 h-4" /> {isEdit ? 'Update Listing' : `Publish ${adCategory === 'job' ? 'Job' : 'Room'} Listing`}</>
                                    )}
                                </button>
                            </div>
                        </div>

                        {message && (
                            <div className="mt-2 text-center">
                                <p className={`inline-flex items-center px-6 py-3 rounded-xl font-bold text-sm ${message.includes('success') || message === 'Draft saved.' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800/50' : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800/50'}`}>
                                    {message.includes('success') ? <CheckCircle2 className="w-4 h-4 mr-2" /> : null}
                                    {message}
                                </p>
                            </div>
                        )}
                    </form>
                </div>
            </div>
        </div>
    );
}

export default function PostAd() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
            <PostAdContent />
        </Suspense>
    );
}
