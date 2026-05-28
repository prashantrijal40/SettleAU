"use client";
import { cn } from './cn';

interface SkeletonProps {
    className?: string;
    rounded?: 'sm' | 'md' | 'lg' | 'full';
}

const ROUND: Record<NonNullable<SkeletonProps['rounded']>, string> = {
    sm: 'rounded-md',
    md: 'rounded-xl',
    lg: 'rounded-2xl',
    full: 'rounded-full',
};

export function Skeleton({ className, rounded = 'md' }: SkeletonProps) {
    return (
        <div
            aria-hidden
            className={cn(
                'animate-pulse bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-slate-800 dark:via-slate-800/60 dark:to-slate-800',
                ROUND[rounded],
                className,
            )}
        />
    );
}
