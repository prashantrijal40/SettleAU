import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Help & Support | SettleAU™',
    description: 'Find answers to frequently asked questions about SettleAU™, managing your account, posting listings, and staying safe.',
};

export default function HelpLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
