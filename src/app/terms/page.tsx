// src/app/terms/page.tsx
import { Metadata } from 'next';

import { StaticPageLayout } from '@/components/layout/StaticPageLayout';

export const metadata: Metadata = {
  title: 'Terms of Service | ShopSeeMe',
  description: 'Read the terms and conditions for using ShopSeeMe.',
};

export default async function TermsPage() {
  return (
    <StaticPageLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="font-display font-black text-4xl">Terms of Service</h1>
        <p className="text-[var(--brand-ink-muted)] mt-2">Last updated: January 1, 2025</p>
      </div>

      <div className="card p-4 bg-amber-50 border-amber-200 text-sm text-amber-800">
        By using ShopSeeMe, you agree to these terms. Please read them carefully.
      </div>

      {[
        {
          title: '1. Acceptance of Terms',
          body: `By accessing or using ShopSeeMe (the "Platform"), you agree to be bound by these Terms of Service. If you do not agree, please do not use our Platform. We may update these terms at any time and will notify you of significant changes.`,
        },
        {
          title: '2. Account Registration',
          body: `You must be at least 18 years old to create an account. You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account. Report unauthorized access immediately to support@shopsee.me.`,
        },
        {
          title: '3. Product Information',
          body: `We strive to display accurate product information, including descriptions, prices, and images. However, we do not guarantee that all information is error-free. We reserve the right to correct errors and update information without prior notice. Colors may vary slightly due to monitor settings.`,
        },
        {
          title: '4. Ordering & Payment',
          body: `By placing an order, you offer to purchase the product at the stated price. We reserve the right to accept or decline any order. Payment must be made in full before order processing. For Cash on Delivery orders, payment is due upon delivery. Prices are in Bangladeshi Taka (BDT) and include applicable VAT.`,
        },
        {
          title: '5. Shipping & Delivery',
          body: `Delivery times are estimates and not guaranteed. We are not responsible for delays caused by courier partners, natural disasters, or other events beyond our control. Risk of loss passes to you upon delivery. Please inspect your order upon receipt.`,
        },
        {
          title: '6. Returns & Refunds',
          body: `You may return eligible items within 30 days of delivery in their original condition with tags attached. Sale items, undergarments, and customized products are not eligible for return. Refunds are processed within 7–10 business days. Please review our Return Policy for full details.`,
        },
        {
          title: '7. Prohibited Activities',
          body: `You may not: use the Platform for fraudulent purposes; submit fake or multiple COD orders with no intention to pay; post false or misleading reviews; scrape, crawl, or harvest data from the Platform; attempt to gain unauthorized access to our systems; or use the Platform in any way that violates applicable laws.`,
        },
        {
          title: '8. Intellectual Property',
          body: `All content on ShopSeeMe, including logos, images, text, and software, is owned by ShopSeeMe or its licensors. You may not reproduce, distribute, or create derivative works without written permission.`,
        },
        {
          title: '9. Limitation of Liability',
          body: `ShopSeeMe shall not be liable for indirect, incidental, or consequential damages arising from use of the Platform. Our total liability shall not exceed the amount paid for the specific order giving rise to the claim.`,
        },
        {
          title: '10. Governing Law',
          body: `These terms are governed by the laws of Bangladesh. Any disputes shall be resolved in the courts of Dhaka, Bangladesh.`,
        },
        {
          title: '11. Contact',
          body: `For questions about these terms: legal@shopsee.me | ShopSeeMe, Dhaka, Bangladesh`,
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
