import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Privacy Policy | SettleAU™',
    description: 'SettleAU™ Privacy Policy — how we collect, use, and protect your data.',
};

export default function PrivacyPage() {
    return (
        <main className="min-h-screen bg-gray-50 dark:bg-slate-950">
            <section className="bg-gradient-to-br from-gray-900 to-gray-800 text-white py-12 md:py-20 px-6">
                <div className="max-w-4xl mx-auto text-center">
                    <p className="text-indigo-400 font-bold text-xs md:text-sm uppercase tracking-widest mb-4">Legal</p>
                    <h1 className="text-3xl md:text-5xl font-black mb-4 tracking-tight">Privacy Policy</h1>
                    <p className="text-gray-400 dark:text-slate-500 font-medium text-xs md:text-sm">Last updated: April 30, 2026</p>
                </div>
            </section>
            <section className="max-w-4xl mx-auto px-4 md:px-6 py-10 md:py-16">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-6 md:p-14 space-y-6 md:space-y-8">
                    <div>
                        <h2 className="text-xl md:text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">1. Information We Collect</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed mb-3">At SettleAU™ Digital, we collect information to provide better services:</p>
                        <ul className="list-disc pl-6 text-gray-600 dark:text-slate-300 space-y-2">
                            <li><strong>Account Info:</strong> Email address, display name, and location.</li>
                            <li><strong>Listing Data:</strong> Titles, descriptions, images, and locations of your posts.</li>
                            <li><strong>Usage Data:</strong> Pages visited, search queries, and features used.</li>
                            <li><strong>Location Data:</strong> With consent, approximate geolocation for nearby listings.</li>
                            <li><strong>Social Login:</strong> Email and name from Google or Facebook if used.</li>
                        </ul>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">2. How We Use Your Information</h2>
                        <ul className="list-disc pl-6 text-gray-600 dark:text-slate-300 space-y-2">
                            <li>To operate and improve the SettleAU™ marketplace</li>
                            <li>To personalise your experience with relevant listings</li>
                            <li>To facilitate user communication (messaging, applications)</li>
                            <li>To send important service notifications</li>
                            <li>To detect and prevent fraud or abuse</li>
                        </ul>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">3. Information Sharing</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed">We do <strong>not</strong> sell your personal information. We may share data with trusted service providers for hosting and analytics, or when required by law.</p>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">4. Data Security</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed">We use HTTPS, secure password hashing, and JWT authentication tokens. No method is 100% secure, but we follow industry-standard practices.</p>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">5. Your Rights</h2>
                        <ul className="list-disc pl-6 text-gray-600 dark:text-slate-300 space-y-2">
                            <li>Access the personal information we hold about you</li>
                            <li>Request correction of inaccurate information</li>
                            <li>Request deletion of your account and data</li>
                            <li>Opt out of non-essential communications</li>
                        </ul>
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-100 mb-3">6. Contact Us</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed">Questions? Email us at <a href="mailto:hello@settleau.com" className="text-indigo-600 font-semibold hover:text-indigo-800">hello@settleau.com</a> or visit our <a href="/contact" className="text-indigo-600 font-semibold hover:text-indigo-800">Contact page</a>.</p>
                    </div>
                </div>
            </section>
        </main>
    );
}
