import type { Metadata } from 'next';
import PrivacyContent from './PrivacyContent';

export const metadata: Metadata = {
    title: 'Privacy Policy | SettleAU™',
    description: 'SettleAU™ Privacy Policy — how we collect, use, and protect your data.',
};

export default function PrivacyPage() {
    return <PrivacyContent />;
}
