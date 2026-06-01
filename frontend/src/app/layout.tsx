import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from 'next/script';
import "./globals.css";
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { ToastProvider } from '../context/ToastContext';
import { ConfirmProvider } from '../context/ConfirmContext';
import ClientPostButton from '../components/ClientPostButton';
import ClientChatbot from '../components/ClientChatbot';
import SWRProvider from '../components/swr-provider';
import ThemeScript from '../components/ThemeScript';
import SuppressExtensionErrors from '../components/SuppressExtensionErrors';
import { BackNavigationTracker } from '../components/BackNavigation';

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

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://settleau.com";
const SITE_DESCRIPTION =
  "Australia's trusted platform for finding jobs and rooms. Connect with opportunities near you.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SettleAU™ — Jobs & Rooms",
    template: "%s · SettleAU",
  },
  description: SITE_DESCRIPTION,
  applicationName: "SettleAU",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SettleAU",
  },
  // Rich link previews (Open Graph) — drives the premium card when the site is
  // shared on WhatsApp, Messenger, iMessage, Facebook, LinkedIn, Slack, etc.
  // The image is supplied by app/opengraph-image.tsx (a branded 1200×630 card).
  openGraph: {
    type: "website",
    siteName: "SettleAU",
    title: "SettleAU™ — Jobs & Rooms",
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    locale: "en_AU",
  },
  twitter: {
    card: "summary_large_image",
    title: "SettleAU™ — Jobs & Rooms",
    description: SITE_DESCRIPTION,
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
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col bg-gray-50 dark:bg-slate-950">
        <SuppressExtensionErrors />
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9923647366770519"
          crossOrigin="anonymous"
          strategy="lazyOnload"
        />
        <BackNavigationTracker />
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
        <ClientPostButton />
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
