import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PlusCircle } from 'lucide-react';
import Script from 'next/script';
import "./globals.css";
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { ToastProvider } from '../context/ToastContext';
import { ConfirmProvider } from '../context/ConfirmContext';
import ClientChatbot from '../components/ClientChatbot';
import SWRProvider from '../components/swr-provider';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#4f46e5",
};

export const metadata: Metadata = {
  title: "SettleAU™ — Jobs & Rooms",
  description: "SettleAU™ — Australia's trusted platform for finding jobs and rooms. Connect with opportunities near you.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SettleAU",
  },
  other: {
    "google-adsense-account": "ca-pub-9923647366770519",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head />
      <body className="min-h-full flex flex-col bg-gray-50 dark:bg-slate-950">
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var isDark = stored === 'dark' || (!stored && prefersDark);
                  if (isDark) document.documentElement.classList.add('dark');
                } catch (e) {}
              })();
            `,
          }}
        />
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9923647366770519"
          crossOrigin="anonymous"
          strategy="lazyOnload"
        />
        <ToastProvider>
          <ConfirmProvider>
            <SWRProvider>
              <Navbar />
              <div className="flex-1">
                {children}
              </div>
            </SWRProvider>
          </ConfirmProvider>
        </ToastProvider>
        <div id="global-footer">
          <Footer />
        </div>
        <a id="global-post-button" href="/post" className="fixed bottom-8 right-8 bg-gradient-to-tr from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white p-4 rounded-full shadow-xl shadow-indigo-500/20 hover:shadow-indigo-500/40 transition-all duration-300 hover:scale-110 flex items-center justify-center z-[999] group">
          <PlusCircle className="w-8 h-8" />
          <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs group-hover:ml-3 transition-all duration-300 font-bold text-lg">
            Post Ad
          </span>
        </a>
        <ClientChatbot />
        <Script
          id="service-worker-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(function(registration) {
                    console.log('ServiceWorker registration successful with scope: ', registration.scope);
                  }, function(err) {
                    console.log('ServiceWorker registration failed: ', err);
                  });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
