"use client";
import { SlidersHorizontal } from 'lucide-react';
import {
    MARKETPLACE_REGISTRY,
} from './marketplace-registry';
import { cn } from '../../../components/ui/cn';
import type { MarketplaceCategory } from '../../../types';

interface Props {
    category: MarketplaceCategory | null;
    subcategory: string;
    priceMin: string;
    priceMax: string;
    onSubcategoryChange: (v: string) => void;
    onPriceMinChange: (v: string) => void;
    onPriceMaxChange: (v: string) => void;
    onResetAll: () => void;
    extraActiveCount?: number;
}

/**
 * Type chips (subcategory) + price range. Search/location moved to the
 * compact header; sort moved to SortTabs; quick filters live in QuickFilters.
 */
export function MarketplaceFilters(props: Props) {
    const {
        category, subcategory, priceMin, priceMax,
        onSubcategoryChange, onPriceMinChange, onPriceMaxChange, onResetAll,
        extraActiveCount = 0,
    } = props;

    const subcategoryOptions = category ? MARKETPLACE_REGISTRY[category]?.subcategories : null;
    const hasPriceFilter = category !== 'jobs';

    const localActive = [subcategory, priceMin, priceMax].filter(Boolean).length;
    const activeCount = localActive + extraActiveCount;

    // Nothing to render at all? (No subcategory list and no price filter — e.g. cross-category view.)
    if (!subcategoryOptions && !hasPriceFilter && activeCount === 0) {
        return null;
    }

    return (
        <section
            aria-label="Filters"
            className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-gray-200/60 dark:border-slate-800/60 rounded-2xl p-3 md:p-4"
        >
            <div className="flex flex-wrap items-center gap-2 md:gap-3">
                {subcategoryOptions && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 mr-1">
                            Type
                        </span>
                        <Chip
                            active={!subcategory}
                            onClick={() => onSubcategoryChange('')}
                            label="All"
                        />
                        {Object.entries(subcategoryOptions).map(([value, label]) => (
                            <Chip
                                key={value}
                                active={subcategory === value}
                                onClick={() => onSubcategoryChange(value)}
                                label={label}
                            />
                        ))}
                    </div>
                )}

                {hasPriceFilter && (
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                            Price
                        </span>
                        <NumberInput
                            value={priceMin}
                            onChange={onPriceMinChange}
                            placeholder="Min"
                            ariaLabel="Minimum price"
                        />
                        <span className="text-xs text-gray-400 dark:text-slate-500">—</span>
                        <NumberInput
                            value={priceMax}
                            onChange={onPriceMaxChange}
                            placeholder="Max"
                            ariaLabel="Maximum price"
                        />
                    </div>
                )}

                {activeCount > 0 && (
                    <button
                        type="button"
                        onClick={onResetAll}
                        className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Reset all ({activeCount})
                    </button>
                )}
            </div>
        </section>
    );
}

function NumberInput({ value, onChange, placeholder, ariaLabel }: {
    value: string; onChange: (v: string) => void; placeholder: string; ariaLabel: string;
}) {
    return (
        <input
            type="number"
            min="0"
            inputMode="numeric"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={ariaLabel}
            placeholder={placeholder}
            className="w-20 px-2 py-1 rounded-lg text-xs font-medium tabular-nums bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
        />
    );
}

function Chip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-bold transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-slate-800/60 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-800',
            )}
        >
            {label}
        </button>
    );
}
