"use client";
/**
 * Field components shared across all post-form categories. Each component
 * receives a `value`, an `onChange` handler, and an `accent` colour palette
 * (so the form takes on the category's identity).
 */
import { useMemo, useState } from 'react';
import { Plus, X, Check } from 'lucide-react';
import { cn } from '../../../components/ui/cn';
import type { SelectOption } from './post-schema';

export interface AccentPalette {
    text: string;            // category text token, e.g. 'text-indigo-600 ...'
    ring: string;            // focus ring tailwind
    badge: string;           // chip background when selected
    badgeText: string;       // chip text when selected
}

// ── Base styling helpers ───────────────────────────────────────────

const baseInputClass =
    'w-full p-3.5 md:p-4 bg-gray-50/50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-700/80 rounded-xl ' +
    'focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all duration-300 font-medium text-sm md:text-base ' +
    'text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 shadow-sm focus:shadow-md';

const inputCx = (accent: AccentPalette, extra?: string) =>
    cn(baseInputClass, `focus:ring-4 focus:ring-current/15 focus:border-current`, accent.text, extra);

// ── Labelled field wrapper ─────────────────────────────────────────

export function Field({
    label, help, required, children,
}: { label: string; help?: string; required?: boolean; children: React.ReactNode }) {
    return (
        <div>
            <label className="block text-xs md:text-sm font-bold text-gray-700 dark:text-slate-300 mb-2">
                {label}
                {required && <span className="text-rose-500 ml-1" aria-hidden>*</span>}
            </label>
            {children}
            {help && (
                <p className="mt-1.5 text-[11px] text-gray-500 dark:text-slate-500 font-medium">{help}</p>
            )}
        </div>
    );
}

// ── Stub (rendered in place of a hidden field) ────────────────────

export function FieldStub({ label, value }: { label: string; value: string }) {
    return (
        <Field label={label}>
            <div className="px-3.5 py-3.5 rounded-xl border border-dashed border-gray-200 dark:border-slate-700/80 bg-gray-50/60 dark:bg-slate-950/40 text-sm font-bold text-gray-500 dark:text-slate-400">
                {value}
            </div>
        </Field>
    );
}

// ── Text / URL ─────────────────────────────────────────────────────

export function TextField({
    accent, value, onChange, placeholder, maxLength, type = 'text',
}: {
    accent: AccentPalette;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    maxLength?: number;
    type?: 'text' | 'url';
}) {
    return (
        <input
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            maxLength={maxLength}
            className={inputCx(accent)}
        />
    );
}

// ── Select ─────────────────────────────────────────────────────────

export function SelectField({
    accent, value, onChange, options,
}: {
    accent: AccentPalette;
    value: string;
    onChange: (v: string) => void;
    options: SelectOption[];
}) {
    return (
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={inputCx(accent, 'appearance-none cursor-pointer pr-10 bg-no-repeat bg-[length:18px_18px] bg-[right_14px_center]')}
            style={{
                backgroundImage:
                    "url(\"data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' fill='none' viewBox='0 0 24 24' stroke='currentColor' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E\")",
            }}
        >
            {options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
            ))}
        </select>
    );
}

// ── Currency (number with $ prefix) ────────────────────────────────

export function CurrencyField({
    accent, value, onChange, placeholder, min = 0,
}: {
    accent: AccentPalette;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    min?: number;
}) {
    return (
        <div className={cn(
            'relative flex items-center bg-gray-50/50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-700/80 rounded-xl shadow-sm transition-all duration-300',
            'focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-4 focus-within:ring-current/15 focus-within:border-current focus-within:shadow-md',
            accent.text,
        )}>
            <span className="pl-4 pr-1 font-black text-gray-400 dark:text-slate-500 select-none">$</span>
            <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min={min}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="flex-1 py-3.5 md:py-4 pr-4 bg-transparent border-0 focus:outline-none font-medium text-sm md:text-base text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 tabular-nums"
            />
        </div>
    );
}

// ── Number (plain integer) ─────────────────────────────────────────

