"use client";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { MapPin, X, LocateFixed, Loader2, Clock, CornerDownLeft } from 'lucide-react';
import { cn } from '../../../components/ui/cn';
import { useToast } from '../../../context/ToastContext';
import { detectCurrentLocation, getCachedLocation } from '../../../lib/geolocate';

const RECENT_KEY = 'settleau:marketplace:recent-locations:v1';
const RECENT_EVENT = 'settleau:recent-locations:changed';
const MAX_RECENT = 5;

// When the user explicitly removes the location filter we remember that choice so a
// page reload doesn't silently re-apply the cached geolocation. Setting a location
// again (typing, picking a recent, or "use my current location") clears the opt-out.
const LOCATION_OPTOUT_KEY = 'settleau:marketplace:location-optout:v1';

export function isLocationAutoApplyOptedOut(): boolean {
    if (typeof window === 'undefined') return false;
    try { return window.localStorage.getItem(LOCATION_OPTOUT_KEY) === '1'; } catch { return false; }
}

export function setLocationAutoApplyOptOut(optedOut: boolean) {
    if (typeof window === 'undefined') return;
    try {
        if (optedOut) window.localStorage.setItem(LOCATION_OPTOUT_KEY, '1');
        else window.localStorage.removeItem(LOCATION_OPTOUT_KEY);
    } catch { /* ignore */ }
}

function readRecent(): string[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.localStorage.getItem(RECENT_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
    } catch { return []; }
}
function writeRecent(items: string[]) {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(items.slice(0, MAX_RECENT)));
        window.dispatchEvent(new CustomEvent(RECENT_EVENT));
    } catch { /* ignore */ }
}

interface Props {
    value: string;
    onChange: (location: string) => void;
}

type Row = { kind: 'apply'; term: string } | { kind: 'detect' } | { kind: 'recent'; term: string };

