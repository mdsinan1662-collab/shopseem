// src/app/account/page.tsx
import { redirect } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { AccountDashboard } from '@/components/account/AccountDashboard';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export const metadata = { title: 'My Account' };

export default async function AccountPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login?redirect=/account');

  const admin = createAdminClient();
  let { data: profile } = await admin
    .from('profiles').select('*').eq('id', user.id).single();

  // Create profile if missing (first login)
  if (!profile) {
    const { data: newProfile } = await admin.from('profiles').insert({
      id: user.id,
      full_name: user.user_metadata?.full_name ?? null,
      avatar_url: user.user_metadata?.avatar_url ?? null,
    }).select().single();
    profile = newProfile;
  }

  return (
    <>
      <Navbar user={user} />
      <AccountDashboard
        user={{ id: user.id, email: user.email! }}
        profile={profile!}
        lang="en"
      />
    </>
  );
}
