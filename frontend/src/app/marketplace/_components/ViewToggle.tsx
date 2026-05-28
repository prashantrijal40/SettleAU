"use client";
import { LayoutGrid, List } from 'lucide-react';
import { cn } from '../../../components/ui/cn';

export type ViewMode = 'grid' | 'list';

interface Props {
    value: ViewMode;
    onChange: (v: ViewMode) => void;
}

export function ViewToggle({ value, onChange }: Props) {
    return (
        <div
            role="group"
            aria-label="View mode"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-gray-100 dark:bg-slate-800/60 border border-gray-200/60 dark:border-slate-800/60"
        >
            <Tab active={value === 'grid'} onClick={() => onChange('grid')} label="Grid view" icon={LayoutGrid} />
            <Tab active={value === 'list'} onClick={() => onChange('list')} label="List view" icon={List} />
        </div>
    );
}

function Tab({ active, onClick, label, icon: Icon }: {
    active: boolean;
    onClick: () => void;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            aria-label={label}
            title={label}
            className={cn(
                'inline-flex items-center justify-center w-7 h-7 rounded-md transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                active
                    ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-sm'
                    : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100',
            )}
        >
            <Icon className="w-3.5 h-3.5" />
        </button>
    );
}