export function NumberField({
    accent, value, onChange, placeholder, min, max,
}: {
    accent: AccentPalette;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    min?: number;
    max?: number;
}) {
    return (
        <input
            type="number"
            inputMode="numeric"
            value={value}
            min={min}
            max={max}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={inputCx(accent, 'tabular-nums')}
        />
    );
}

// ── Year dropdown ──────────────────────────────────────────────────

export function YearField({
    accent, value, onChange, min = 1980,
}: {
    accent: AccentPalette;
    value: string;
    onChange: (v: string) => void;
    min?: number;
}) {
    const years = useMemo(() => {
        const out: number[] = [];
        const cur = new Date().getFullYear() + 1;
        for (let y = cur; y >= min; y--) out.push(y);
        return out;
    }, [min]);
    return (
        <SelectField
            accent={accent}
            value={value}
            onChange={onChange}
            options={[{ value: '', label: 'Any / unsure' }, ...years.map(y => ({ value: String(y), label: String(y) }))]}
        />
    );
}

// ── Kms (number with thousands formatting) ─────────────────────────

export function KmsField({
    accent, value, onChange, placeholder,
}: {
    accent: AccentPalette;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
}) {
    const display = useMemo(() => {
        if (!value) return '';
        const n = parseInt(String(value).replace(/[^\d]/g, ''), 10);
        return isNaN(n) ? '' : n.toLocaleString();
    }, [value]);
    return (
        <input
            type="text"
            inputMode="numeric"
            value={display}
            onChange={(e) => {
                const digits = e.target.value.replace(/[^\d]/g, '');
                onChange(digits);
            }}
            placeholder={placeholder}
            className={inputCx(accent, 'tabular-nums')}
        />
    );
}

// ── Date ────────────────────────────────────────────────────────────

export function DateField({
    accent, value, onChange,
}: {
    accent: AccentPalette;
    value: string;
    onChange: (v: string) => void;
}) {
    return (
        <input
            type="date"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={inputCx(accent)}
        />
    );
}

// ── Datetime ────────────────────────────────────────────────────────

export function DateTimeField({
    accent, value, onChange, min,
}: {
    accent: AccentPalette;
    value: string;
    onChange: (v: string) => void;
    min?: string;
}) {
    return (
        <input
            type="datetime-local"
            value={value}
            min={min}
            onChange={(e) => onChange(e.target.value)}
            className={inputCx(accent)}
        />
    );
}

// ── Toggle ──────────────────────────────────────────────────────────

export function ToggleField({
    accent, value, onChange, label,
}: {
    accent: AccentPalette;
    value: boolean;
    onChange: (v: boolean) => void;
    label: string;
}) {
    return (
        <button
            type="button"
            onClick={() => onChange(!value)}
            role="switch"
            aria-checked={value}
            className="flex items-center gap-3 group select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:rounded-full px-1"
        >
            <span className={cn(
                'relative inline-flex w-11 h-6 rounded-full transition-all duration-300 shadow-inner shrink-0',
                value ? cn('bg-current', accent.text) : 'bg-slate-200 dark:bg-slate-800',
            )}>
                <span className={cn(
                    'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md flex items-center justify-center transition-all duration-300',
                    value ? 'translate-x-5' : 'translate-x-0',
                )}>
                    {value && <Check className="w-3 h-3 text-gray-600 stroke-[3]" />}
                </span>
            </span>
            <span className={cn(
                'text-sm font-bold transition-colors',
                value ? accent.text : 'text-slate-600 dark:text-slate-400',
            )}>
                {label}
            </span>
        </button>
    );
}

// ── Chips (add-and-press-enter list) ───────────────────────────────

