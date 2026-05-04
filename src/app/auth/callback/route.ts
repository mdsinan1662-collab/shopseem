// src/app/auth/callback/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code     = requestUrl.searchParams.get('code');
  const redirect = requestUrl.searchParams.get('redirect') ?? '/account';
  const type     = requestUrl.searchParams.get('type');

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const admin = createAdminClient();

      // Upsert profile on first sign-in
      await admin.from('profiles').upsert({
        id: data.user.id,
        full_name:  data.user.user_metadata?.full_name  ?? data.user.email?.split('@')[0],
        avatar_url: data.user.user_metadata?.avatar_url ?? null,
        last_login_at: new Date().toISOString(),
      }, { onConflict: 'id', ignoreDuplicates: false });

      if (type === 'recovery') {
        return NextResponse.redirect(new URL('/auth/reset-password', request.url));
      }

      return NextResponse.redirect(new URL(redirect, request.url));
    }
  }

  return NextResponse.redirect(new URL('/auth/login?error=auth_failed', request.url));
}
