"use client";
import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
    id: string;
    message: string;
    type: ToastType;
    duration?: number;
}

interface ToastContextType {
    showToast: (message: string, type: ToastType, duration?: number) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const removeToast = useCallback((id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    const showToast = useCallback((message: string, type: ToastType, duration = 3000) => {
        const id = Math.random().toString(36).substring(2, 9);
        setToasts(prev => [...prev, { id, message, type, duration }]);
        
        setTimeout(() => {
            removeToast(id);
        }, duration);
    }, [removeToast]);

    const getToastStyles = (type: ToastType) => {
        switch (type) {
            case 'success':
                return {
                    icon: (
                        <div className="p-1.5 bg-emerald-100/60 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200/40 dark:border-emerald-900/30 rounded-xl shrink-0 flex items-center justify-center mt-0.5">
                            <CheckCircle2 className="w-4 h-4" />
                        </div>
                    ),
                    bg: 'bg-emerald-50/95 dark:bg-slate-950/95 border border-emerald-100/60 dark:border-emerald-900/30 text-emerald-900 dark:text-slate-100 shadow-[0_10px_30px_-10px_rgba(16,185,129,0.12)]',
                };
            case 'error':
                return {
                    icon: (
                        <div className="p-1.5 bg-rose-100/60 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200/40 dark:border-rose-900/30 rounded-xl shrink-0 flex items-center justify-center mt-0.5">
                            <XCircle className="w-4 h-4" />
                        </div>
                    ),
                    bg: 'bg-rose-50/95 dark:bg-slate-950/95 border border-rose-100/60 dark:border-rose-900/30 text-rose-900 dark:text-slate-100 shadow-[0_10px_30px_-10px_rgba(244,63,94,0.12)]',
                };
            case 'warning':
                return {
                    icon: (
                        <div className="p-1.5 bg-amber-100/60 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border border-amber-200/40 dark:border-amber-900/30 rounded-xl shrink-0 flex items-center justify-center mt-0.5">
                            <AlertCircle className="w-4 h-4" />
                        </div>
                    ),
                    bg: 'bg-amber-50/95 dark:bg-slate-950/95 border border-amber-100/60 dark:border-amber-900/30 text-amber-900 dark:text-slate-100 shadow-[0_10px_30px_-10px_rgba(245,158,11,0.12)]',
                };
            case 'info':
            default:
                return {
                    icon: (
                        <div className="p-1.5 bg-indigo-100/60 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border border-indigo-200/40 dark:border-indigo-900/30 rounded-xl shrink-0 flex items-center justify-center mt-0.5">
                            <Info className="w-4 h-4" />
                        </div>
                    ),
                    bg: 'bg-indigo-50/95 dark:bg-slate-950/95 border border-indigo-100/60 dark:border-indigo-900/30 text-indigo-900 dark:text-slate-100 shadow-[0_10px_30px_-10px_rgba(99,102,241,0.12)]',
                };
        }
    };

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            <div className="fixed top-20 sm:top-24 inset-x-0 sm:inset-x-auto sm:right-4 z-[99999] flex flex-col items-center sm:items-end gap-2 px-3 sm:px-0 pointer-events-none">
                {/* CSS progress bar animations */}
                <style>{`
                    @keyframes toastProgress {
                        from { width: 100%; }
                        to { width: 0%; }
                    }
                `}</style>
                {toasts.map(toast => {
                    const styles = getToastStyles(toast.type);
                    return (
                        <div
                            key={toast.id}
                            role="status"
                            aria-live="polite"
                            className={`pointer-events-auto flex items-start gap-2.5 pl-3 pr-2 py-2.5 rounded-xl shadow-lg backdrop-blur-md animate-in slide-in-from-top-2 sm:slide-in-from-right-5 fade-in duration-200 relative overflow-hidden w-auto max-w-[calc(100vw-1.5rem)] sm:max-w-sm ${styles.bg}`}
                        >
                            <div className="shrink-0">{styles.icon}</div>
                            <div className="flex-grow text-[13px] font-semibold pr-1 leading-snug mt-0.5 line-clamp-2">
                                {toast.message}
                            </div>
                            <button
                                onClick={() => removeToast(toast.id)}
                                aria-label="Dismiss notification"
                                className="shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                            <div
                                className="absolute bottom-0 left-0 h-0.5 bg-current opacity-20"
                                style={{
                                    animation: `toastProgress ${toast.duration || 3000}ms linear forwards`
                                }}
                            />
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};
