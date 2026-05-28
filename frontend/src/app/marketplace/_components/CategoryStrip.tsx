"use client";
import { LayoutGrid } from 'lucide-react';
import {
    MARKETPLACE_REGISTRY, MARKETPLACE_CATEGORY_ORDER,
} from './marketplace-registry';
import { cn } from '../../../components/ui/cn';
import type { MarketplaceCategory, MarketplaceCategoryCounts } from '../../../types';

interface Props {
    selected: MarketplaceCategory | null;
    counts: MarketplaceCategoryCounts | null;
    onSelect: (cat: MarketplaceCategory | null) => void;
}

export function CategoryStrip({ selected, counts, onSelect }: Props) {
    return (
        <nav aria-label="Marketplace categories" className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <Tile
                active={selected === null}
                onClick={() => onSelect(null)}
                icon={<LayoutGrid className="w-4 h-4" />}
                gradient="from-indigo-500 to-violet-600"
                label="All"
                count={counts?._total}
                ringClass="ring-indigo-500/30"
            />
            {MARKETPLACE_CATEGORY_ORDER.map((slug) => {
                const reg = MARKETPLACE_REGISTRY[slug];
                const Icon = reg.icon;
                const active = selected === slug;
                const count = counts ? counts[slug] : undefined;
                return (
                    <Tile
                        key={slug}
                        active={active}
                        onClick={() => onSelect(slug)}
                        icon={<Icon className="w-4 h-4" />}
                        gradient={reg.accent.gradient}
                        label={reg.pluralLabel}
                        count={count}
                        ringClass={reg.accent.ring}
                    />
                );
            })}
        </nav>
    );
}

function Tile({
    active, onClick, icon, gradient, label, count, ringClass,
}: {
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
    gradient: string;
    label: string;
    count?: number;
    ringClass: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                'shrink-0 inline-flex items-center gap-2 pl-2.5 pr-3.5 py-2 rounded-full text-xs md:text-sm font-bold transition-all',
                'border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 active:scale-95',
                active
                    ? `bg-gradient-to-r ${gradient} text-white border-transparent shadow-md ring-2 ${ringClass}`
                    : 'bg-white/70 dark:bg-slate-900/60 text-gray-700 dark:text-slate-300 border-gray-200/60 dark:border-slate-800/60 hover:bg-white dark:hover:bg-slate-800/80 backdrop-blur-md',
            )}
        >
            <span className={cn(
                'inline-flex items-center justify-center w-6 h-6 rounded-full',
                active ? 'bg-white/20' : `bg-gradient-to-br ${gradient} text-white`,
            )}>
                {icon}
            </span>
            <span>{label}</span>
            {typeof count === 'number' && count > 0 && (
                <span className={cn(
                    'inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-extrabold tabular-nums',
                    active ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300',
                )}>
                    {count > 999 ? '999+' : count}
                </span>
            )}
        </button>
    );
}
