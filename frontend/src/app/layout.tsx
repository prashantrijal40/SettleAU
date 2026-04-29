import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PlusCircle } from 'lucide-react';
import "./globals.css";
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SettleAU™ — Jobs & Rooms Marketplace",
  description: "SettleAU™ — Australia's trusted marketplace for finding jobs and rooms. Connect with opportunities near you.",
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
    >
      <body className="min-h-full flex flex-col bg-gray-50">
        <Navbar />
        <div className="flex-1">
          {children}
        </div>
        <Footer />
        <a href="/post" className="fixed bottom-8 right-8 bg-indigo-600 hover:bg-indigo-700 text-white p-4 rounded-full shadow-2xl hover:shadow-indigo-500/50 transition-all duration-300 hover:scale-110 flex items-center justify-center z-50 group">
          <PlusCircle className="w-8 h-8" />
          <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs group-hover:ml-3 transition-all duration-300 font-bold text-lg">
            Post Ad
          </span>
        </a>
      </body>
    </html>
  );
}
