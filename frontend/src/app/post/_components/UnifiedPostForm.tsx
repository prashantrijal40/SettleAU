"use client";
/**
 * Schema-driven post form. One component handles all 6 marketplace categories.
 *
 * Inputs:
 *  - schema: which fields to render and how to serialize them
 *  - editId/isEdit: if editing an existing listing, fetch + prefill
 *  - draftId: if resuming a draft from localStorage
 *
 * Drafts live in localStorage under the same key as the legacy chooser
 * (`settleau_drafts`), so the chooser can see drafts from any category.
 */
import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
    UploadCloud, Image as ImageIcon, MapPin, FileText, ChevronLeft, Pencil,
    Loader2, X, Trash2, Sparkles, AlertTriangle, Lightbulb,
} from 'lucide-react';
import { useConfirm } from '../../../context/ConfirmContext';
import { cn } from '../../../components/ui/cn';
import { safeBack } from '../../../components/BackNavigation';
import { MARKETPLACE_REGISTRY } from '../../marketplace/_components/marketplace-registry';
import {
    Field, FieldStub, TextField, SelectField, CurrencyField, NumberField,
    YearField, KmsField, DateField, DateTimeField, ToggleField, ChipsField,
    PredefinedChipsField, type AccentPalette,
} from './PostFormFields';
import {
    POST_SCHEMAS, runFieldValidation, type CategorySchema, type PostFormState,
} from './post-schema';
import type { MarketplaceCategory } from '../../../types';
import 'react-quill-new/dist/quill.bubble.css';
import ListingCard from '../../../components/ListingCard';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });
const API = process.env.NEXT_PUBLIC_API_URL;
const DRAFTS_KEY = 'settleau_drafts';

// ── Draft shape (one entry per category) ───────────────────────────

export interface UnifiedDraft {
    id: string;
    category: MarketplaceCategory;
    title: string;
    location: string;
    description: string;
    state: PostFormState;
    updatedAt: string;
}

export const readDrafts = (): UnifiedDraft[] => {
    if (typeof window === 'undefined') return [];
    try {
        const raw = localStorage.getItem(DRAFTS_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        // Migrate legacy 'job'/'room' drafts that had a flat shape
        return parsed.map((d): UnifiedDraft | null => {
            if (!d || typeof d !== 'object') return null;
            if (d.category && d.state) {
                return d as UnifiedDraft;
            }
            // Legacy migration: type='job'|'room' with flat fields
            if (d.type === 'job') {
                return {
                    id: String(d.id || Date.now()),
                    category: 'jobs',
                    title: d.title || '',
                    location: d.location || '',
                    description: d.description || '',
                    state: {
                        salary_range: d.salaryRange || '',
                        job_type: d.jobType || 'FT',
                        requirements: typeof d.requirements === 'string'
                            ? d.requirements.split('\n').map((r: string) => r.trim()).filter(Boolean)
                            : [],
                    },
                    updatedAt: d.updatedAt || new Date().toISOString(),
                };
            }
            if (d.type === 'room') {
                return {
                    id: String(d.id || Date.now()),
                    category: 'rooms',
                    title: d.title || '',
                    location: d.location || '',
                    description: d.description || '',
                    state: {
                        price_per_week: d.pricePerWeek || '',
                        room_type: d.roomType || 'PR',
                        amenities: typeof d.amenities === 'string'
                            ? d.amenities.split(',').map((a: string) => a.trim()).filter(Boolean)
                            : [],
                    },
                    updatedAt: d.updatedAt || new Date().toISOString(),
                };
            }
            return null;
        }).filter((d): d is UnifiedDraft => d !== null);
    } catch {
        return [];
    }
};

export const writeDrafts = (drafts: UnifiedDraft[]) => {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
    } catch {
        /* quota exceeded — ignore */
    }
};

const draftHasContent = (d: UnifiedDraft): boolean => {
    if (d.title.trim() || d.location.trim()) return true;
    if (d.description && d.description.replace(/<[^>]*>/g, '').trim()) return true;
    for (const v of Object.values(d.state)) {
        if (Array.isArray(v) && v.length > 0) return true;
        if (typeof v === 'string' && v.trim()) return true;
        if (typeof v === 'number' && v !== 0) return true;
    }
    return false;
};

