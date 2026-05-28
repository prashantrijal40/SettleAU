"use client";
import React, { createContext, useContext, useState, useCallback } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

export interface ConfirmOptions {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
}

interface ConfirmContextType {
    showConfirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [options, setOptions] = useState<ConfirmOptions | null>(null);
    const [resolver, setResolver] = useState<{ resolve: (value: boolean) => void } | null>(null);

    const showConfirm = useCallback((opts: ConfirmOptions) => {
        setOptions(opts);
        setIsOpen(true);
        return new Promise<boolean>((resolve) => {
            setResolver({ resolve });
        });
    }, []);

    const handleConfirm = () => {
        setIsOpen(false);
        if (resolver) resolver.resolve(true);
    };

    const handleCancel = () => {
        setIsOpen(false);
        if (resolver) resolver.resolve(false);
    };

    return (
        <ConfirmContext.Provider value={{ showConfirm }}>
            {children}
            {isOpen && options && (
                <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 md:p-6">
                    <div 
                        className="absolute inset-0 bg-slate-950/75 dark:bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
                        onClick={handleCancel}
                    ></div>
                    <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/50 dark:border-slate-800/80 w-full max-w-md p-7 md:p-9 animate-in zoom-in-95 fade-in duration-200">
                        {/* Close button */}
                        <button
                            onClick={handleCancel}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-slate-350 p-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800/80 transition-colors"
                            aria-label="Close dialog"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div className="flex flex-col items-center text-center">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-5 border transition-all ${
                                options.type === 'danger' ? 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border-rose-100/50 dark:border-rose-900/30 shadow-[0_0_20px_rgba(244,63,94,0.12)]' :
                                options.type === 'warning' ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-100/50 dark:border-amber-900/30 shadow-[0_0_20px_rgba(245,158,11,0.12)]' :
                                'bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 border-indigo-100/50 dark:border-indigo-900/30 shadow-[0_0_20px_rgba(99,102,241,0.12)]'
                            }`}>
                                {options.type === 'danger' ? <AlertTriangle className="w-7 h-7" /> : 
                                 options.type === 'warning' ? <AlertTriangle className="w-7 h-7" /> : 
                                 <CheckCircle2 className="w-7 h-7" />}
                            </div>
                            
                            <h3 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 mb-2 tracking-tight">
                                {options.title}
                            </h3>
                            <p className="text-gray-500 dark:text-slate-400 mb-8 leading-relaxed text-sm md:text-base font-medium">
                                {options.message}
                            </p>
                            
                            <div className="flex gap-3 w-full">
                                <button
                                    onClick={handleCancel}
                                    className="flex-1 px-5 py-3.5 rounded-xl font-bold text-gray-705 dark:text-slate-200 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700/80 border border-slate-100 dark:border-slate-800/80 hover:border-slate-200 dark:hover:border-slate-700 transition-all active:scale-[0.98] cursor-pointer"
                                >
                                    {options.cancelText || 'Cancel'}
                                </button>
                                <button
                                    onClick={handleConfirm}
                                    className={`flex-1 px-5 py-3.5 rounded-xl font-bold text-white transition-all active:scale-[0.98] cursor-pointer ${
                                        options.type === 'danger' ? 'bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 shadow-rose-500/10' :
                                        options.type === 'warning' ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-amber-500/10' :
                                        'bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 shadow-indigo-500/10'
                                    } shadow-lg`}
                                >
                                    {options.confirmText || 'Confirm'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </ConfirmContext.Provider>
    );
};

export const useConfirm = () => {
    const context = useContext(ConfirmContext);
    if (!context) {
        throw new Error('useConfirm must be used within a ConfirmProvider');
    }
    return context;
};
