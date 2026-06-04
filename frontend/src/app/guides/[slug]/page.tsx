import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Clock, CalendarDays, ChevronRight, ArrowRight, ShieldCheck, BookOpen } from 'lucide-react';
import { GUIDES, getGuide, readingTime } from '../_data/guides';
import ArticleProse from '../_components/ArticleProse';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://settleau.com';

type Params = { slug: string };

export function generateStaticParams() {
    return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
    const { slug } = await params;
    const guide = getGuide(slug);
    if (!guide) return {};
    const url = `${SITE_URL}/guides/${guide.slug}`;
    return {
        title: guide.title,
        description: guide.description,
        alternates: { canonical: url },
        openGraph: {
            type: 'article',
            title: guide.title,
            description: guide.description,
            url,
            siteName: 'SettleAU',
            locale: 'en_AU',
            publishedTime: guide.updated,
            modifiedTime: guide.updated,
        },
        twitter: {
            card: 'summary_large_image',
            title: guide.title,
            description: guide.description,
        },
    };
}

function formatDate(iso: string): string {
    try {
        return new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch {
        return iso;
    }
}

export default async function GuidePage({ params }: { params: Promise<Params> }) {
    const { slug } = await params;
    const guide = getGuide(slug);
    if (!guide) notFound();

    const url = `${SITE_URL}/guides/${guide.slug}`;
    const mins = readingTime(guide.body);
    const related = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);

    // Structured data — Article + Breadcrumb + FAQ. Improves search appearance
    // and signals genuine, structured content to crawlers.
    const jsonLd = [
        {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: guide.title,
            description: guide.description,
            datePublished: guide.updated,
            dateModified: guide.updated,
            inLanguage: 'en-AU',
            mainEntityOfPage: { '@type': 'WebPage', '@id': url },
            author: { '@type': 'Organization', name: 'SettleAU', url: SITE_URL },
            publisher: {
                '@type': 'Organization',
                name: 'SettleAU',
                url: SITE_URL,
                logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` },
            },
        },
        {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
                { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE_URL}/guides` },
                { '@type': 'ListItem', position: 3, name: guide.title, item: url },
            ],
        },
        {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: guide.faqs.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
        },
    ];

    return (
        <main className="min-h-screen bg-gray-50 dark:bg-slate-950">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

            {/* Hero */}
            <header className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white pt-10 pb-12 md:pt-14 md:pb-16 px-6">
                <div className="max-w-3xl mx-auto">
                    {/* Breadcrumb */}
                    <nav aria-label="Breadcrumb" className="mb-6">
                        <ol className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 flex-wrap">
                            <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
                            <li aria-hidden><ChevronRight className="w-3.5 h-3.5" /></li>
                            <li><Link href="/guides" className="hover:text-white transition-colors">Guides</Link></li>
                            <li aria-hidden><ChevronRight className="w-3.5 h-3.5" /></li>
                            <li className="text-slate-200 truncate max-w-[60vw]">{guide.title}</li>
                        </ol>
                    </nav>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-indigo-500/15 text-indigo-300 border border-indigo-500/25 uppercase tracking-widest">
                        {guide.emoji} {guide.category}
                    </span>
                    <h1 className="text-3xl md:text-5xl font-black tracking-tight mt-4 mb-4 leading-tight bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                        {guide.title}
                    </h1>
                    <p className="text-base md:text-lg text-slate-300 leading-relaxed max-w-2xl">{guide.standfirst}</p>

                    <div className="flex items-center gap-4 text-xs font-bold text-slate-400 mt-6 flex-wrap">
                        <span className="inline-flex items-center gap-1.5"><CalendarDays className="w-4 h-4" /> Updated {formatDate(guide.updated)}</span>
                        <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4" /> {mins} min read</span>
                        <span className="inline-flex items-center gap-1.5"><BookOpen className="w-4 h-4" /> SettleAU Team</span>
                    </div>
                </div>
            </header>

            {/* Article body */}
            <article className="max-w-3xl mx-auto px-5 md:px-6 py-10 md:py-14">
                <ArticleProse>{guide.body}</ArticleProse>

                {/* FAQ */}
                {guide.faqs.length > 0 && (
                    <section className="mt-12 pt-10 border-t border-slate-200 dark:border-slate-800" aria-labelledby="faq-heading">
                        <h2 id="faq-heading" className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mb-6">
                            Frequently asked questions
                        </h2>
                        <div className="space-y-3">
                            {guide.faqs.map((f, i) => (
                                <details key={i} className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 [&_summary]:cursor-pointer">
                                    <summary className="font-bold text-slate-900 dark:text-white text-sm md:text-base list-none flex items-center justify-between gap-3">
                                        {f.q}
                                        <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 transition-transform group-open:rotate-90" />
                                    </summary>
                                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{f.a}</p>
                                </details>
                            ))}
                        </div>
                    </section>
                )}

                {/* Disclaimer (important for YMYL accuracy/trust) */}
                <p className="mt-10 text-xs text-slate-500 dark:text-slate-500 leading-relaxed bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex gap-2.5">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                    <span>
                        This guide is general information for newcomers to Australia and is not legal, financial, tax,
                        medical or migration advice. Rules and figures can change — always confirm details with the
                        official source linked above before acting.
                    </span>
                </p>

                {/* CTA */}
                <div className="mt-10 grid sm:grid-cols-2 gap-3">
                    <Link href="/?type=job" className="flex items-center justify-between gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-4 font-bold transition-colors">
                        Browse jobs near you <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link href="/?type=room" className="flex items-center justify-between gap-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white px-5 py-4 font-bold hover:border-indigo-400 transition-colors">
                        Find a room <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            </article>

            {/* Related guides */}
            {related.length > 0 && (
                <section className="max-w-3xl mx-auto px-5 md:px-6 pb-16" aria-labelledby="related-heading">
                    <h2 id="related-heading" className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-4">
                        Keep reading
                    </h2>
                    <div className="grid sm:grid-cols-3 gap-3">
                        {related.map((g) => (
                            <Link
                                key={g.slug}
                                href={`/guides/${g.slug}`}
                                className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 hover:border-indigo-400 hover:shadow-md transition-all"
                            >
                                <div className="text-2xl mb-2">{g.emoji}</div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                    {g.title}
                                </h3>
                                <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                                    Read guide <ArrowRight className="w-3.5 h-3.5" />
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </main>
    );
}
