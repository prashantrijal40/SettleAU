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
                    icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
                    bg: 'bg-white/95 dark:bg-slate-900/95 border-emerald-500/20 shadow-emerald-500/5',
                    border: 'border-l-4 border-l-emerald-500'
                };
            case 'error':
                return {
                    icon: <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />,
                    bg: 'bg-white/95 dark:bg-slate-900/95 border-rose-500/20 shadow-rose-500/5',
                    border: 'border-l-4 border-l-rose-500'
                };
            case 'warning':
                return {
                    icon: <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
                    bg: 'bg-white/95 dark:bg-slate-900/95 border-amber-500/20 shadow-amber-500/5',
                    border: 'border-l-4 border-l-amber-500'
                };
            case 'info':
            default:
                return {
                    icon: <Info className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
                    bg: 'bg-white/95 dark:bg-slate-900/95 border-indigo-500/20 shadow-indigo-500/5',
                    border: 'border-l-4 border-l-indigo-500'
                };
        }
    };

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            <div className="fixed top-24 right-4 z-[99999] flex flex-col gap-3 w-full max-w-sm pointer-events-none">
                {toasts.map(toast => {
                    const styles = getToastStyles(toast.type);
                    return (
                        <div
                            key={toast.id}
                            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border border-gray-100 dark:border-slate-800 shadow-2xl backdrop-blur-md transition-all duration-300 transform translate-x-0 animate-in slide-in-from-right-10 fade-in duration-300 ${styles.bg} ${styles.border}`}
                        >
                            <div className="shrink-0 mt-0.5">{styles.icon}</div>
                            <div className="flex-grow text-sm font-semibold text-gray-800 dark:text-slate-200 pr-2 leading-relaxed">
                                {toast.message}
                            </div>
                            <button
                                onClick={() => removeToast(toast.id)}
                                className="shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 p-0.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800/80 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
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
