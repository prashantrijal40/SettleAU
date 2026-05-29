"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutGrid, Layers, Inbox, SendHorizonal, MessageSquare, Bookmark, AlertTriangle,
    PlusCircle, Settings, Shield, BadgeCheck, UserCircle, type LucideIcon,
} from 'lucide-react';
import { cn } from '../../../components/ui/cn';
import { useProfile } from '../../../hooks/useProfile';
import { useDashboardCounts } from './DashboardCountsContext';

interface NavItem {
    href: string;
    label: string;
    icon: LucideIcon;
    badge?: number;
    badgeTone?: 'indigo' | 'amber';
    staffOnly?: boolean;
}

export function DashboardSidebar() {
    const pathname = usePathname();
    const { profile } = useProfile();
    const { summary } = useDashboardCounts();

    const items: NavItem[] = [
        { href: '/dashboard', label: 'Overview', icon: LayoutGrid },
        { href: '/dashboard/listings', label: 'My Listings', icon: Layers, badge: summary?.listings.total },
        { href: '/dashboard/applicants', label: 'Applicants', icon: Inbox, badge: summary?.applicants.pending, badgeTone: 'amber' },
        { href: '/dashboard/applications', label: 'Applications', icon: SendHorizonal, badge: summary?.applications.total },
        { href: '/dashboard/inquiries', label: 'Inquiries', icon: MessageSquare, badge: summary?.inquiries.unread, badgeTone: 'amber' },
        { href: '/dashboard/saved', label: 'Saved', icon: Bookmark, badge: summary?.saved.total },
        { href: '/dashboard/reports', label: 'Reports', icon: AlertTriangle, badge: summary?.reports?.total, staffOnly: true },
    ];

    const visible = items.filter(i => !i.staffOnly || profile?.is_staff);

    const isActive = (href: string) =>
        href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href);

    return (
        <>
            {/* Desktop: vertical rail */}
            <aside className="hidden lg:flex lg:flex-col gap-4 lg:sticky lg:top-6 self-start">
                <IdentityChip profile={profile} />
                <nav className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-2 shadow-sm flex flex-col gap-0.5">
                    {visible.map((item) => (
                        <NavLink key={item.href} item={item} active={isActive(item.href)} />
                    ))}
                </nav>
                <Link
                    href="/post"
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 active:scale-95 transition-all shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                    <PlusCircle className="w-4 h-4" /> Post a listing
                </Link>
                <div className="flex items-center gap-2 px-1">
                    <Link href="/settings" className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-gray-100 dark:bg-slate-800/60 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-800 transition-colors">
                        <Settings className="w-3.5 h-3.5" /> Settings
                    </Link>
                    {profile?.is_staff && (
                        <a
                            href={`${process.env.NEXT_PUBLIC_API_URL}/admin/`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 transition-colors"
                            title="Admin console"
                            aria-label="Admin console"
                        >
                            <Shield className="w-4 h-4" />
                        </a>
                    )}
                </div>
            </aside>

            {/* Mobile: horizontal scroll nav with right-edge fade */}
            <div className="lg:hidden relative -mx-4 px-4 sm:mx-0 sm:px-0">
                <nav className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {visible.map((item) => {
                        const active = isActive(item.href);
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap border',
                                    active
                                        ? 'bg-indigo-600 text-white border-transparent shadow-sm'
                                        : 'bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-gray-100 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/60',
                                )}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                {item.label}
                                <CountBadge value={item.badge} tone={item.badgeTone} active={active} />
                            </Link>
                        );
                    })}
                </nav>
                <div aria-hidden className="pointer-events-none absolute top-0 right-0 bottom-1 w-8 bg-gradient-to-l from-gray-50 dark:from-slate-950 to-transparent sm:hidden" />
            </div>
        </>
    );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
    const Icon = item.icon;
    return (
        <Link
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                active
                    ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                    : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800/50 hover:text-gray-900 dark:hover:text-slate-100',
            )}
        >
            <Icon className={cn('w-[18px] h-[18px] shrink-0', active ? 'text-indigo-600 dark:text-indigo-300' : 'text-gray-400 dark:text-slate-500 group-hover:text-gray-600 dark:group-hover:text-slate-300')} />
            <span className="flex-1 truncate">{item.label}</span>
            <CountBadge value={item.badge} tone={item.badgeTone} active={active} />
        </Link>
    );
}

function CountBadge({ value, tone = 'indigo', active }: { value?: number; tone?: 'indigo' | 'amber'; active: boolean }) {
    if (typeof value !== 'number' || value <= 0) return null;
    return (
        <span className={cn(
            'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0',
            tone === 'amber'
                ? 'bg-amber-500 text-white'
                : active
                    ? 'bg-indigo-600 text-white dark:bg-indigo-400/90 dark:text-slate-900'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300',
        )}>
            {value > 99 ? '99+' : value}
        </span>
    );
}

function IdentityChip({ profile }: { profile: ReturnType<typeof useProfile>['profile'] }) {
    return (
        <Link
            href="/dashboard"
            className="flex items-center gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-3 shadow-sm hover:border-indigo-300/60 dark:hover:border-indigo-500/30 transition-colors"
        >
            <span className="shrink-0 w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 p-0.5">
                <span className="w-full h-full rounded-[10px] bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                    {profile?.profile_picture ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={profile.profile_picture} alt="" className="w-full h-full object-cover rounded-[8px]" />
                    ) : (
                        <UserCircle className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
                    )}
                </span>
            </span>
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-sm font-black text-gray-900 dark:text-slate-100 truncate">
                    {profile?.display_name || `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || 'Your account'}
                    {profile?.is_verified && <BadgeCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
                </span>
                <span className="block text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500">
                    {profile?.is_staff ? 'Administrator' : 'Community member'}
                </span>
            </span>
        </Link>
    );
}
