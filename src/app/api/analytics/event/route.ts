// src/app/api/analytics/event/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const admin = createAdminClient();
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    const body = await req.json();
    const { event, params } = body;

    // Track page views
    if (event === 'view_item' && params?.item_id) {
      await admin.from('page_views').insert({
        user_id:    user?.id ?? null,
        session_id: params.session_id ?? null,
        path:       `/products/${params.item_slug ?? params.item_id}`,
        device:     req.headers.get('user-agent') ?? null,
      });

      // Increment product view count
      await admin.rpc('increment' as any, {
        table_name:  'products',
        column_name: 'view_count',
        row_id:      params.item_id,
      }).catch(() => {
        // Fallback increment
        admin.from('products')
          .select('view_count')
          .eq('id', params.item_id)
          .single()
          .then(({ data }) => {
            if (data) {
              admin.from('products')
                .update({ view_count: data.view_count + 1 })
                .eq('id', params.item_id);
            }
          });
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    // Never fail analytics calls
    return NextResponse.json({ ok: false });
  }
}
