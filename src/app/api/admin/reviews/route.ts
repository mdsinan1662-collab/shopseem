// src/app/api/admin/reviews/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

async function requireAdmin(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  return ['admin', 'super_admin'].includes(p?.role ?? '') ? user : null;
}

export async function GET(req: NextRequest) {
  if (!await requireAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const admin  = createAdminClient();
  const url    = new URL(req.url);
  const filter = url.searchParams.get('filter') ?? 'pending';

  let query = admin.from('reviews').select(`
    id, rating, title, body, is_verified, is_approved, media_urls, created_at,
    reviewer:profiles(full_name, avatar_url),
    product:products(name_en, slug)
  `).order('created_at', { ascending: false });

  if (filter === 'pending')  query = query.eq('is_approved', false);
  if (filter === 'approved') query = query.eq('is_approved', true);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}
