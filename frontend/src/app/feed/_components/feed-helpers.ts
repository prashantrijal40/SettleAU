import {
    HelpCircle, Lightbulb, Search, Star, Megaphone, MessageSquare,
} from 'lucide-react';
import type { FeedCategory } from '../../../types';

export const CATEGORY_META: Record<FeedCategory, { label: string; icon: typeof HelpCircle; tone: string; tint: string; }> = {
    question: {
        label: 'Question',
        icon: HelpCircle,
        tone: 'text-sky-700 dark:text-sky-300',
        tint: 'bg-sky-100 dark:bg-sky-500/15 ring-1 ring-sky-500/20',
    },
    tip: {
        label: 'Tip',
        icon: Lightbulb,
        tone: 'text-amber-700 dark:text-amber-300',
        tint: 'bg-amber-100 dark:bg-amber-500/15 ring-1 ring-amber-500/20',
    },
    looking_for: {
        label: 'Looking for',
        icon: Search,
        tone: 'text-violet-700 dark:text-violet-300',
        tint: 'bg-violet-100 dark:bg-violet-500/15 ring-1 ring-violet-500/20',
    },
    recommendation: {
        label: 'Recommendation',
        icon: Star,
        tone: 'text-emerald-700 dark:text-emerald-300',
        tint: 'bg-emerald-100 dark:bg-emerald-500/15 ring-1 ring-emerald-500/20',
    },
    announcement: {
        label: 'Announcement',
        icon: Megaphone,
        tone: 'text-rose-700 dark:text-rose-300',
        tint: 'bg-rose-100 dark:bg-rose-500/15 ring-1 ring-rose-500/20',
    },
    discussion: {
        label: 'Discussion',
        icon: MessageSquare,
        tone: 'text-slate-700 dark:text-slate-300',
        tint: 'bg-slate-100 dark:bg-slate-800 ring-1 ring-slate-200/60 dark:ring-slate-700/60',
    },
};

export const CATEGORY_ORDER: FeedCategory[] = [
    'question', 'tip', 'looking_for', 'recommendation', 'announcement', 'discussion',
];

export const timeAgo = (iso?: string | null): string => {
    if (!iso) return '';
    const t = new Date(iso).getTime();
    if (isNaN(t)) return '';
    const diff = Math.max(0, Date.now() - t);
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'now';
    if (min < 60) return `${min}m`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day}d`;
    return new Date(iso).toLocaleDateString();
};

export const REACTION_TYPES = [
    { type: 'like', emoji: '👍', label: 'Like' },
    { type: 'love', emoji: '❤️', label: 'Love' },
    { type: 'insightful', emoji: '💡', label: 'Insightful' },
    { type: 'celebrate', emoji: '👏', label: 'Celebrate' },
    { type: 'support', emoji: '🤝', label: 'Support' },
] as const;

export const REACTION_EMOJI: Record<string, string> = {
    like: '👍', love: '❤️', insightful: '💡', celebrate: '👏', support: '🤝',
};

export function authHeaders(): Record<string, string> {
    if (typeof window === 'undefined') return {};
    const t = localStorage.getItem('access_token');
    return t ? { Authorization: `Bearer ${t}` } : {};
}
