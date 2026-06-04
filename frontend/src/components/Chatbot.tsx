"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { MessageCircle, X, Send, Loader2, Sparkles, Copy, Check, RotateCcw } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';

type ChatMsg = {
    role: 'user' | 'assistant';
    content: string;
    ts?: number;
    streaming?: boolean;
    isError?: boolean;
};

const STORAGE_KEY = 'settleau_chatbot_history';
const MAX_PERSIST = 30;
const MAX_PAYLOAD = 20;

const WELCOME_TEXT =
    "Hi! I'm SettleBot 👋 — I can search live jobs and rooms, explain how SettleAU works, and share tips for settling into Australia. What can I help with?";

const SUGGESTIONS = [
    'Find jobs in Sydney',
    'Rooms under $250/week',
    'How do I post an ad?',
    'What do I need to settle in Australia?',
];

const TOOL_LABELS: Record<string, string> = {
    search_jobs: 'Searching jobs…',
    search_rooms: 'Searching rooms…',
    get_listing_counts: 'Checking listings…',
    get_my_applications: 'Checking your applications…',
};

const welcomeMsg = (): ChatMsg => ({ role: 'assistant', content: WELCOME_TEXT, ts: Date.now() });

// Treat root-relative links AND links to the SettleAU domain as in-app routes.
// (The model sometimes expands "/listing/…" into "https://settleau.com/listing/…".)
const INTERNAL_HOSTS = ['settleau.com', 'www.settleau.com'];
function toInternalPath(href: string): string | null {
    if (!href) return null;
    if (href.startsWith('/')) return href;
    try {
        const u = new URL(href, window.location.origin);
        if (INTERNAL_HOSTS.includes(u.hostname) || u.hostname === window.location.hostname) {
            return u.pathname + u.search + u.hash;
        }
    } catch { /* not a URL */ }
    return null;
}

function timeLabel(ts?: number): string {
    if (!ts) return '';
    try {
        return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
        return '';
    }
}

