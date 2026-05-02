import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="bg-white rounded-3xl shadow-xl p-8 md:p-12 border border-gray-100">
          <h1 className="text-4xl font-black text-gray-900 mb-8">Privacy Policy</h1>
          <p className="text-gray-500 mb-8 font-medium">Last Updated: May 3, 2026</p>
          
          <div className="prose prose-indigo max-w-none text-gray-600 space-y-8">
            <section>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">1. Information We Collect</h2>
              <p>We collect information you provide directly to us when you create an account, post a listing, or communicate with other users. This includes your name, email address, phone number, and any other information you choose to provide.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">2. How We Use Your Information</h2>
              <p>We use the information we collect to provide, maintain, and improve our services, to process transactions, and to send you technical notices, updates, and support messages.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">3. Information Sharing</h2>
              <p>We do not share your personal information with third parties except as described in this policy, such as with your consent or to comply with legal obligations.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">4. Third-Party Services</h2>
              <p>We use third-party services like Google and Facebook for authentication. These services may collect information as governed by their own privacy policies.</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">5. Contact Us</h2>
              <p>If you have any questions about this Privacy Policy, please contact us at support@settleau.com.</p>
            </section>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
