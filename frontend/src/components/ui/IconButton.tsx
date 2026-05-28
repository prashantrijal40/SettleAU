"use client";
import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from './cn';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    label: string;
    active?: boolean;
    tone?: 'neutral' | 'danger' | 'primary';
    size?: 'sm' | 'md';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
    { label, active, tone = 'neutral', size = 'md', className, children, ...rest },
    ref,
) {
    const toneClass =
        tone === 'danger'
            ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10'
            : tone === 'primary'
            ? 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10'
            : 'text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800/60 hover:text-gray-700 dark:hover:text-slate-200';
    const sizeClass = size === 'sm' ? 'p-1.5' : 'p-2';
    return (
        <button
            ref={ref}
            type="button"
            aria-label={label}
            title={label}
            className={cn(
                'inline-flex items-center justify-center rounded-lg transition-all duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                'active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed',
                toneClass,
                sizeClass,
                active && 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
                className,
            )}
            {...rest}
        >
            {children}
        </button>
    );
});
