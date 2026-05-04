// src/components/layout/StaticPageLayout.tsx
import { Navbar } from './Navbar';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function StaticPageLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <>
      <Navbar user={user} />
      <div className="min-h-screen bg-[var(--brand-bg)]">{children}</div>
    </>
  );
}