export function ChipsField({
    accent, value, onChange, placeholder, help,
}: {
    accent: AccentPalette;
    value: string[];
    onChange: (v: string[]) => void;
    placeholder?: string;
    help?: string;
}) {
    const [input, setInput] = useState('');

    const add = (raw: string) => {
        const v = raw.trim();
        if (!v) return;
        if (value.includes(v)) { setInput(''); return; }
        onChange([...value, v]);
        setInput('');
    };

    const remove = (idx: number) => onChange(value.filter((_, i) => i !== idx));

    return (
        <div className="space-y-2">
            <div className="flex gap-2 items-center">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); add(input); }
                    }}
                    placeholder={placeholder || 'Type and press Enter…'}
                    className={inputCx(accent, 'flex-1')}
                />
                <button
                    type="button"
                    onClick={() => add(input)}
                    className={cn(
                        'inline-flex items-center justify-center w-11 h-11 rounded-xl shadow-sm transition-all active:scale-95 hover:opacity-90',
                        'bg-current',
                        accent.text,
                    )}
                    aria-label="Add"
                >
                    <Plus className="w-4 h-4 text-white dark:text-slate-900" />
                </button>
            </div>
            {help && (
                <p className="text-[11px] text-gray-500 dark:text-slate-500 font-medium">{help}</p>
            )}
            {value.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                    {value.map((v, i) => (
                        <li
                            key={`${v}-${i}`}
                            className={cn(
                                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold',
                                accent.badge, accent.badgeText,
                            )}
                        >
                            <span>{v}</span>
                            <button
                                type="button"
                                onClick={() => remove(i)}
                                aria-label={`Remove ${v}`}
                                className="text-current/70 hover:text-current rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

// ── Predefined chips (preset list + custom add) ───────────────────

export function PredefinedChipsField({
    accent, value, onChange, options, help,
}: {
    accent: AccentPalette;
    value: string[];
    onChange: (v: string[]) => void;
    options: SelectOption[];
    help?: string;
}) {
    const [custom, setCustom] = useState('');

    const toggle = (label: string) => {
        if (value.includes(label)) onChange(value.filter(v => v !== label));
        else onChange([...value, label]);
    };

    const addCustom = (raw: string) => {
        const v = raw.trim();
        if (!v) return;
        if (value.includes(v)) { setCustom(''); return; }
        onChange([...value, v]);
        setCustom('');
    };

    const presetSet = new Set(options.map(o => o.value));
    const customValues = value.filter(v => !presetSet.has(v));

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
                {options.map(o => {
                    const active = value.includes(o.value);
                    return (
                        <button
                            key={o.value}
                            type="button"
                            onClick={() => toggle(o.value)}
                            aria-pressed={active}
                            className={cn(
                                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all',
                                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                                active
                                    ? cn(accent.badge, accent.badgeText, 'ring-2 ring-current shadow-sm')
                                    : 'bg-gray-100 dark:bg-slate-800/60 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-800',
                            )}
                        >
                            {active && <Check className="w-3 h-3" />}
                            <span>{o.label}</span>
                        </button>
                    );
                })}
            </div>

            <div className="flex gap-2 items-center">
                <input
                    type="text"
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom(custom); } }}
                    placeholder="Or add your own…"
                    className={inputCx(accent, 'flex-1')}
                />
                <button
                    type="button"
                    onClick={() => addCustom(custom)}
                    className={cn(
                        'inline-flex items-center justify-center w-11 h-11 rounded-xl shadow-sm transition-all active:scale-95 hover:opacity-90',
                        'bg-current',
                        accent.text,
                    )}
                    aria-label="Add custom"
                >
                    <Plus className="w-4 h-4 text-white dark:text-slate-900" />
                </button>
            </div>

            {help && (
                <p className="text-[11px] text-gray-500 dark:text-slate-500 font-medium">{help}</p>
            )}

            {customValues.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                    {customValues.map((v, i) => (
                        <li
                            key={`${v}-${i}`}
                            className={cn(
                                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ring-1 ring-current',
                                accent.badge, accent.badgeText,
                            )}
                        >
                            <span>{v}</span>
                            <button
                                type="button"
                                onClick={() => onChange(value.filter(x => x !== v))}
                                aria-label={`Remove ${v}`}
                                className="text-current/70 hover:text-current rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

