// ============================================================
// src/app/page.tsx — Home Page
// ============================================================
import { Metadata } from 'next';
import { Navbar } from '@/components/layout/Navbar';
import HomePage from '@/components/layout/HomePage';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'ShopSeeMe — Fashion for Bangladesh',
  description: 'Discover premium clothing with fast delivery across Bangladesh. Shop ethnic wear, western fashion, and more.',
};

export const revalidate = 60; // ISR - revalidate every 60s

export default async function Home() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <>
      <Navbar user={user} />
      <HomePage />
    </>
  );
}