export function MarketplaceLocation({ value, onChange }: Props) {
    const { showToast } = useToast();
    const [draft, setDraft] = useState(value);
    const [open, setOpen] = useState(false);
    const [locating, setLocating] = useState(false);
    const [active, setActive] = useState(-1);
    const [recent, setRecent] = useState<string[]>([]);

    const rootRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const listboxId = useId();

    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { setDraft(value); }, [value]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setRecent(readRecent());
        const refresh = () => setRecent(readRecent());
        window.addEventListener(RECENT_EVENT, refresh);
        window.addEventListener('storage', refresh);
        return () => { window.removeEventListener(RECENT_EVENT, refresh); window.removeEventListener('storage', refresh); };
    }, []);

    // Auto-fill from a previously-detected location when nothing is set yet — unless
    // the user has explicitly removed the location filter before (opted out).
    const autoFilledRef = useRef(false);
    useEffect(() => {
        if (autoFilledRef.current || value) return;
        autoFilledRef.current = true;
        if (isLocationAutoApplyOptedOut()) return;
        const cached = getCachedLocation();
        if (cached?.name) onChange(cached.name);
    }, [value, onChange]);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => { if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false); };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, [open]);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { setActive(-1); }, [draft, open]);

    const recordRecent = useCallback((term: string) => {
        const t = term.trim();
        if (!t) return;
        const next = [t, ...readRecent().filter(s => s.toLowerCase() !== t.toLowerCase())].slice(0, MAX_RECENT);
        setRecent(next);
        writeRecent(next);
    }, []);

    const removeRecent = useCallback((term: string) => {
        const next = readRecent().filter(s => s.toLowerCase() !== term.toLowerCase());
        setRecent(next);
        writeRecent(next);
    }, []);

    const commit = useCallback((loc: string) => {
        const t = loc.trim();
        setDraft(t);
        onChange(t);
        if (t) { recordRecent(t); setLocationAutoApplyOptOut(false); }
        setOpen(false);
        inputRef.current?.blur();
    }, [onChange, recordRecent]);

    const handleDetect = useCallback(async () => {
        setLocating(true);

        // Safety timeout — ensures the spinner never hangs forever even if
        // a browser extension breaks the geolocation API silently.
        const safetyTimer = setTimeout(() => {
            setLocating(false);
            showToast('Location request timed out. You can type a location instead.', 'warning');
        }, 15000);

        try {
            // Try cached location first (set by homepage LocationBanner or a
            // previous detect). This avoids hitting the geolocation API entirely
            // when a location has already been detected in this session.
            const cached = getCachedLocation();
            if (cached?.name) {
                clearTimeout(safetyTimer);
                commit(cached.name);
                showToast(`Location set: ${cached.name}`, 'success');
                setLocating(false);
                return;
            }

            // No cache — request fresh geolocation.
            const { name } = await detectCurrentLocation();
            clearTimeout(safetyTimer);
            commit(name);
            showToast(`Location set: ${name}`, 'success');
        } catch (err: unknown) {
            clearTimeout(safetyTimer);
            const denied = typeof err === 'object' && err !== null && 'code' in err && (err as GeolocationPositionError).code === 1;
            showToast(denied ? 'Location permission denied. You can type a location instead.' : 'Couldn’t detect your location.', denied ? 'warning' : 'error');
        } finally {
            setLocating(false);
        }
    }, [commit, showToast]);

    const trimmed = draft.trim();
    const rows: Row[] = useMemo(() => {
        const out: Row[] = [];
        if (trimmed && trimmed.toLowerCase() !== value.trim().toLowerCase()) out.push({ kind: 'apply', term: trimmed });
        out.push({ kind: 'detect' });
        recent.filter(r => r.toLowerCase() !== trimmed.toLowerCase()).forEach(term => out.push({ kind: 'recent', term }));
        return out;
    }, [trimmed, value, recent]);

    const selectRow = useCallback((row: Row) => {
        if (row.kind === 'detect') handleDetect();
        else commit(row.term);
    }, [handleDetect, commit]);

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(i => Math.min(rows.length - 1, i + 1)); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(-1, i - 1)); return; }
        if (e.key === 'Enter') {
            e.preventDefault();
            if (active >= 0 && rows[active]) selectRow(rows[active]);
            else if (trimmed) commit(trimmed);
            return;
        }
    };

    return (
        <div ref={rootRef} className="relative sm:w-56 shrink-0">
            <div className={cn(
                'inline-flex w-full items-center gap-2 px-3.5 py-3 rounded-xl transition-all shadow-sm',
                'bg-white dark:bg-slate-950/70 border-2',
                open ? 'border-indigo-500 ring-4 ring-indigo-500/15' : 'border-gray-200 dark:border-slate-700/80 hover:border-gray-300 dark:hover:border-slate-600',
            )}>
                <MapPin className={cn('w-[18px] h-[18px] shrink-0', open ? 'text-indigo-500' : 'text-gray-400 dark:text-slate-500')} />
                <input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    name="marketplace-location"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    data-1p-ignore
                    data-lpignore="true"
                    aria-expanded={open && rows.length > 0}
                    aria-controls={listboxId}
                    aria-autocomplete="list"
                    value={draft}
                    onChange={(e) => { setDraft(e.target.value); setOpen(true); }}
                    onFocus={() => setOpen(true)}
                    onKeyDown={onKeyDown}
                    placeholder="Location"
                    aria-label="Filter by location"
                    className="w-full min-w-0 bg-transparent text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none"
                />
                {draft && (
                    <button
                        type="button"
                        onClick={() => { setDraft(''); onChange(''); setLocationAutoApplyOptOut(true); inputRef.current?.focus(); setOpen(true); }}
                        aria-label="Clear location"
                        className="p-0.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 shrink-0"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
                <button
                    type="button"
                    onClick={handleDetect}
                    disabled={locating}
                    aria-label="Use my current location"
                    title="Use my current location"
                    className="shrink-0 p-1 rounded-md text-indigo-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                >
                    {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
                </button>
            </div>

            {open && rows.length > 0 && (
                <div
                    id={listboxId}
                    role="listbox"
                    className="absolute z-50 mt-2 w-full min-w-[260px] right-0 overflow-hidden rounded-2xl border border-gray-200/70 dark:border-slate-700/70 bg-white dark:bg-slate-900 shadow-[0_16px_48px_rgb(0,0,0,0.12)] dark:shadow-[0_16px_48px_rgb(0,0,0,0.5)] animate-in fade-in slide-in-from-top-1 duration-150"
                >
                    {rows.map((row, idx) => {
                        const id = `${listboxId}-opt-${idx}`;
                        const isActive = active === idx;
                        const common = cn('flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors', isActive ? 'bg-indigo-50 dark:bg-indigo-500/10' : 'hover:bg-gray-50 dark:hover:bg-slate-800/50');
                        if (row.kind === 'apply') {
                            return (
                                <div key={id} id={id} role="option" aria-selected={isActive} onMouseEnter={() => setActive(idx)} onMouseDown={(e) => { e.preventDefault(); commit(row.term); }} className={common}>
                                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 shrink-0"><MapPin className="w-4 h-4" /></span>
                                    <span className="flex-1 min-w-0 text-sm font-bold text-gray-900 dark:text-slate-100 truncate">Use “{row.term}”</span>
                                    <CornerDownLeft className="w-3.5 h-3.5 text-gray-300 dark:text-slate-600 shrink-0" />
                                </div>
                            );
                        }
                        if (row.kind === 'detect') {
                            return (
                                <div key={id} id={id} role="option" aria-selected={isActive} onMouseEnter={() => setActive(idx)} onMouseDown={(e) => { e.preventDefault(); handleDetect(); }} className={common}>
                                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 shrink-0">
                                        {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
                                    </span>
                                    <span className="flex-1 min-w-0 text-sm font-bold text-gray-900 dark:text-slate-100 truncate">Use my current location</span>
                                </div>
                            );
                        }
                        return (
                            <div key={id} id={id} role="option" aria-selected={isActive} onMouseEnter={() => setActive(idx)} onMouseDown={(e) => { e.preventDefault(); commit(row.term); }} className={common}>
                                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 shrink-0"><Clock className="w-4 h-4" /></span>
                                <span className="flex-1 min-w-0 text-sm font-medium text-gray-700 dark:text-slate-200 truncate">{row.term}</span>
                                <button type="button" onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); removeRecent(row.term); }} aria-label={`Remove ${row.term}`} className="p-1 rounded-md text-gray-300 hover:text-rose-500 dark:text-slate-600 dark:hover:text-rose-400 shrink-0"><X className="w-3.5 h-3.5" /></button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
