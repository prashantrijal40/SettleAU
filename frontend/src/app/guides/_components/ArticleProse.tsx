// Server component: renders a guide's Markdown body to styled, crawlable HTML.
// No "use client" — this is server-rendered so the full article text is in the
// initial HTML for search engines and the AdSense reviewer.
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const PROSE = [
    'text-slate-700 dark:text-slate-300 text-[15px] md:text-base leading-7',
    // Headings
    '[&_h2]:text-2xl [&_h2]:md:text-[28px] [&_h2]:font-black [&_h2]:tracking-tight [&_h2]:text-slate-900 dark:[&_h2]:text-white [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:scroll-mt-24',
    '[&_h3]:text-lg [&_h3]:md:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 dark:[&_h3]:text-white [&_h3]:mt-8 [&_h3]:mb-3',
    // Paragraphs
    '[&_p]:my-4',
    // Lists
    '[&_ul]:my-4 [&_ul]:pl-6 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:marker:text-indigo-400',
    '[&_ol]:my-4 [&_ol]:pl-6 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:marker:text-indigo-400 [&_ol]:marker:font-bold',
    '[&_li]:leading-7 [&_li]:pl-1',
    // Links
    '[&_a]:text-indigo-600 dark:[&_a]:text-indigo-400 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2 [&_a]:decoration-indigo-300 hover:[&_a]:decoration-indigo-500',
    // Emphasis
    '[&_strong]:font-bold [&_strong]:text-slate-900 dark:[&_strong]:text-white',
    // Callout / blockquote (used for tips & disclaimers)
    '[&_blockquote]:my-6 [&_blockquote]:border-l-4 [&_blockquote]:border-indigo-400 [&_blockquote]:bg-indigo-50/70 dark:[&_blockquote]:bg-indigo-500/10 [&_blockquote]:rounded-r-xl [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:not-italic [&_blockquote]:text-slate-700 dark:[&_blockquote]:text-slate-200 [&_blockquote_p]:my-0',
    // Tables (GFM)
    '[&_table]:my-5 [&_table]:w-full [&_table]:text-sm [&_table]:border-collapse',
    '[&_th]:border [&_th]:border-slate-200 dark:[&_th]:border-slate-700 [&_th]:bg-slate-50 dark:[&_th]:bg-slate-800/60 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-bold',
    '[&_td]:border [&_td]:border-slate-200 dark:[&_td]:border-slate-700 [&_td]:px-3 [&_td]:py-2',
    // Rule
    '[&_hr]:my-8 [&_hr]:border-slate-200 dark:[&_hr]:border-slate-800',
].join(' ');

export default function ArticleProse({ children }: { children: string }) {
    return (
        <div className={PROSE}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    a: ({ href, children }) => {
                        const url = href || '';
                        const external = /^https?:\/\//i.test(url);
                        return external ? (
                            <a href={url} target="_blank" rel="noopener noreferrer">
                                {children}
                            </a>
                        ) : (
                            <a href={url}>{children}</a>
                        );
                    },
                }}
            >
                {children}
            </ReactMarkdown>
        </div>
    );
}
