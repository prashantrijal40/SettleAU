import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Terms of Service | SettleAU™',
    description: 'SettleAU™ Terms of Service — the rules and guidelines for using our marketplace.',
};

export default function TermsPage() {
    return (
        <main className="min-h-screen bg-gray-50 dark:bg-slate-950">
            <section className="bg-gradient-to-br from-gray-900 to-gray-800 text-white py-12 md:py-20 px-6">
                <div className="max-w-4xl mx-auto text-center">
                    <p className="text-emerald-400 font-bold text-xs md:text-sm uppercase tracking-widest mb-4">Legal</p>
                    <h1 className="text-3xl md:text-5xl font-black mb-4 tracking-tight">Terms of Service</h1>
                    <p className="text-gray-400 dark:text-slate-500 font-medium text-xs md:text-sm">Last updated: April 30, 2026</p>
                </div>
            </section>
            <section className="max-w-4xl mx-auto px-4 md:px-6 py-10 md:py-16">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6 md:p-14 space-y-6 md:space-y-8">
                    <div>
                        <h2 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">1. Acceptance of Terms</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed">By accessing or using SettleAU™ (&quot;the Platform&quot;), you agree to be bound by these Terms of Service. If you do not agree, please do not use the Platform.</p>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">2. User Accounts</h2>
                        <ul className="list-disc pl-6 text-gray-600 dark:text-slate-300 space-y-2">
                            <li>You must provide accurate and complete information when creating an account.</li>
                            <li>You are responsible for maintaining the confidentiality of your credentials.</li>
                            <li>You must be at least 18 years of age to use SettleAU™.</li>
                            <li>One person may not maintain more than one account.</li>
                        </ul>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">3. Listing Guidelines</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed mb-3">When posting listings on SettleAU™, you agree to:</p>
                        <ul className="list-disc pl-6 text-gray-600 dark:text-slate-300 space-y-2">
                            <li>Provide truthful and accurate information about jobs and rooms</li>
                            <li>Not post discriminatory, misleading, or illegal content</li>
                            <li>Not use the platform for spam, scams, or fraudulent activity</li>
                            <li>Comply with all applicable Australian laws and regulations</li>
                        </ul>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">4. Intellectual Property</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed">The SettleAU™ name, logo, and all related branding are trademarks of SettleAU™ Digital. Content you post remains yours, but you grant us a licence to display it on the platform.</p>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">5. Limitation of Liability</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed">SettleAU™ provides a platform for connecting users. We do not guarantee the accuracy of listings, the conduct of users, or the outcome of any transactions. Use the platform at your own risk.</p>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">6. Account Termination</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed">We reserve the right to suspend or terminate accounts that violate these terms, engage in fraudulent activity, or abuse the platform in any way.</p>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">7. Governing Law</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed">These terms are governed by the laws of the Northern Territory, Australia. Any disputes shall be resolved in the courts of the Northern Territory.</p>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">8. Contact</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed">For questions about these Terms, contact us at <a href="mailto:hello@settleau.com" className="text-indigo-600 font-semibold hover:text-indigo-800">hello@settleau.com</a>.</p>
                    </div>
                </div>
            </section>
        </main>
    );
}
