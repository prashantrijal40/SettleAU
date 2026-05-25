"use client";
import { useServerInsertedHTML } from 'next/navigation';

export default function ThemeScript() {
  useServerInsertedHTML(() => (
    <script
      id="theme-init"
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
  ));
  return null;
}
