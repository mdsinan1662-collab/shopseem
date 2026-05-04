// src/app/api/notifications/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const url      = new URL(req.url);
  const unread   = url.searchParams.get('unread') === 'true';
  const page     = parseInt(url.searchParams.get('page') ?? '1');
  const per_page = 20;

  let query = supabase
    .from('notifications')
    .select('*', { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range((page - 1) * per_page, page * per_page - 1);

  if (unread) query = query.eq('is_read', false);

  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data, total: count ?? 0, unread_count: count ?? 0 });
}

// PATCH — mark notifications as read
export async function PATCH(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { ids, mark_all } = await req.json();
  const admin = createAdminClient();

  let query = admin
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id);

  if (!mark_all && Array.isArray(ids) && ids.length > 0) {
    query = query.in('id', ids);
  }

  const { error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ message: 'Marked as read' });
}
