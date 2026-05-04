// src/app/search/page.tsx
import { Metadata } from 'next';
import { Suspense } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import SearchPageClient from '@/components/product/SearchPageClient';

export const metadata: Metadata = {
  title: 'Search Products | ShopSeeMe',
};

export default async function SearchPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <>
      <Navbar user={user} />
      <Suspense fallback={<div className="min-h-screen bg-[var(--brand-bg)]" />}>
        <SearchPageClient />
      </Suspense>
    </>
  );
}
