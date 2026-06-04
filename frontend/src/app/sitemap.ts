import type { MetadataRoute } from 'next';
import { GUIDES } from './guides/_data/guides';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://settleau.com';

type ChangeFreq = MetadataRoute.Sitemap[number]['changeFrequency'];

// Public, indexable routes only. Auth, dashboard, profile, messaging and the
// post composer are intentionally excluded (private / behind login).
const STATIC_PAGES: { path: string; changeFrequency: ChangeFreq; priority: number }[] = [
    { path: '', changeFrequency: 'daily', priority: 1 },
    { path: '/guides', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/marketplace', changeFrequency: 'daily', priority: 0.8 },
    { path: '/feed', changeFrequency: 'daily', priority: 0.6 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.5 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.5 },
    { path: '/help', changeFrequency: 'monthly', priority: 0.5 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
    const now = new Date();
    return [
        ...STATIC_PAGES.map((p) => ({
            url: `${SITE_URL}${p.path}`,
            lastModified: now,
            changeFrequency: p.changeFrequency,
            priority: p.priority,
        })),
        ...GUIDES.map((g) => ({
            url: `${SITE_URL}/guides/${g.slug}`,
            lastModified: new Date(g.updated),
            changeFrequency: 'monthly' as ChangeFreq,
            priority: 0.7,
        })),
    ];
}
