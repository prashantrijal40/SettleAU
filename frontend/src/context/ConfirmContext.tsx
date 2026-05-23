"use client";
import React, { createContext, useContext, useState, useCallback } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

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
                        className="absolute inset-0 bg-slate-900/60 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
                        onClick={handleCancel}
                    ></div>
                    <div className="relative bg-white dark:bg-slate-900 rounded-2xl md:rounded-3xl shadow-2xl border border-gray-100 dark:border-slate-800 w-full max-w-md p-6 md:p-8 animate-in zoom-in-95 fade-in duration-200">
                        <div className="flex flex-col items-center text-center">
                            <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-5 ${
                                options.type === 'danger' ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400' :
                                options.type === 'warning' ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' :
                                'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400'
                            }`}>
                                {options.type === 'danger' ? <AlertTriangle className="w-7 h-7" /> : 
                                 options.type === 'warning' ? <AlertTriangle className="w-7 h-7" /> : 
                                 <CheckCircle2 className="w-7 h-7" />}
                            </div>
                            
                            <h3 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 mb-2">
                                {options.title}
                            </h3>
                            <p className="text-gray-500 dark:text-slate-400 mb-8 leading-relaxed text-sm md:text-base">
                                {options.message}
                            </p>
                            
                            <div className="flex gap-3 w-full">
                                <button
                                    onClick={handleCancel}
                                    className="flex-1 px-5 py-3 rounded-xl font-bold text-gray-700 dark:text-slate-200 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
                                >
                                    {options.cancelText || 'Cancel'}
                                </button>
                                <button
                                    onClick={handleConfirm}
                                    className={`flex-1 px-5 py-3 rounded-xl font-bold text-white transition-colors ${
                                        options.type === 'danger' ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20' :
                                        options.type === 'warning' ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/20' :
                                        'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20'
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
