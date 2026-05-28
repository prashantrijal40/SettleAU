"use client";
import { cn } from './cn';

export type BadgeTone =
    | 'admin'
    | 'verified'
    | 'location'
    | 'newcomer'
    | 'expert'
    | 'neutral'
    | 'primary'
    | 'success'
    | 'warning'
    | 'danger'
    | 'info';

const TONE: Record<BadgeTone, string> = {
    admin: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 ring-1 ring-rose-500/20',
    verified: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 ring-1 ring-blue-500/20',
    location: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 ring-1 ring-slate-200/60 dark:ring-slate-700/60',
    newcomer: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 ring-1 ring-emerald-500/20',
    expert: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300 ring-1 ring-violet-500/20',
    neutral: 'bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-slate-300 ring-1 ring-slate-200/60 dark:ring-slate-700/60',
    primary: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 ring-1 ring-indigo-500/20',
    success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 ring-1 ring-emerald-500/20',
    warning: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 ring-1 ring-amber-500/20',
    danger: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 ring-1 ring-rose-500/20',
    info: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300 ring-1 ring-sky-500/20',
};

interface BadgeProps {
    tone?: BadgeTone;
    icon?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}

export function Badge({ tone = 'neutral', icon, children, className }: BadgeProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider',
                TONE[tone],
                className,
            )}
        >
            {icon}
            {children}
        </span>
    );
}
