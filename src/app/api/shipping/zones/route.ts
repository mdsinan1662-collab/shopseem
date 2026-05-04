// src/app/api/shipping/zones/route.ts
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export async function GET() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('delivery_zones')
    .select('*')
    .eq('is_active', true)
    .order('base_fee', { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, { headers: { 'Cache-Control': 'public, s-maxage=3600' } });
}
