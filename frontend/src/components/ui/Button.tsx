"use client";
import { ButtonHTMLAttributes, forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    fullWidth?: boolean;
}

const VARIANT: Record<Variant, string> = {
    primary:
        'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-md shadow-indigo-500/10 hover:shadow-lg hover:shadow-indigo-500/20',
    secondary:
        'bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 border border-gray-200 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/70',
    ghost:
        'bg-transparent text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800/60',
    danger:
        'bg-rose-600 hover:bg-rose-700 text-white shadow-sm',
    outline:
        'bg-transparent text-indigo-600 dark:text-indigo-400 border border-indigo-300/60 dark:border-indigo-500/40 hover:bg-indigo-50 dark:hover:bg-indigo-500/10',
};

const SIZE: Record<Size, string> = {
    sm: 'px-3 py-1.5 text-xs gap-1.5 rounded-full',
    md: 'px-4 py-2 text-sm gap-2 rounded-full',
    lg: 'px-5 py-2.5 text-sm md:text-base gap-2 rounded-full',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { variant = 'primary', size = 'md', loading, leftIcon, rightIcon, fullWidth, className, disabled, children, ...rest },
    ref,
) {
    return (
        <button
            ref={ref}
            disabled={disabled || loading}
            className={cn(
                'inline-flex items-center justify-center font-bold transition-all duration-200 active:scale-[0.97]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950',
                'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
                VARIANT[variant],
                SIZE[size],
                fullWidth && 'w-full',
                className,
            )}
            {...rest}
        >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : leftIcon}
            {children}
            {!loading && rightIcon}
        </button>
    );
});