// ── Accent palette derived from registry ────────────────────────────

function paletteFor(category: MarketplaceCategory): AccentPalette {
    const reg = MARKETPLACE_REGISTRY[category];
    return {
        text: reg.accent.text,
        ring: 'focus:ring-current/30',     // tailwind doesn't ship dynamic ring colour — we lean on the parent
        badge: reg.accent.tint,
        badgeText: reg.accent.text,
    };
}

// ── Component ──────────────────────────────────────────────────────

interface Props {
    category: MarketplaceCategory;
    editId: string | null;
    draftId: string | null;
    isEdit: boolean;
}

export function UnifiedPostForm({ category, editId, draftId, isEdit }: Props) {
    const router = useRouter();
    const { showConfirm } = useConfirm();
    const schema: CategorySchema = POST_SCHEMAS[category];
    const reg = MARKETPLACE_REGISTRY[category];
    const accent = useMemo(() => paletteFor(category), [category]);
    const CategoryIcon = reg.icon;

    // Shared base fields
    const [title, setTitle] = useState('');
    const [location, setLocation] = useState('');
    const [description, setDescription] = useState('');
    // Category-specific state
    const [state, setState] = useState<PostFormState>({ ...schema.initialState });
    // Media
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
    const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
    // Lifecycle
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(isEdit);
    const [activeDraftId, setActiveDraftId] = useState<string | null>(draftId);
    const formRef = useRef<HTMLFormElement>(null);

    const mockListing = useMemo(() => {
        let cost = '';
        if (category === 'jobs') cost = state.salary_range ? `$${state.salary_range}` : 'Negotiable';
        else if (category === 'rooms') cost = state.price_per_week ? `$${state.price_per_week}/w` : 'Negotiable';
        else if (category === 'items' || category === 'vehicles') cost = state.price ? `$${state.price}` : 'Make an offer';
        else if (category === 'services') cost = state.hourly_rate ? `$${state.hourly_rate}/hr` : (state.fixed_price ? `$${state.fixed_price}` : 'Ask for quote');
        else if (category === 'events') cost = state.ticket_price ? `$${state.ticket_price}` : 'Free';

        const gallery = [];
        if (coverPreview) gallery.push({ image: coverPreview });
        galleryPreviews.forEach(p => gallery.push({ image: p }));
        
        // Ensure we pass the singular type expected by ListingCard
        const mappedType = category === 'jobs' ? 'job' : category === 'rooms' ? 'room' : category.slice(0, -1);

        return {
            id: 'draft',
            type: mappedType,
            title: title || `New ${schema.label} Listing`,
            description: description || 'Description will appear here...',
            location: location || 'Anywhere',
            gallery,
            cost_display: cost,
            created_at: new Date().toISOString(),
            is_saved: false,
        };
    }, [category, title, description, location, state, coverPreview, galleryPreviews, schema.label]);

    const setField = useCallback((name: string, value: string | string[] | boolean | number | null) => {
        setState((prev) => ({ ...prev, [name]: value }));
    }, []);

    // Load existing draft when ?draft=ID
    useEffect(() => {
        if (isEdit || !draftId) return;
        const all = readDrafts();
        const d = all.find(x => x.id === draftId && x.category === category);
        if (!d) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTitle(d.title);
        setLocation(d.location);
        setDescription(d.description);
        setState({ ...schema.initialState, ...d.state });
    }, [draftId, isEdit, category, schema]);

    // Load existing listing when editing
    useEffect(() => {
        if (!isEdit || !editId) return;
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        axios.get(`${API}${schema.editEndpoint(editId)}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        }).then((res) => {
            const data = res.data || {};
            setTitle(String(data.title || ''));
            setLocation(String(data.location || ''));
            setDescription(String(data.description || ''));
            if (schema.fromListing) {
                const mapped = schema.fromListing(data);
                setState((prev) => ({ ...prev, ...mapped }));
            }
            if (data.cover_image) {
                let url = String(data.cover_image);
                if (!url.startsWith('http') && API) url = `${API}${url}`;
                if (API?.startsWith('https://') && url.startsWith('http://')) {
                    url = url.replace('http://', 'https://');
                }
                setCoverPreview(url);
            }
            if (Array.isArray(data.gallery)) {
                // Gallery entries are URL strings from the API, but normalize defensively
                // in case an {image|url|src} object slips through — galleryPreviews must be
                // string[] (later code calls .startsWith on each).
                let urls = (data.gallery as unknown[])
                    .map((g) => {
                        if (typeof g === 'string') return g;
                        if (g && typeof g === 'object') {
                            const o = g as Record<string, unknown>;
                            return String(o.image ?? o.url ?? o.src ?? '');
                        }
                        return '';
                    })
                    .filter(Boolean);
                if (API?.startsWith('https://')) {
                    urls = urls.map(u => u.startsWith('http://') ? u.replace('http://', 'https://') : u);
                }
                setGalleryPreviews(urls);
            }
            setLoading(false);
        }).catch((err) => {
            const status = axios.isAxiosError(err) ? err.response?.status : null;
            if (status === 401) {
                if (typeof window !== 'undefined') {
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('refresh_token');
                    const back = window.location.pathname + window.location.search;
                    router.replace(`/login?redirect=${encodeURIComponent(back)}`);
                }
            } else {
                setMessage('Could not load this listing.');
                setLoading(false);
            }
        });
    }, [isEdit, editId, schema, router]);

    // ── Drafts ─────────────────────────────────────────────────────
    const buildDraft = useCallback((): UnifiedDraft => ({
        id: activeDraftId || `${Date.now()}`,
        category,
        title,
        location,
        description,
        state,
        updatedAt: new Date().toISOString(),
    }), [activeDraftId, category, title, location, description, state]);

    const persistDraft = useCallback((): UnifiedDraft | null => {
        const d = buildDraft();
        if (!draftHasContent(d)) return null;
        const all = readDrafts();
        const ix = all.findIndex(x => x.id === d.id);
        if (ix >= 0) all[ix] = d;
        else all.push(d);
        writeDrafts(all);
        if (!activeDraftId) setActiveDraftId(d.id);
        return d;
    }, [buildDraft, activeDraftId]);

    const removeActiveDraft = useCallback(() => {
        if (!activeDraftId) return;
        const all = readDrafts().filter(x => x.id !== activeDraftId);
        writeDrafts(all);
    }, [activeDraftId]);

    // ── Media handlers ─────────────────────────────────────────────
    const onCoverPick = (e: ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (f) {
            setCoverFile(f);
            setCoverPreview(URL.createObjectURL(f));
        }
    };

    const onGalleryPick = (e: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        const newPreviews = files.map(f => URL.createObjectURL(f));
        setGalleryFiles(prev => [...prev, ...files]);
        setGalleryPreviews(prev => [...prev, ...newPreviews]);
        e.target.value = '';
    };

    const removeGalleryAt = (idx: number) => {
        const next = [...galleryPreviews];
        next.splice(idx, 1);
        setGalleryPreviews(next);
        const localIdx = idx - (galleryPreviews.length - galleryFiles.length);
        if (localIdx >= 0) {
            const f = [...galleryFiles];
            f.splice(localIdx, 1);
            setGalleryFiles(f);
        }
    };

    const removeCover = () => { setCoverFile(null); setCoverPreview(null); };

    // ── Navigation actions ─────────────────────────────────────────
    const handleBack = () => {
        // Persist any in-progress draft, then step back to wherever we came from
        // (normally the chooser). safeBack uses router.back() instead of push('/post')
        // so the browser back button can't bounce forward into the form; and when the
        // form was deep-linked (no in-app history) it falls back to a sensible route
        // instead of leaving the site.
        if (!isEdit) persistDraft();
        safeBack(router, isEdit ? '/dashboard/listings' : '/post');
    };

    const handleCancel = async () => {
        if (isEdit) { router.push('/dashboard/listings'); return; }
        const d = buildDraft();
        if (draftHasContent(d)) {
            const keep = await showConfirm({
                title: 'Save as draft?',
                message: 'Keep this listing as a draft so you can resume it later?',
                confirmText: 'Save draft',
                cancelText: 'Discard',
                type: 'info',
            });
            if (keep) persistDraft();
            else if (activeDraftId) removeActiveDraft();
        }
        router.push('/');
    };

    // ── Submit ─────────────────────────────────────────────────────
    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const err = runFieldValidation(schema, state, title, location, description);
        if (err) { setMessage(err); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
        setMessage('Publishing…');
        setSubmitting(true);

        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        const headers = {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            'Content-Type': 'multipart/form-data',
        };

        const endpoint = isEdit && editId
            ? `${API}${schema.editEndpoint(editId)}`
            : `${API}${schema.createEndpoint}`;

        const fd = new FormData();
        fd.append('title', title);
        fd.append('location', location);
        if (schema.showDescription) fd.append('description', description);
        if (schema.serialize) schema.serialize(state, fd);

        if (coverFile) fd.append('cover_image', coverFile);
        else if (isEdit && !coverPreview) fd.append('cover_image', '');
        galleryFiles.forEach((f) => fd.append('images', f));
        if (isEdit) {
            const keptExisting = galleryPreviews.filter(u => !u.startsWith('blob:'));
            fd.append('kept_gallery_images', JSON.stringify(keptExisting));
        }

        try {
            const res = isEdit
                ? await axios.patch(endpoint, fd, { headers })
                : await axios.post(endpoint, fd, { headers });
            removeActiveDraft();
            setMessage(isEdit ? 'Listing updated.' : 'Listing published!');
            const newId: string | number = res.data?.slug || res.data?.id || editId || '';
            const href = schema.detailHref(newId);
            setTimeout(() => router.push(href), 600);
        } catch (e2) {
            const status = axios.isAxiosError(e2) ? e2.response?.status : null;
            const detail = axios.isAxiosError(e2)
                ? (e2.response?.data?.detail || e2.response?.data?.error || JSON.stringify(e2.response?.data || {}))
                : 'Could not publish your listing.';
            if (status === 401) {
                if (typeof window !== 'undefined') {
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('refresh_token');
                    const back = window.location.pathname + window.location.search;
                    router.replace(`/login?redirect=${encodeURIComponent(back)}`);
                }
            } else {
                setMessage(typeof detail === 'string' ? detail : 'Could not publish your listing.');
            }
            setSubmitting(false);
        }
    };

    // ── Render ─────────────────────────────────────────────────────
    if (loading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-slate-400 font-bold">
                <Loader2 className="w-10 h-10 animate-spin mb-3" /> Loading listing…
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-slate-950 dark:to-slate-900 py-6 md:py-12 px-4 text-gray-900 dark:text-slate-100">
            <div className="max-w-4xl mx-auto">
                {/* Top bar */}
                <div className="flex items-center justify-between mb-4 md:mb-6">
                    <button
                        type="button"
                        onClick={handleBack}
                        className={cn(
                            'inline-flex items-center gap-2 text-sm font-bold text-gray-500 dark:text-slate-400 transition-colors',
                            'hover:' + accent.text,
                        )}
                    >
                        <ChevronLeft className="w-4 h-4" /> Back
                    </button>
                    <span className={cn(
                        'inline-flex items-center gap-1 text-[10px] md:text-xs uppercase tracking-widest px-2.5 py-1 rounded-full font-bold',
                        accent.badge, accent.badgeText,
                    )}>
                        <CategoryIcon className="w-3 h-3" />
                        {schema.label} listing
                    </span>
                </div>

                {/* Hero */}
                <div className="text-center mb-6 md:mb-10">
                    <h1 className={cn(
                        'text-2xl md:text-4xl font-black mb-3 md:mb-4 tracking-tight',
                        accent.text,
                    )}>
                        {isEdit
                            ? `Edit your ${schema.label.toLowerCase()} listing`
                            : `Create a ${schema.label.toLowerCase()} listing`}
                    </h1>
                    <p className="text-gray-500 dark:text-slate-400 text-sm md:text-lg max-w-2xl mx-auto">
                        Fill out the details below and we&apos;ll publish it to the marketplace.
                    </p>
                </div>

                {/* Inline error */}
                {message && (
                    <div className={cn(
                        'mb-4 px-4 py-3 rounded-2xl border text-sm font-bold flex items-start gap-3',
                        submitting || message.endsWith('!') || message.endsWith('…')
                            ? 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200/60 dark:border-indigo-500/30 text-indigo-800 dark:text-indigo-200'
                            : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200/60 dark:border-rose-500/30 text-rose-800 dark:text-rose-200',
                    )}>
                        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{message}</span>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form
                        ref={formRef}
                        onSubmit={onSubmit}
                        className="lg:col-span-2 bg-white dark:bg-slate-900 p-4 sm:p-7 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 relative overflow-hidden"
                    >
                        {/* ── Panel 1: Basics ── */}
                        <Panel
                            icon={<FileText className="w-4 h-4" />}
                            accent={accent}
                            title="Basic information"
                        >
                            <Field label="Listing title" required>
                                <div className="relative">
                                    <Pencil className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 w-4 h-4 md:w-5 md:h-5" />
                                    <input
                                        type="text"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        required
                                        maxLength={255}
                                        placeholder={schema.titlePlaceholder}
                                        className={cn(
                                            'w-full pl-11 md:pl-12 p-3.5 md:p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700/80 rounded-xl',
                                            'focus:outline-none focus:border-current focus:ring-2 focus:ring-current/20 transition-all',
                                            'font-medium text-sm md:text-base text-gray-900 dark:text-slate-100 shadow-sm',
                                            accent.text,
                                        )}
                                    />
                                </div>
                            </Field>

                            {schema.showDescription && (
                                <Field label="Description" help={schema.descriptionHelp}>
                                    <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700/80 overflow-hidden focus-within:border-current focus-within:ring-4 focus-within:ring-current/15 transition-all duration-300">
                                        <ReactQuill
                                            theme="bubble"
                                            value={description}
                                            onChange={setDescription}
                                            placeholder="Press '/' for commands or start typing..."
                                            className="h-48 md:h-64 border-none text-gray-900 dark:text-slate-100 text-sm md:text-base [&_.ql-editor]:min-h-[12rem] [&_.ql-editor]:md:min-h-[16rem]"
                                        />
                                    </div>
                                </Field>
                            )}

                            <Field label="Location" required>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 w-4 h-4 md:w-5 md:h-5" />
                                    <input
                                        type="text"
                                        value={location}
                                        onChange={(e) => setLocation(e.target.value)}
                                        required
                                        maxLength={255}
                                        placeholder="City, suburb, or exact address"
                                        className={cn(
                                            'w-full pl-11 md:pl-12 p-3.5 md:p-4 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700/80 rounded-xl',
                                            'focus:outline-none focus:border-current focus:ring-2 focus:ring-current/20 transition-all',
                                            'font-medium text-sm md:text-base text-gray-900 dark:text-slate-100 shadow-sm',
                                            accent.text,
                                        )}
                                    />
                                </div>
                            </Field>
                        </Panel>

                        {/* ── Panel 2: Category-specific details ── */}
                        <Panel
                            icon={<CategoryIcon className="w-4 h-4" />}
                            accent={accent}
                            title={schema.sectionTitle}
                        >
                            {schema.fields.map((f) => {
                                const visible = !f.visibleWhen || f.visibleWhen(state);
                                if (!visible) {
                                    return f.hiddenStub ? (
                                        <FieldStub key={f.name} label={f.label} value={f.hiddenStub} />
                                    ) : null;
                                }
                                const required = !!f.required || !!(f.requiredWhen && f.requiredWhen(state));
                                const val = state[f.name];

                                if (f.type === 'toggle') {
                                    return (
                                        <Field key={f.name} label={f.label} help={f.help}>
                                            <ToggleField
                                                accent={accent}
                                                value={!!val}
                                                onChange={(v) => setField(f.name, v)}
                                                label={val ? 'On' : 'Off'}
                                            />
                                        </Field>
                                    );
                                }
                                if (f.type === 'chips') {
                                    return (
                                        <Field key={f.name} label={f.label} required={required} help={f.help}>
                                            <ChipsField
                                                accent={accent}
                                                value={Array.isArray(val) ? val : []}
                                                onChange={(v) => setField(f.name, v)}
                                                placeholder={f.placeholder}
                                            />
                                        </Field>
                                    );
                                }
                                if (f.type === 'predefined-chips') {
                                    return (
                                        <Field key={f.name} label={f.label} required={required} help={f.help}>
                                            <PredefinedChipsField
                                                accent={accent}
                                                value={Array.isArray(val) ? val : []}
                                                onChange={(v) => setField(f.name, v)}
                                                options={f.options || []}
                                            />
                                        </Field>
                                    );
                                }
                                if (f.type === 'select') {
                                    return (
                                        <Field key={f.name} label={f.label} required={required} help={f.help}>
                                            <SelectField
                                                accent={accent}
                                                value={String(val ?? '')}
                                                onChange={(v) => setField(f.name, v)}
                                                options={f.options || []}
                                            />
                                        </Field>
                                    );
                                }
                                if (f.type === 'currency') {
                                    return (
                                        <Field key={f.name} label={f.label} required={required} help={f.help}>
                                            <CurrencyField
                                                accent={accent}
                                                value={String(val ?? '')}
                                                onChange={(v) => setField(f.name, v)}
                                                placeholder={f.placeholder}
                                                min={f.min}
                                            />
                                        </Field>
                                    );
                                }
                                if (f.type === 'number') {
                                    return (
                                        <Field key={f.name} label={f.label} required={required} help={f.help}>
                                            <NumberField
                                                accent={accent}
                                                value={String(val ?? '')}
                                                onChange={(v) => setField(f.name, v)}
                                                placeholder={f.placeholder}
                                                min={f.min}
                                                max={f.max}
                                            />
                                        </Field>
                                    );
                                }
                                if (f.type === 'year') {
                                    return (
                                        <Field key={f.name} label={f.label} required={required} help={f.help}>
                                            <YearField
                                                accent={accent}
                                                value={String(val ?? '')}
                                                onChange={(v) => setField(f.name, v)}
                                            />
                                        </Field>
                                    );
                                }
                                if (f.type === 'kms') {
                                    return (
                                        <Field key={f.name} label={f.label} required={required} help={f.help}>
                                            <KmsField
                                                accent={accent}
                                                value={String(val ?? '')}
                                                onChange={(v) => setField(f.name, v)}
                                                placeholder={f.placeholder}
                                            />
                                        </Field>
                                    );
                                }
                                if (f.type === 'date') {
                                    return (
                                        <Field key={f.name} label={f.label} required={required} help={f.help}>
                                            <DateField
                                                accent={accent}
                                                value={String(val ?? '')}
                                                onChange={(v) => setField(f.name, v)}
                                            />
                                        </Field>
                                    );
                                }
                                if (f.type === 'datetime') {
                                    return (
                                        <Field key={f.name} label={f.label} required={required} help={f.help}>
                                            <DateTimeField
                                                accent={accent}
                                                value={String(val ?? '')}
                                                onChange={(v) => setField(f.name, v)}
                                                min={new Date().toISOString().slice(0, 16)}
                                            />
                                        </Field>
                                    );
                                }
                                // text / url default
                                return (
                                    <Field key={f.name} label={f.label} required={required} help={f.help}>
                                        <TextField
                                            accent={accent}
                                            value={String(val ?? '')}
                                            onChange={(v) => setField(f.name, v)}
                                            placeholder={f.placeholder}
                                            type={f.type === 'url' ? 'url' : 'text'}
                                        />
                                    </Field>
                                );
                            })}
                        </Panel>

                        {/* ── Panel 3: Media ── */}
                        <Panel
                            icon={<ImageIcon className="w-4 h-4" />}
                            accent={accent}
                            title="Photos"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                                <Field label="Cover image" help="Shown as the main photo on the marketplace card.">
                                    {!coverPreview ? (
                                        <label className={cn(
                                            'flex flex-col items-center justify-center w-full h-44 border-2 border-dashed rounded-2xl cursor-pointer transition-all group',
                                            'border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800/40',
                                            `hover:border-current`,
                                            accent.text,
                                        )}>
                                            <UploadCloud className="w-7 h-7 mb-2 group-hover:scale-110 transition-transform" />
                                            <p className="text-xs md:text-sm font-bold text-gray-600 dark:text-slate-300">Click to upload</p>
                                            <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">PNG, JPG, or WEBP — max 5MB</p>
                                            <input type="file" accept="image/*" className="hidden" onChange={onCoverPick} />
                                        </label>
                                    ) : (
                                        <div className="relative w-full h-44 rounded-2xl overflow-hidden border border-gray-200 dark:border-slate-800 group shadow-sm">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={coverPreview} alt="Cover preview" className="w-full h-full object-cover" />
                                            <button
                                                type="button"
                                                onClick={removeCover}
                                                className="absolute top-2 right-2 p-2 rounded-full bg-rose-600 text-white shadow-md hover:bg-rose-700 active:scale-95 transition-all opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                                                aria-label="Remove cover image"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    )}
                                </Field>

                                <Field label="Gallery (up to 8 more)" help="Multiple angles, context shots, anything that builds trust.">
                                    <label className={cn(
                                        'flex flex-col items-center justify-center w-full h-44 border-2 border-dashed rounded-2xl cursor-pointer transition-all group',
                                        'border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800/40',
                                        `hover:border-current`,
                                        accent.text,
                                    )}>
                                        <UploadCloud className="w-7 h-7 mb-2 group-hover:scale-110 transition-transform" />
                                        <p className="text-xs md:text-sm font-bold text-gray-600 dark:text-slate-300">Add gallery photos</p>
                                        <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">{galleryPreviews.length} added so far</p>
                                        <input type="file" accept="image/*" multiple className="hidden" onChange={onGalleryPick} />
                                    </label>
                                </Field>
                            </div>

                            {galleryPreviews.length > 0 && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                    {galleryPreviews.map((p, i) => (
                                        <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 dark:border-slate-800 group">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={p} alt={`Gallery ${i + 1}`} className="w-full h-full object-cover" />
                                            <button
                                                type="button"
                                                onClick={() => removeGalleryAt(i)}
                                                aria-label={`Remove image ${i + 1}`}
                                                className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-rose-600 text-white shadow opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-rose-700"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Panel>

                        {/* ── Submit ── */}
                        <div className="flex items-center justify-between gap-3 pt-4 mt-2 border-t border-gray-100 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="px-4 py-2.5 rounded-full text-sm font-bold text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800/60 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className={cn(
                                    'inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm md:text-base font-black text-white shadow-md transition-all active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed',
                                    `bg-gradient-to-r ${reg.accent.gradient}`,
                                )}
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        {isEdit ? 'Saving…' : 'Publishing…'}
                                    </>
                                ) : (
                                    <>
                                        {isEdit ? 'Save changes' : `Publish ${schema.label.toLowerCase()}`}
                                    </>
                                )}
                            </button>
                        </div>
                    </form>

                    {/* ── Tips sidebar ── */}
                    <aside className="lg:sticky lg:top-24 self-start space-y-6">
                        {/* Live Preview Card */}
                        <div>
                            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-3 ml-1">
                                Live Preview
                            </h3>
                            <div className="pointer-events-none h-[420px]">
                                <ListingCard listing={mockListing} isPreview />
                            </div>
                        </div>

                        {/* Glassmorphic Tips */}
                        <div className={cn(
                            'rounded-3xl p-5 border relative overflow-hidden backdrop-blur-md shadow-lg',
                            'bg-slate-900 border-slate-800',
                        )}>
                            <div className={cn("absolute inset-0 opacity-15 bg-gradient-to-br", reg.accent.gradient)} />
                            <div className="relative z-10 text-slate-100">
                                <div className="flex items-center gap-2 mb-2">
                                    <Lightbulb className={cn("w-4 h-4", accent.text)} />
                                    <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300">
                                        Tips for great {schema.label.toLowerCase()} listings
                                    </h3>
                                </div>
                                <ul className="space-y-2.5 mt-3">
                                    {schema.tips.map((t, i) => (
                                        <li key={i} className="text-xs md:text-sm leading-relaxed flex items-start gap-2 text-slate-300">
                                            <span aria-hidden className={cn("mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 bg-gradient-to-br", reg.accent.gradient)} />
                                            <span>{t}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}

// ── Section panel wrapper ──────────────────────────────────────────

function Panel({
    icon, accent, title, children,
}: { icon: React.ReactNode; accent: AccentPalette; title: string; children: React.ReactNode }) {
    return (
        <section className="bg-gray-50/50 dark:bg-slate-950/30 border border-gray-100 dark:border-slate-800/60 rounded-2xl p-5 md:p-6 mb-5 space-y-5">
            <h2 className="text-base md:text-lg font-extrabold text-gray-800 dark:text-slate-200 pb-3 border-b border-gray-100 dark:border-slate-800/70 flex items-center gap-2.5">
                <span className={cn(
                    'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                    accent.badge, accent.badgeText,
                )}>
                    {icon}
                </span>
                <span>{title}</span>
            </h2>
            {children}
        </section>
    );
}
