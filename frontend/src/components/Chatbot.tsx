"use client";
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { MessageCircle, X, Send, Loader2, Sparkles } from 'lucide-react';
import { usePathname } from 'next/navigation';

type ChatMsg = { role: 'user' | 'assistant'; content: string };

const STORAGE_KEY = 'settleau_chatbot_history';
const WELCOME: ChatMsg = {
    role: 'assistant',
    content: "Hi! I'm SettleBot 👋 — ask me anything about finding rooms, jobs, posting an ad, or settling into Australia.",
};

export default function Chatbot() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMsg[]>([WELCOME]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const scrollerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    // eslint-disable-next-line react-hooks/set-state-in-effect
                    setMessages(parsed);
                }
            }
        } catch {}
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
        } catch {}
    }, [messages]);

    useEffect(() => {
        if (open && scrollerRef.current) {
            scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
        }
    }, [open, messages, sending]);

    useEffect(() => {
        if (open) {
            const t = setTimeout(() => inputRef.current?.focus(), 200);
            return () => clearTimeout(t);
        }
    }, [open]);

    const send = async () => {
        const text = input.trim();
        if (!text || sending) return;
        const next: ChatMsg[] = [...messages, { role: 'user', content: text }];
        setMessages(next);
        setInput('');
        setSending(true);
        try {
            const payload = next.filter(m => m !== WELCOME).slice(-20);
            const token = localStorage.getItem('access_token');
            const res = await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/api/chatbot/`,
                { messages: payload },
                { 
                    timeout: 30000,
                    headers: token ? { Authorization: `Bearer ${token}` } : {}
                },
            );
            const reply = (res.data?.reply || '').trim() || "Sorry, I didn't catch that.";
            setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
        } catch (err: unknown) {
            const fallback = (err as { response?: { data?: { reply?: string } } })?.response?.data?.reply
                || "I'm having trouble reaching the server. Please try again in a moment.";
            setMessages(prev => [...prev, { role: 'assistant', content: fallback }]);
        } finally {
            setSending(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            send();
        }
    };

    const reset = () => {
        setMessages([WELCOME]);
        try { localStorage.removeItem(STORAGE_KEY); } catch {}
    };

    const isChatPage = pathname && (pathname.startsWith('/chat/') || pathname.includes('/chat/'));
    if (isChatPage) {
        return null;
    }

    return (
        <>
            <button
                onClick={() => setOpen(o => !o)}
                aria-label={open ? 'Close chatbot' : 'Open chatbot'}
                className="fixed bottom-8 left-8 z-[998] w-14 h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-2xl shadow-indigo-500/40 hover:shadow-indigo-500/60 hover:scale-110 transition-all duration-300 flex items-center justify-center group"
            >
                {open ? <X className="w-6 h-6 md:w-7 md:h-7" /> : <MessageCircle className="w-6 h-6 md:w-7 md:h-7" />}
                {!open && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-white animate-pulse" aria-hidden />
                )}
            </button>

            {open && (
                <div
                    className="fixed bottom-28 left-4 right-4 sm:left-8 sm:right-auto sm:w-96 max-w-[calc(100vw-2rem)] z-[997] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200"
                    style={{ height: 'min(560px, calc(100vh - 9rem))' }}
                    role="dialog"
                    aria-label="SettleBot chat"
                >
                    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-3 flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-2 min-w-0">
                            <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center shrink-0">
                                <Sparkles className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-black text-sm leading-tight truncate">SettleBot</p>
                                <p className="text-[11px] text-white/80 font-medium truncate">Your SettleAU assistant</p>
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
                                aria-label="Close chatbot"
                                className="p-1.5 rounded-md hover:bg-white/20 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <div ref={scrollerRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-3 bg-gray-50 dark:bg-slate-950">
                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div
                                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                                        m.role === 'user'
                                            ? 'bg-indigo-600 text-white rounded-br-md font-medium'
                                            : 'bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-bl-md border border-gray-100 dark:border-slate-700 shadow-sm'
                                    }`}
                                >
                                    {m.content}
                                </div>
                            </div>
                        ))}
                        {sending && (
                            <div className="flex justify-start">
                                <div className="bg-white dark:bg-slate-800 text-gray-500 dark:text-slate-300 px-4 py-2.5 rounded-2xl rounded-bl-md border border-gray-100 dark:border-slate-700 flex items-center gap-2 text-sm">
                                    <Loader2 className="w-4 h-4 animate-spin" /> Thinking…
                                </div>
                            </div>
                        )}
                    </div>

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
                                onClick={send}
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
