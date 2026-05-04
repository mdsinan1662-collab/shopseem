// src/app/checkout/page.tsx
import { Metadata } from 'next';
import { Suspense } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import CheckoutPage from '@/components/checkout/CheckoutPage';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Checkout' };

export default async function Checkout() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  let profile = null;
  if (user) {
    const { data } = await createAdminClient()
      .from('profiles').select('full_name, phone').eq('id', user.id).single();
    profile = data;
  }

  return (
    <>
      <Navbar user={user} />
      <Suspense fallback={<div className="min-h-screen bg-[var(--brand-bg)] animate-pulse" />}>
        <CheckoutPage user={user ? { ...user, profile } : undefined} />
      </Suspense>
    </>
  );
}
