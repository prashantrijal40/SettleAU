import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="bg-white rounded-3xl shadow-xl p-8 md:p-12 border border-gray-100">
          <h1 className="text-4xl font-black text-gray-900 mb-8">Terms of Service</h1>
          <p className="text-gray-500 mb-8 font-medium">Last Updated: May 3, 2026</p>
          
          <div className="prose prose-indigo max-w-none text-gray-600 space-y-8">
            <section>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">1. Acceptance of Terms</h2>
              <p>By accessing or using SettleAU, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">2. Description of Service</h2>
              <p>SettleAU is a marketplace platform that allows users to post and search for job listings and room rentals in Australia.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">3. User Conduct</h2>
              <p>You agree not to use the service for any unlawful purpose or in any way that interrupts, damages, or impairs the service.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">4. Content Ownership</h2>
              <p>You retain ownership of the content you post on SettleAU, but you grant us a license to use, display, and distribute that content on our platform.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">5. Limitation of Liability</h2>
              <p>SettleAU is provided "as is" and we are not liable for any damages resulting from your use of the service or any transactions made through the platform.</p>
            </section>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
