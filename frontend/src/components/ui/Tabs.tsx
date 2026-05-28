"use client";
import { cn } from './cn';

interface Tab<T extends string> {
    value: T;
    label: string;
    icon?: React.ReactNode;
    count?: number;
}

interface TabsProps<T extends string> {
    value: T;
    tabs: Tab<T>[];
    onChange: (next: T) => void;
    className?: string;
    size?: 'sm' | 'md';
    fullWidth?: boolean;
}

export function Tabs<T extends string>({ value, tabs, onChange, className, size = 'md', fullWidth }: TabsProps<T>) {
    const padding = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';
    return (
        <div
            role="tablist"
            className={cn(
                'inline-flex items-center gap-1 rounded-full bg-gray-100/80 dark:bg-slate-900/60 border border-gray-100 dark:border-slate-800/80 p-1',
                fullWidth && 'w-full',
                className,
            )}
        >
            {tabs.map((tab) => {
                const active = value === tab.value;
                return (
                    <button
                        key={tab.value}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        onClick={() => onChange(tab.value)}
                        className={cn(
                            'inline-flex items-center justify-center gap-1.5 rounded-full font-bold whitespace-nowrap',
                            'transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                            padding,
                            fullWidth && 'flex-1',
                            active
                                ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 shadow-sm'
                                : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200',
                        )}
                    >
                        {tab.icon}
                        <span>{tab.label}</span>
                        {typeof tab.count === 'number' && tab.count > 0 && (
                            <span
                                className={cn(
                                    'ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold tabular-nums',
                                    active
                                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                                        : 'bg-gray-200/70 text-gray-600 dark:bg-slate-800 dark:text-slate-400',
                                )}
                            >
                                {tab.count > 999 ? '999+' : tab.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
