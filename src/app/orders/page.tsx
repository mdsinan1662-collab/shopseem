// src/app/orders/page.tsx
import { redirect } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { AccountDashboard } from '@/components/account/AccountDashboard';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export const metadata = { title: 'My Orders' };

export default async function OrdersPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login?redirect=/orders');

  const { data: profile } = await createAdminClient()
    .from('profiles').select('*').eq('id', user.id).single();

  return (
    <>
      <Navbar user={user} />
      <AccountDashboard
        user={{ id: user.id, email: user.email! }}
        profile={profile}
        lang="en"
      />
    </>
  );
}
