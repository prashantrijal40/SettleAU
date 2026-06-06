"use client";
import Link from 'next/link';
import { ChevronRight, Home as HomeIcon } from 'lucide-react';
import { parseLocation } from '../../../../../utils/parseLocation';

/* ──────────────────────────────────────────────────────────────────────
 * Category → breadcrumb config
 * ────────────────────────────────────────────────────────────────────── */

interface CrumbConfig {
    /** Human label shown in the breadcrumb, e.g. "Rent" */
    label: string;
    /** Base URL when clicking the category crumb */
    href: string;
    /** Build a URL that includes a location filter */
    hrefWithLocation: (loc: string) => string;
}

const CATEGORY_CRUMBS: Record<string, CrumbConfig> = {
    job: {
        label: 'Jobs',
        href: '/marketplace?category=jobs',
        hrefWithLocation: (loc) => `/marketplace?category=jobs&location=${encodeURIComponent(loc)}`,
    },
    room: {
        label: 'Rooms',
        href: '/marketplace?category=rooms',
        hrefWithLocation: (loc) => `/marketplace?category=rooms&location=${encodeURIComponent(loc)}`,
    },
    item: {
        label: 'Items',
        href: '/marketplace?category=items',
        hrefWithLocation: (loc) => `/marketplace?category=items&location=${encodeURIComponent(loc)}`,
    },
    vehicle: {
        label: 'Vehicles',
        href: '/marketplace?category=vehicles',
        hrefWithLocation: (loc) => `/marketplace?category=vehicles&location=${encodeURIComponent(loc)}`,
    },
    service: {
        label: 'Services',
        href: '/marketplace?category=services',
        hrefWithLocation: (loc) => `/marketplace?category=services&location=${encodeURIComponent(loc)}`,
    },
    event: {
        label: 'Events',
        href: '/marketplace?category=events',
        hrefWithLocation: (loc) => `/marketplace?category=events&location=${encodeURIComponent(loc)}`,
    },
};

/* ──────────────────────────────────────────────────────────────────────
 * Component
 * ────────────────────────────────────────────────────────────────────── */

interface ListingBreadcrumbProps {
    /** URL-slug category: 'job' | 'room' | 'item' | 'vehicle' | 'service' | 'event' */
    type: string;
    /** Raw location string from the listing, e.g. "Darwin City, NT 0800" */
    location?: string | null;
}

export function ListingBreadcrumb({ type, location }: ListingBreadcrumbProps) {
    const config = CATEGORY_CRUMBS[type];
    const parsed = parseLocation(location);

    // Build the crumb chain: Home → Category → [State] → [Suburb]
    type Crumb = { label: string; href?: string };
    const crumbs: Crumb[] = [
        { label: 'Home', href: '/' },
    ];

    if (config) {
        crumbs.push({ label: config.label, href: config.href });
    }

    if (parsed.state) {
        crumbs.push({
            label: parsed.state,
            href: config?.hrefWithLocation(parsed.state),
        });
    }

    if (parsed.suburb) {
        // Last item is the current page — no link
        crumbs.push({ label: parsed.suburb });
    }

    return (
        <nav aria-label="Breadcrumb" className="mb-1">
            <ol className="flex items-center gap-1 text-sm font-semibold overflow-x-auto no-scrollbar flex-nowrap">
                {crumbs.map((crumb, i) => {
                    const isLast = i === crumbs.length - 1;
                    return (
                        <li key={i} className="inline-flex items-center gap-1 shrink-0">
                            {i > 0 && (
                                <ChevronRight
                                    className="w-3.5 h-3.5 text-gray-300 dark:text-slate-600 shrink-0"
                                    aria-hidden
                                />
                            )}
                            {isLast || !crumb.href ? (
                                <span className="text-gray-800 dark:text-slate-200 whitespace-nowrap">
                                    {i === 0 ? (
                                        <HomeIcon className="w-4 h-4 inline -mt-0.5" />
                                    ) : (
                                        crumb.label
                                    )}
                                </span>
                            ) : (
                                <Link
                                    href={crumb.href}
                                    className="text-gray-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap"
                                >
                                    {i === 0 ? (
                                        <HomeIcon className="w-4 h-4 inline -mt-0.5" />
                                    ) : (
                                        crumb.label
                                    )}
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
