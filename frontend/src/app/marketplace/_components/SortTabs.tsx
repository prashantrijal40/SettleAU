"use client";
import { Clock, ArrowDown01, ArrowUp10 } from 'lucide-react';
import { cn } from '../../../components/ui/cn';
import type { MarketplaceSort } from '../../../types';

interface Props {
    value: MarketplaceSort;
    onChange: (v: MarketplaceSort) => void;
    disablePrice?: boolean;
}

const TABS: { value: MarketplaceSort; label: string; icon: React.ComponentType<{ className?: string }>; priceOnly?: boolean }[] = [
    { value: 'latest', label: 'Latest', icon: Clock },
    { value: 'price_asc', label: 'Price low → high', icon: ArrowDown01, priceOnly: true },
    { value: 'price_desc', label: 'Price high → low', icon: ArrowUp10, priceOnly: true },
];

export function SortTabs({ value, onChange, disablePrice }: Props) {
    return (
        <div
            role="tablist"
            aria-label="Sort listings"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border border-gray-200/60 dark:border-slate-800/60 self-start"
        >
            {TABS.map(({ value: v, label, icon: Icon, priceOnly }) => {
                const disabled = !!(priceOnly && disablePrice);
                const active = value === v;
                return (
                    <button
                        key={v}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        disabled={disabled}
                        onClick={() => onChange(v)}
                        title={disabled ? 'Sort by price is not available for this category' : label}
                        className={cn(
                            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs md:text-sm font-bold transition-all',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                            active
                                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                                : disabled
                                    ? 'text-gray-300 dark:text-slate-600 cursor-not-allowed'
                                    : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800/60',
                        )}
                    >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                    </button>
                );
            })}
        </div>
    );
}
