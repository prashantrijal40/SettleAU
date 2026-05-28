"use client";
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '../../../components/ui/Button';

interface BaseModalProps {
    title: string;
    onClose: () => void;
    children: React.ReactNode;
}

function BaseModal({ title, onClose, children }: BaseModalProps) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);
    return (
        <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[99999]"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={onClose}
        >
            <div
                className="bg-white dark:bg-slate-900 rounded-3xl p-6 w-full max-w-lg shadow-2xl border border-white/30 dark:border-slate-800"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg md:text-xl font-black text-gray-900 dark:text-slate-100">{title}</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="p-1.5 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-700 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

interface EditPostModalProps {
    initialContent: string;
    onClose: () => void;
    onSave: (content: string) => Promise<boolean>;
}

export function EditPostModal({ initialContent, onClose, onSave }: EditPostModalProps) {
    const [text, setText] = useState(initialContent);
    const [saving, setSaving] = useState(false);
    const submit = async () => {
        if (!text.trim()) return;
        setSaving(true);
        const ok = await onSave(text);
        setSaving(false);
        if (ok) onClose();
    };
    return (
        <BaseModal title="Edit post" onClose={onClose}>
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={5}
                maxLength={4000}
                aria-label="Post content"
                className="w-full p-4 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-2xl text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 resize-y"
            />
            <div className="flex justify-end gap-3 mt-6">
                <Button variant="ghost" onClick={onClose}>Cancel</Button>
                <Button variant="primary" loading={saving} disabled={!text.trim()} onClick={submit}>
                    Save changes
                </Button>
            </div>
        </BaseModal>
    );
}

interface ReportPostModalProps {
    onClose: () => void;
    onSubmit: (reason: string) => Promise<boolean>;
}

export function ReportPostModal({ onClose, onSubmit }: ReportPostModalProps) {
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const submit = async () => {
        if (!reason.trim()) return;
        setSubmitting(true);
        const ok = await onSubmit(reason);
        setSubmitting(false);
        if (ok) onClose();
    };
    return (
        <BaseModal title="Report post" onClose={onClose}>
            <p className="text-sm text-gray-600 dark:text-slate-300 mb-4">
                Tell us why this post is inappropriate. A moderator will review it shortly.
            </p>
            <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Reason for reporting…"
                aria-label="Report reason"
                className="w-full p-4 bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-2xl text-sm md:text-base font-medium text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 resize-y"
            />
            <div className="flex justify-end gap-3 mt-6">
                <Button variant="ghost" onClick={onClose}>Cancel</Button>
                <Button variant="danger" loading={submitting} disabled={!reason.trim()} onClick={submit}>
                    Submit report
                </Button>
            </div>
        </BaseModal>
    );
}

interface AdminNoteModalProps {
    initialNote: string;
    onClose: () => void;
    onSave: (note: string) => Promise<boolean>;
}

export function AdminNoteModal({ initialNote, onClose, onSave }: AdminNoteModalProps) {
    const [note, setNote] = useState(initialNote || '');
    const [saving, setSaving] = useState(false);
    const submit = async () => {
        setSaving(true);
        const ok = await onSave(note);
        setSaving(false);
        if (ok) onClose();
    };
    return (
        <BaseModal title="Internal note (admins only)" onClose={onClose}>
            <p className="text-sm text-gray-600 dark:text-slate-300 mb-4">
                Visible only to admins on the post. Use this to capture moderation context, a deferred decision, or a follow-up.
            </p>
            <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="Internal note…"
                aria-label="Admin internal note"
                className="w-full p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl text-sm md:text-base font-medium text-amber-900 dark:text-amber-100 placeholder-amber-700/50 dark:placeholder-amber-300/40 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 resize-y"
            />
            <div className="flex justify-end gap-3 mt-6">
                <Button variant="ghost" onClick={onClose}>Cancel</Button>
                <Button variant="primary" loading={saving} onClick={submit}>
                    Save note
                </Button>
            </div>
        </BaseModal>
    );
}
