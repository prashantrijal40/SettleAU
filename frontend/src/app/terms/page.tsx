import type { Metadata } from 'next';
import TermsContent from './TermsContent';

export const metadata: Metadata = {
    title: 'Terms of Service | SettleAU™',
    description: 'SettleAU™ Terms of Service — the rules and guidelines for using our marketplace.',
};

export default function TermsPage() {
    return <TermsContent />;
}
