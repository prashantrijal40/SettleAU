"use client";
import { Tag, BadgeCheck, ImageIcon, Sparkles, CalendarDays } from 'lucide-react';
import { cn } from '../../../components/ui/cn';

export type QuickFilterKey = 'free' | 'verified' | 'has_photo' | 'today' | 'this_week';

export const QUICK_FILTERS: { key: QuickFilterKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'free', label: 'Free', icon: Tag },
    { key: 'verified', label: 'Verified seller', icon: BadgeCheck },
    { key: 'has_photo', label: 'Has photo', icon: ImageIcon },
    { key: 'today', label: 'Today', icon: Sparkles },
    { key: 'this_week', label: 'This week', icon: CalendarDays },
];

interface Props {
    active: QuickFilterKey[];
    onToggle: (key: QuickFilterKey) => void;
    onClear: () => void;
}

export function QuickFilters({ active, onToggle, onClear }: Props) {
    return (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400 shrink-0 mr-1">
                Quick
            </span>
            {QUICK_FILTERS.map(({ key, label, icon: Icon }) => {
                const isActive = active.includes(key);
                return (
                    <button
                        key={key}
                        type="button"
                        onClick={() => onToggle(key)}
                        aria-pressed={isActive}
                        className={cn(
                            'shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all border',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 active:scale-95',
                            isActive
                                ? 'bg-indigo-600 text-white border-transparent shadow-sm'
                                : 'bg-white/70 dark:bg-slate-900/60 text-gray-700 dark:text-slate-300 border-gray-200/60 dark:border-slate-800/60 hover:bg-white dark:hover:bg-slate-800/80 backdrop-blur-md',
                        )}
                    >
                        <Icon className="w-3 h-3" />
                        {label}
                    </button>
                );
            })}
            {active.length > 0 && (
                <button
                    type="button"
                    onClick={onClear}
                    className="shrink-0 ml-1 px-2 py-1 rounded-full text-[11px] font-bold text-gray-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                    Clear
                </button>
            )}
        </div>
    );
}
