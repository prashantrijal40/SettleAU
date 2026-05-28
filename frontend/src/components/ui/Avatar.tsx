"use client";
import { cn } from './cn';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE: Record<AvatarSize, string> = {
    xs: 'w-7 h-7 text-[10px] rounded-lg',
    sm: 'w-8 h-8 text-[11px] rounded-lg',
    md: 'w-10 h-10 text-xs rounded-xl',
    lg: 'w-11 h-11 text-sm rounded-xl',
    xl: 'w-12 h-12 text-sm rounded-2xl',
};

const GRADIENTS = [
    'from-indigo-500 to-purple-600',
    'from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
    'from-sky-500 to-blue-600',
    'from-violet-500 to-fuchsia-600',
];

export function avatarGradientFor(name?: string): string {
    if (!name || name === 'Anonymous') return 'from-slate-400 to-slate-500';
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

export function initialsFor(name?: string): string {
    if (!name) return '?';
    return (name.match(/\b\w/g) || []).slice(0, 2).join('').toUpperCase() || '?';
}

interface AvatarProps {
    name?: string;
    src?: string | null;
    size?: AvatarSize;
    className?: string;
    title?: string;
}

export function Avatar({ name, src, size = 'md', className, title }: AvatarProps) {
    const gradient = avatarGradientFor(name);
    const initials = initialsFor(name);
    return (
        <div
            title={title || name}
            className={cn(
                'bg-gradient-to-br text-white font-black inline-flex items-center justify-center shadow-sm shrink-0 ring-1 ring-white/30 dark:ring-white/10 overflow-hidden',
                gradient,
                SIZE[size],
                className,
            )}
            aria-label={name ? `Avatar of ${name}` : 'Avatar'}
        >
            {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={name || ''} className="w-full h-full object-cover" />
            ) : (
                initials
            )}
        </div>
    );
}
