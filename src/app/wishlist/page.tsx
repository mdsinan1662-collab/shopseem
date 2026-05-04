// src/app/wishlist/page.tsx
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { Navbar } from '@/components/layout/Navbar';
import WishlistClient from './WishlistClient';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'My Wishlist | ShopSeeMe' };

export default async function WishlistPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login?redirect=/wishlist');
  return (
    <>
      <Navbar user={user} />
      <WishlistClient />
    </>
  );
}
