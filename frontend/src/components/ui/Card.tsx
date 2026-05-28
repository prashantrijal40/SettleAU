"use client";
import { HTMLAttributes, forwardRef } from 'react';
import { cn } from './cn';

type Tone = 'glass' | 'solid' | 'soft';
type Padding = 'none' | 'sm' | 'md' | 'lg';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    tone?: Tone;
    padding?: Padding;
    interactive?: boolean;
}

const TONE: Record<Tone, string> = {
    glass:
        'bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-white/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.35)]',
    solid:
        'bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800',
    soft:
        'bg-gray-50 dark:bg-slate-900/50 border border-gray-100/50 dark:border-slate-800/60',
};

const PADDING: Record<Padding, string> = {
    none: '',
    sm: 'p-3 md:p-4',
    md: 'p-4 md:p-5',
    lg: 'p-5 md:p-6',
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
    { tone = 'glass', padding = 'md', interactive, className, children, ...rest },
    ref,
) {
    return (
        <div
            ref={ref}
            className={cn(
                'rounded-2xl md:rounded-3xl',
                TONE[tone],
                PADDING[padding],
                interactive && 'transition-shadow duration-300 hover:shadow-[0_12px_40px_rgb(0,0,0,0.06)] dark:hover:shadow-[0_12px_40px_rgb(0,0,0,0.45)]',
                className,
            )}
            {...rest}
        >
            {children}
        </div>
    );
});
