"use client";
import { Camera, FileText, Phone, MapPin, BadgeCheck, Check, Sparkles, ChevronRight } from 'lucide-react';
import { cn } from '../../../components/ui/cn';
import type { UserProfile } from '../../../types';

interface Props {
    profile: UserProfile;
    onAddPhoto: () => void;
    onEditBio: () => void;
    onEditContact: () => void;
}

interface ChecklistItem {
    key: string;
    label: string;
    done: boolean;
    icon: React.ComponentType<{ className?: string }>;
    action?: () => void;
}

export function ProfileCompletion({ profile, onAddPhoto, onEditBio, onEditContact }: Props) {
    const items: ChecklistItem[] = [
        { key: 'photo', label: 'Add a profile photo', done: !!profile.profile_picture, icon: Camera, action: onAddPhoto },
        { key: 'bio', label: 'Write a short bio', done: !!(profile.bio && profile.bio.trim()), icon: FileText, action: onEditBio },
        { key: 'phone', label: 'Add a phone number', done: !!(profile.phone_number && profile.phone_number.trim()), icon: Phone, action: onEditContact },
        { key: 'location', label: 'Set your location', done: !!(profile.location && profile.location.trim()), icon: MapPin, action: onEditContact },
        { key: 'verify', label: 'Verify your email', done: !!(profile.is_verified || profile.is_contact_email_verified), icon: BadgeCheck },
    ];

    const doneCount = items.filter(i => i.done).length;
    const pct = Math.round((doneCount / items.length) * 100);
    const complete = pct === 100;
    const remaining = items.filter(i => !i.done);

    return (
        <div className={cn(
            'w-full rounded-2xl border p-4 mb-1',
            complete
                ? 'border-emerald-200/60 dark:border-emerald-500/25 bg-emerald-50/60 dark:bg-emerald-500/5'
                : 'border-indigo-200/60 dark:border-indigo-500/25 bg-gradient-to-br from-indigo-50/70 to-violet-50/40 dark:from-indigo-500/10 dark:to-violet-500/5',
        )}>
            <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5">
                    <span className={cn(
                        'inline-flex items-center justify-center w-5 h-5 rounded-md',
                        complete ? 'bg-emerald-500 text-white' : 'bg-indigo-600 text-white',
                    )}>
                        {complete ? <Check className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                    </span>
                    <span className="text-[11px] font-black uppercase tracking-widest text-gray-700 dark:text-slate-200">
                        Profile strength
                    </span>
                </div>
                <span className={cn(
                    'text-sm font-black tabular-nums',
                    complete ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-300',
                )}>
                    {pct}%
                </span>
            </div>

            {/* progress bar */}
            <div className="h-2 w-full rounded-full bg-gray-200/70 dark:bg-slate-800 overflow-hidden">
                <div
                    className={cn(
                        'h-full rounded-full transition-all duration-700 ease-out',
                        complete ? 'bg-emerald-500' : 'bg-gradient-to-r from-indigo-500 to-violet-500',
                    )}
                    style={{ width: `${pct}%` }}
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Profile completion"
                />
            </div>

            {complete ? (
                <p className="mt-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    All set — your profile looks great and builds trust with the community.
                </p>
            ) : (
                <ul className="mt-3 space-y-1">
                    {remaining.map((item) => {
                        const Icon = item.icon;
                        const Tag = item.action ? 'button' : 'div';
                        return (
                            <li key={item.key}>
                                <Tag
                                    {...(item.action ? { type: 'button' as const, onClick: item.action } : {})}
                                    className={cn(
                                        'w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors',
                                        item.action
                                            ? 'hover:bg-white/70 dark:hover:bg-slate-800/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500'
                                            : 'cursor-default',
                                    )}
                                >
                                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-md border border-gray-300 dark:border-slate-600 text-gray-400 dark:text-slate-500 shrink-0">
                                        <Icon className="w-3 h-3" />
                                    </span>
                                    <span className="text-xs font-bold text-gray-700 dark:text-slate-300 flex-1 min-w-0 truncate">
                                        {item.label}
                                    </span>
                                    {item.action && (
                                        <ChevronRight className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500 shrink-0" />
                                    )}
                                </Tag>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