export default function Chatbot() {
    const pathname = usePathname();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    // Hydrate from storage in the initialiser (client-only component) so the
    // persist effect can't clobber saved history on first mount.
    const [messages, setMessages] = useState<ChatMsg[]>(() => {
        if (typeof window === 'undefined') return [welcomeMsg()];
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : null;
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed.map((m: ChatMsg) => ({ ...m, streaming: false }));
            }
        } catch { /* corrupt history */ }
        return [welcomeMsg()];
    });
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [status, setStatus] = useState<string | null>(null);
    const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

    const scrollerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const abortRef = useRef<AbortController | null>(null);
    const lastUserTextRef = useRef<string>('');

    const hasUserMessage = useMemo(() => messages.some(m => m.role === 'user'), [messages]);
    const lastIsError = messages[messages.length - 1]?.isError ?? false;

    // Persist (drop transient flags; never persist an empty streaming bubble).
    useEffect(() => {
        try {
            const toSave = messages
                .filter(m => m.content.trim() || m.role === 'user')
                .slice(-MAX_PERSIST)
                .map(({ role, content, ts }) => ({ role, content, ts }));
            localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
        } catch { /* quota / privacy mode */ }
    }, [messages]);

    // Auto-scroll to newest content.
    useEffect(() => {
        if (open && scrollerRef.current) {
            scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
        }
    }, [open, messages, status]);

    // Focus the input when opened.
    useEffect(() => {
        if (open) {
            const t = setTimeout(() => inputRef.current?.focus(), 200);
            return () => clearTimeout(t);
        }
    }, [open]);

    // ESC to close.
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    // Cancel any in-flight stream on unmount.
    useEffect(() => () => abortRef.current?.abort(), []);

    const updateLastAssistant = useCallback((updater: (m: ChatMsg) => ChatMsg) => {
        setMessages(prev => {
            if (!prev.length) return prev;
            const copy = prev.slice();
            copy[copy.length - 1] = updater(copy[copy.length - 1]);
            return copy;
        });
    }, []);

    const send = useCallback(async (overrideText?: string) => {
        const text = (overrideText ?? input).trim();
        if (!text || sending) return;

        lastUserTextRef.current = text;
        const userMsg: ChatMsg = { role: 'user', content: text, ts: Date.now() };
        const base = [...messages.filter(m => !m.isError), userMsg];
        setMessages([...base, { role: 'assistant', content: '', ts: Date.now(), streaming: true }]);
        setInput('');
        setSending(true);
        setStatus(null);

        // Build history starting on a user turn, capped to the recent window.
        let payload = base
            .map(({ role, content }) => ({ role, content }))
            .filter(m => m.content.trim());
        while (payload.length && payload[0].role === 'assistant') payload.shift();
        payload = payload.slice(-MAX_PAYLOAD);

        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        let acc = '';
        try {
            const token = localStorage.getItem('access_token');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/chatbot/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'text/event-stream',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ messages: payload, context: pathname || undefined }),
                signal: controller.signal,
            });

            if (!res.ok || !res.body) {
                // Server may answer JSON on error (e.g. 503 not-configured).
                let msg = "I'm having trouble reaching the server. Please try again in a moment.";
                try {
                    const data = await res.json();
                    if (data?.reply) msg = data.reply;
                } catch { /* not JSON */ }
                throw new Error(msg);
            }

            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const blocks = buffer.split('\n\n');
                buffer = blocks.pop() ?? '';
                for (const block of blocks) {
                    const dataLine = block.split('\n').find(l => l.startsWith('data:'));
                    if (!dataLine) continue;
                    const raw = dataLine.slice(5).trim();
                    if (!raw) continue;
                    let ev: { type: string; text?: string; name?: string; message?: string };
                    try { ev = JSON.parse(raw); } catch { continue; }

                    if (ev.type === 'delta' && ev.text) {
                        acc += ev.text;
                        setStatus(null);
                        updateLastAssistant(m => ({ ...m, content: acc, streaming: true }));
                    } else if (ev.type === 'tool' && ev.name) {
                        setStatus(TOOL_LABELS[ev.name] ?? 'Looking that up…');
                    } else if (ev.type === 'error') {
                        throw new Error(ev.message || "Something went wrong. Please try again.");
                    }
                }
            }

            const finalText = acc.trim() || "Sorry, I didn't catch that. Could you rephrase?";
            updateLastAssistant(m => ({ ...m, content: finalText, streaming: false }));
        } catch (err) {
            if ((err as Error)?.name === 'AbortError') return;
            const msg = (err as Error)?.message || "I'm having trouble right now. Please try again.";
            // Replace the streaming placeholder with an error bubble we can retry from.
            updateLastAssistant(m => ({ ...m, content: acc.trim() || msg, streaming: false, isError: !acc.trim() }));
        } finally {
            setSending(false);
            setStatus(null);
        }
    }, [input, sending, messages, pathname, updateLastAssistant]);

    const retry = useCallback(() => {
        setMessages(prev => prev.filter(m => !m.isError));
        if (lastUserTextRef.current) send(lastUserTextRef.current);
    }, [send]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            send();
        }
    };

    const reset = () => {
        abortRef.current?.abort();
        setMessages([welcomeMsg()]);
        setStatus(null);
        setSending(false);
        try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    };

    const copyMessage = async (text: string, idx: number) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedIdx(idx);
            setTimeout(() => setCopiedIdx(c => (c === idx ? null : c)), 1500);
        } catch { /* clipboard blocked */ }
    };

    const isChatPage = pathname && (pathname.startsWith('/chat/') || pathname.includes('/chat/'));
    if (isChatPage) return null;

    return (
        <>
            <button
                onClick={() => setOpen(o => !o)}
                aria-label={open ? 'Close SettleBot' : 'Open SettleBot assistant'}
                aria-expanded={open}
                className="fixed bottom-8 left-8 z-[998] w-14 h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-2xl shadow-indigo-500/40 hover:shadow-indigo-500/60 hover:scale-110 transition-all duration-300 flex items-center justify-center"
            >
                {open ? <X className="w-6 h-6 md:w-7 md:h-7" /> : <MessageCircle className="w-6 h-6 md:w-7 md:h-7" />}
                {!open && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-white animate-pulse" aria-hidden />
                )}
            </button>

            {open && (
                <div
                    ref={panelRef}
                    className="fixed bottom-28 left-4 right-4 sm:left-8 sm:right-auto sm:w-[400px] max-w-[calc(100vw-2rem)] z-[997] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200"
                    style={{ height: 'min(600px, calc(100vh - 9rem))' }}
                    role="dialog"
                    aria-label="SettleBot chat"
                >
                    {/* Header */}
                    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-3 flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-2 min-w-0">
                            <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center shrink-0">
                                <Sparkles className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-black text-sm leading-tight truncate">SettleBot</p>
                                <p className="text-[11px] text-white/80 font-medium truncate flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 inline-block" aria-hidden />
                                    Online · AI assistant
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                onClick={reset}
                                title="Start new chat"
                                className="text-[10px] font-black uppercase tracking-wider bg-white/20 hover:bg-white/30 px-2 py-1 rounded-md transition-colors"
                            >
                                Reset
                            </button>
                            <button
                                onClick={() => setOpen(false)}
                                aria-label="Close SettleBot"
                                className="p-1.5 rounded-md hover:bg-white/20 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Messages */}
                    <div
                        ref={scrollerRef}
                        className="flex-1 overflow-y-auto px-3 py-4 space-y-3 bg-gray-50 dark:bg-slate-950"
                        aria-live="polite"
                        aria-atomic="false"
                    >
                        {messages.map((m, i) => (
                            <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                                <div
                                    className={`group relative max-w-[88%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed break-words ${
                                        m.role === 'user'
                                            ? 'bg-indigo-600 text-white rounded-br-md font-medium'
                                            : m.isError
                                                ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 rounded-bl-md border border-red-100 dark:border-red-900'
                                                : 'bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-bl-md border border-gray-100 dark:border-slate-700 shadow-sm'
                                    }`}
                                >
                                    {m.role === 'assistant' && !m.isError ? (
                                        <MarkdownBubble content={m.content} onNavigate={() => setOpen(false)} router={router} />
                                    ) : (
                                        <span className="whitespace-pre-wrap">{m.content}</span>
                                    )}
                                    {m.role === 'assistant' && !m.streaming && !m.isError && m.content.trim() && (
                                        <button
                                            onClick={() => copyMessage(m.content, i)}
                                            aria-label="Copy reply"
                                            className="absolute -bottom-2 -right-2 p-1.5 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 shadow-sm opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                                        >
                                            {copiedIdx === i
                                                ? <Check className="w-3 h-3 text-emerald-500" />
                                                : <Copy className="w-3 h-3 text-gray-500 dark:text-slate-300" />}
                                        </button>
                                    )}
                                </div>
                                {m.ts && m.content.trim() && (
                                    <span className="text-[10px] text-gray-400 dark:text-slate-600 mt-1 px-1">{timeLabel(m.ts)}</span>
                                )}
                            </div>
                        ))}

                        {/* Status / typing indicator */}
                        {sending && (status || !messages[messages.length - 1]?.content) && (
                            <div className="flex justify-start">
                                <div className="bg-white dark:bg-slate-800 text-gray-500 dark:text-slate-300 px-4 py-2.5 rounded-2xl rounded-bl-md border border-gray-100 dark:border-slate-700 flex items-center gap-2 text-sm">
                                    <Loader2 className="w-4 h-4 animate-spin" /> {status || 'Thinking…'}
                                </div>
                            </div>
                        )}

                        {/* Retry */}
                        {lastIsError && !sending && (
                            <div className="flex justify-start">
                                <button
                                    onClick={retry}
                                    className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 px-3 py-2 rounded-xl transition-colors"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" /> Try again
                                </button>
                            </div>
                        )}

                        {/* Suggested prompts (only before the first user message) */}
                        {!hasUserMessage && !sending && (
                            <div className="flex flex-wrap gap-2 pt-1">
                                {SUGGESTIONS.map(s => (
                                    <button
                                        key={s}
                                        onClick={() => send(s)}
                                        className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-100 dark:border-indigo-900 px-3 py-1.5 rounded-full transition-colors"
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Composer */}
                    <div className="p-3 border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
                        <div className="flex items-end gap-2">
                            <textarea
                                ref={inputRef}
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                rows={1}
                                placeholder="Ask about rooms, jobs, applying…"
                                className="flex-1 resize-none bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 max-h-32"
                                style={{ minHeight: '42px' }}
                            />
                            <button
                                onClick={() => send()}
                                disabled={!input.trim() || sending}
                                aria-label="Send message"
                                className="shrink-0 w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors active:scale-95 shadow-sm"
                            >
                                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            </button>
                        </div>
                        <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-2 text-center font-medium">
                            SettleBot can make mistakes — verify important details.
                        </p>
                    </div>
                </div>
            )}
        </>
    );
}

/** Renders assistant Markdown with SettleAU-aware links (internal links route in-app). */
function MarkdownBubble({
    content,
    onNavigate,
    router,
}: {
    content: string;
    onNavigate: () => void;
    router: ReturnType<typeof useRouter>;
}) {
    return (
        <div className="markdown-bubble space-y-1.5 [&_p]:my-1 [&_ul]:my-1 [&_ul]:pl-4 [&_ul]:list-disc [&_ol]:my-1 [&_ol]:pl-4 [&_ol]:list-decimal [&_li]:leading-snug [&_li]:my-0.5 [&_strong]:font-bold [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_h1]:text-base [&_h2]:text-sm">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    a: ({ href, children }) => {
                        const url = href || '';
                        const internal = toInternalPath(url);
                        const cls = "text-indigo-600 dark:text-indigo-400 font-semibold underline decoration-indigo-300 underline-offset-2 hover:decoration-indigo-500";
                        if (internal) {
                            return (
                                <a href={internal} onClick={e => { e.preventDefault(); onNavigate(); router.push(internal); }} className={cls}>
                                    {children}
                                </a>
                            );
                        }
                        return (
                            <a href={url} target="_blank" rel="noopener noreferrer" className={cls}>
                                {children}
                            </a>
                        );
                    },
                    code: ({ children }) => (
                        <code className="bg-gray-100 dark:bg-slate-700 rounded px-1 py-0.5 text-[12px] font-mono">{children}</code>
                    ),
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}
