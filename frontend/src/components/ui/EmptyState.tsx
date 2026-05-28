"use client";
import { cn } from './cn';

interface EmptyStateProps {
    icon?: React.ReactNode;
    title: string;
    description?: string;
    action?: React.ReactNode;
    className?: string;
    tone?: 'default' | 'subtle';
}

export function EmptyState({ icon, title, description, action, className, tone = 'default' }: EmptyStateProps) {
    return (
        <div
            role="status"
            className={cn(
                'rounded-2xl md:rounded-3xl text-center p-8 md:p-12',
                tone === 'subtle'
                    ? 'bg-transparent'
                    : 'bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border border-white/40 dark:border-white/5 shadow-[0_8px_30px_rgb(0,0,0,0.03)]',
                className,
            )}
        >
            {icon && (
                <div className="mx-auto mb-3 w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-violet-500/10 text-indigo-500 dark:text-indigo-300 flex items-center justify-center">
                    {icon}
                </div>
            )}
            <h3 className="text-base md:text-lg font-black text-gray-900 dark:text-slate-100 mb-1">{title}</h3>
            {description && (
                <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400 font-medium max-w-md mx-auto">{description}</p>
            )}
            {action && <div className="mt-5 flex justify-center">{action}</div>}
        </div>
    );
}
