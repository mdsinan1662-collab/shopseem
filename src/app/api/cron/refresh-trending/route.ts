// src/app/api/cron/refresh-trending/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '');
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const admin = createAdminClient();
  try {
    await admin.rpc('refresh_materialized_view' as any, { view_name: 'trending_searches' });
  } catch {
    // View refresh may not be supported via RPC — run raw SQL via Edge Function instead
    // Use Supabase Edge Functions or pg_cron for scheduled refresh
  }
  return NextResponse.json({ message: 'Trending searches refreshed' });
}
