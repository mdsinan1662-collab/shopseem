// src/app/api/products/bulk/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

async function requireAdmin(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  return ['admin', 'super_admin'].includes(p?.role ?? '') ? user : null;
}

// PATCH /api/products/bulk — bulk update fields
export async function PATCH(req: NextRequest) {
  const user = await requireAdmin(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { ids, updates } = await req.json();
  if (!Array.isArray(ids) || !ids.length || !updates) {
    return NextResponse.json({ error: 'ids array and updates object required' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('products')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .in('id', ids)
    .select('id');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data, updated: data?.length ?? 0 });
}

// DELETE /api/products/bulk — bulk archive
export async function DELETE(req: NextRequest) {
  const user = await requireAdmin(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { ids } = await req.json();
  if (!Array.isArray(ids) || !ids.length) {
    return NextResponse.json({ error: 'ids array required' }, { status: 400 });
  }

  const admin = createAdminClient();
  await admin.from('products')
    .update({ is_archived: true, is_active: false, updated_at: new Date().toISOString() })
    .in('id', ids);

  return NextResponse.json({ message: `${ids.length} products archived` });
}
