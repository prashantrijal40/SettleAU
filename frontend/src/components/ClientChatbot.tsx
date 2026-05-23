"use client";
import dynamic from 'next/dynamic';

import { usePathname } from 'next/navigation';

const Chatbot = dynamic(() => import('./Chatbot'), {
  ssr: false,
});

export default function ClientChatbot() {
  const pathname = usePathname();
  if (pathname?.startsWith('/chat') || pathname?.startsWith('/messages')) {
    return null;
  }
  return <Chatbot />;
}
