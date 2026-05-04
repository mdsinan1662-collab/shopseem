// src/app/products/page.tsx
import { Metadata } from 'next';
import { Suspense } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import ProductListingPage from '@/components/product/ProductListingPage';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'All Products',
  description: 'Browse our complete collection of clothing for men, women and kids with fast delivery across Bangladesh.',
};

export default async function ProductsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <>
      <Navbar user={user} />
      <Suspense fallback={<div className="min-h-screen bg-[var(--brand-bg)]" />}>
        <ProductListingPage />
      </Suspense>
    </>
  );
}
