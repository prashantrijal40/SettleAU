import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, ArrowRight, Compass } from 'lucide-react';
import { GUIDES, readingTime } from './_data/guides';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://settleau.com';

export const metadata: Metadata = {
    title: 'Guides for Settling in Australia',
    description:
        'Free, practical guides for newcomers to Australia — getting a Tax File Number, opening a bank account, renting, Medicare, payslips and minimum wage, and finding work.',
    alternates: { canonical: `${SITE_URL}/guides` },
    openGraph: {
        type: 'website',
        title: 'Guides for Settling in Australia · SettleAU',
        description:
            'Free, practical guides for newcomers to Australia — TFN, banking, renting, Medicare, pay, and finding work.',
        url: `${SITE_URL}/guides`,
        siteName: 'SettleAU',
        locale: 'en_AU',
    },
};

export default function GuidesHubPage() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'SettleAU Guides for Settling in Australia',
        itemListElement: GUIDES.map((g, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: `${SITE_URL}/guides/${g.slug}`,
            name: g.title,
        })),
    };

    return (
        <main className="min-h-screen bg-gray-50 dark:bg-slate-950">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

            {/* Hero */}
            <header className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white py-14 md:py-20 px-6">
                <div className="max-w-5xl mx-auto text-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-indigo-500/15 text-indigo-300 border border-indigo-500/25 uppercase tracking-widest mb-4">
                        <Compass className="w-3.5 h-3.5" /> Settling-in Guides
                    </span>
                    <h1 className="text-4xl md:text-6xl font-black tracking-tight mb-5 bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                        Your guide to settling in Australia
                    </h1>
                    <p className="max-w-2xl mx-auto text-sm md:text-lg text-slate-300 leading-relaxed">
                        Moving to a new country means a hundred small admin tasks. These free, plain-English guides walk
                        you through the essentials — from getting a Tax File Number and opening a bank account to renting
                        a home, accessing Medicare, understanding your payslip, and finding work. Written for newcomers,
                        with links to the official government sources.
                    </p>
                </div>
            </header>

            {/* Guide grid */}
            <section className="max-w-5xl mx-auto px-5 md:px-6 py-12 md:py-16">
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {GUIDES.map((g) => (
                        <Link
                            key={g.slug}
                            href={`/guides/${g.slug}`}
                            className="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 hover:border-indigo-400 hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-0.5 transition-all"
                        >
                            <div className="text-3xl mb-3">{g.emoji}</div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500 dark:text-indigo-400 mb-2">
                                {g.category}
                            </span>
                            <h2 className="text-lg font-black text-slate-900 dark:text-white leading-snug tracking-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                {g.title}
                            </h2>
                            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed flex-1">
                                {g.description}
                            </p>
                            <div className="mt-4 flex items-center justify-between text-xs font-bold">
                                <span className="inline-flex items-center gap-1.5 text-slate-400 dark:text-slate-500">
                                    <Clock className="w-3.5 h-3.5" /> {readingTime(g.body)} min read
                                </span>
                                <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                                    Read <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>

                {/* Supporting copy + CTA */}
                <div className="mt-14 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 md:p-10 text-center">
                    <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mb-3">
                        Ready to take the next step?
                    </h2>
                    <p className="max-w-xl mx-auto text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                        SettleAU connects newcomers and locals with verified jobs and rooms across Australia. Once you
                        have the basics sorted, start your search or list your own ad — it is free.
                    </p>
                    <div className="flex items-center justify-center gap-3 flex-wrap">
                        <Link href="/?type=job" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 font-bold transition-colors">
                            Find jobs <ArrowRight className="w-4 h-4" />
                        </Link>
                        <Link href="/?type=room" className="inline-flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white px-6 py-3 font-bold transition-colors">
                            Find rooms <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </section>
        </main>
    );
}
