"use client";
import { useEffect, useState } from 'react';
import { Sun, Moon, Sparkles } from 'lucide-react';

export default function ThemeToggle({ variant = 'icon' }: { variant?: 'icon' | 'pill' }) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
    setMounted(true);
  }, []);

  const toggle = () => {
    const next = !isDark;
    setIsDark(next);
    
    // Add a subtle click feedback animation to the document root
    document.body.style.transition = 'background-color 0.5s ease';
    
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  if (!mounted) {
    return <div className={variant === 'pill' ? 'w-[72px] h-9' : 'w-10 h-10'} aria-hidden />;
  }

  if (variant === 'pill') {
    return (
      <button
        onClick={toggle}
        className="relative flex items-center justify-between w-[72px] h-9 px-1.5 rounded-full bg-gray-200/80 dark:bg-slate-800/80 hover:bg-gray-200 dark:hover:bg-slate-800 transition-colors duration-300 shadow-inner group overflow-hidden border border-transparent dark:border-slate-700/50"
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {/* Glow effect on hover */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 dark:from-indigo-400/10 dark:to-purple-400/10 rounded-full" />
        
        {/* Sun Background Icon */}
        <div className={`flex items-center justify-center w-6 h-6 transition-all duration-500 z-0 ${isDark ? 'opacity-30 scale-90' : 'opacity-100 scale-100'}`}>
            <Sun className="w-3.5 h-3.5 text-amber-500" />
        </div>
        
        {/* Moon Background Icon */}
        <div className={`flex items-center justify-center w-6 h-6 transition-all duration-500 z-0 ${isDark ? 'opacity-100 scale-100' : 'opacity-30 scale-90'}`}>
            <Moon className="w-3.5 h-3.5 text-indigo-400" />
        </div>
        
        {/* Sliding Thumb */}
        <div className={`absolute left-1 top-1 bottom-1 w-7 rounded-full bg-white dark:bg-slate-900 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.15)] dark:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.5)] flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] z-10 ${
            isDark ? 'translate-x-[36px]' : 'translate-x-0'
        }`}>
            <div className="relative w-full h-full flex items-center justify-center">
                <Sun className={`absolute w-3.5 h-3.5 text-amber-500 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    isDark ? 'opacity-0 scale-50 -rotate-90' : 'opacity-100 scale-100 rotate-0'
                }`} />
                <Moon className={`absolute w-3 h-3 text-indigo-300 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    isDark ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 rotate-90'
                }`} />
            </div>
        </div>
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      className="relative p-2.5 rounded-full text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:text-slate-400 dark:hover:text-indigo-300 dark:hover:bg-indigo-500/10 transition-colors group overflow-hidden"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <div className="relative w-5 h-5 flex items-center justify-center">
        {/* Sun - Rotates out and shrinks in dark mode */}
        <Sun className={`absolute inset-0 w-5 h-5 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          isDark ? 'opacity-0 scale-50 -rotate-[120deg]' : 'opacity-100 scale-100 rotate-0'
        }`} />
        
        {/* Moon - Rotates in and grows in dark mode */}
        <Moon className={`absolute inset-0 w-5 h-5 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          isDark ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 rotate-[120deg]'
        }`} />
        
        {/* Decorative sparkles for dark mode */}
        <Sparkles className={`absolute -top-1 -right-1 w-2.5 h-2.5 text-amber-300 transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          isDark ? 'opacity-100 scale-100 rotate-12 delay-100' : 'opacity-0 scale-0 -rotate-45'
        }`} />
      </div>
    </button>
  );
}
