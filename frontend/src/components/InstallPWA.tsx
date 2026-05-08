"use client";
import { useState, useEffect } from 'react';
import { Smartphone, X } from 'lucide-react';

export default function InstallPWA() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
      // Update UI notify the user they can install the PWA
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstallable(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    
    // Show the install prompt
    deferredPrompt.prompt();
    
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to the install prompt: ${outcome}`);
    
    // We've used the prompt, and can't use it again, throw it away
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  if (!isInstallable) return null;

  return (
    <div className="flex items-center group animate-in fade-in slide-in-from-right-4 duration-500">
      <button
        onClick={handleInstallClick}
        className="flex items-center gap-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-5 py-2.5 rounded-full font-black text-xs uppercase tracking-wider hover:from-indigo-700 hover:to-indigo-800 transition-all shadow-[0_4px_15px_rgba(79,70,229,0.3)] hover:shadow-[0_6px_20px_rgba(79,70,229,0.4)] active:scale-95 flex-shrink-0"
        title="Install SettleAU as an App"
      >
        <Smartphone className="w-4 h-4 animate-bounce" />
        <span>Install App</span>
      </button>
      <button 
        onClick={() => setIsInstallable(false)}
        className="ml-2 p-2 text-gray-400 dark:text-slate-500 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all md:hidden"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
