// src/app/privacy/page.tsx
import { Metadata } from 'next';

import { StaticPageLayout } from '@/components/layout/StaticPageLayout';

export const metadata: Metadata = {
  title: 'Privacy Policy | ShopSeeMe',
  description: 'Read how ShopSeeMe collects, uses, and protects your personal information.',
};

export default async function PrivacyPage() {
  return (
    <StaticPageLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="font-display font-black text-4xl">Privacy Policy</h1>
        <p className="text-[var(--brand-ink-muted)] mt-2">Last updated: January 1, 2025</p>
      </div>

      {[
        {
          title: '1. Information We Collect',
          body: `We collect information you provide directly, including your name, email address, phone number, delivery address, and payment information when you create an account or place an order. We also automatically collect device information, IP address, browser type, and browsing behavior on our platform to improve your experience.`,
        },
        {
          title: '2. How We Use Your Information',
          body: `We use your information to process and fulfill orders, send order confirmations and shipping updates, provide customer support, personalize your shopping experience, send promotional emails (with your consent), detect and prevent fraud, and improve our platform.`,
        },
        {
          title: '3. Sharing Your Information',
          body: `We do not sell your personal information. We share your data only with service providers who help us operate our platform (delivery partners, payment processors, email services). All third-party providers are bound by strict data protection agreements.`,
        },
        {
          title: '4. Payment Security',
          body: `We use SSLCommerz for payment processing. We do not store your credit/debit card details on our servers. All payment data is encrypted using industry-standard SSL/TLS protocols. Your financial information is transmitted directly to PCI-compliant payment processors.`,
        },
        {
          title: '5. Cookies',
          body: `We use cookies and similar tracking technologies to maintain your session, remember your preferences, analyze site traffic, and improve our services. You can control cookie settings through your browser, but disabling cookies may affect functionality.`,
        },
        {
          title: '6. Data Retention',
          body: `We retain your personal data as long as your account is active or as needed to provide services. You can request deletion of your account and associated data at any time by contacting us. We may retain certain data for legal compliance and fraud prevention purposes.`,
        },
        {
          title: '7. Your Rights',
          body: `You have the right to access, correct, or delete your personal data. You may also opt out of marketing communications at any time. To exercise these rights, contact us at privacy@shopsee.me or through our support channels.`,
        },
        {
          title: '8. Contact Us',
          body: `For privacy questions or concerns, contact us at: privacy@shopsee.me | ShopSeeMe, Dhaka, Bangladesh`,
        },
      ].map(section => (
        <div key={section.title} className="space-y-2">
          <h2 className="font-bold text-lg">{section.title}</h2>
          <p className="text-[var(--brand-ink-muted)] leading-relaxed text-sm">{section.body}</p>
        </div>
      ))}
    </div>
    </StaticPageLayout>
  );
}
