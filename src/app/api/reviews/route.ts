// src/app/api/reviews/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const admin = createAdminClient();
  const url = new URL(req.url);
  const product_id = url.searchParams.get('product_id');
  const page = parseInt(url.searchParams.get('page') || '1');
  const per_page = parseInt(url.searchParams.get('per_page') || '10');
  const sort = url.searchParams.get('sort') || 'newest';

  if (!product_id) return NextResponse.json({ error: 'product_id required' }, { status: 400 });

  let query = admin.from('reviews')
    .select(`
      id, rating, title, body, is_verified, helpful_count, media_urls, created_at,
      reviewer:profiles(full_name, avatar_url)
    `, { count: 'exact' })
    .eq('product_id', product_id)
    .eq('is_approved', true)
    .range((page - 1) * per_page, page * per_page - 1);

  switch (sort) {
    case 'highest': query = query.order('rating', { ascending: false }); break;
    case 'lowest':  query = query.order('rating', { ascending: true });  break;
    case 'helpful': query = query.order('helpful_count', { ascending: false }); break;
    default:        query = query.order('created_at', { ascending: false });
  }

  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Rating distribution
  const { data: dist } = await admin
    .from('reviews')
    .select('rating')
    .eq('product_id', product_id)
    .eq('is_approved', true);

  const distribution = [5, 4, 3, 2, 1].map(r => ({
    rating: r,
    count: dist?.filter(d => d.rating === r).length ?? 0,
  }));

  return NextResponse.json({
    data,
    total: count ?? 0,
    page,
    per_page,
    distribution,
  });
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const admin = createAdminClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Login required to review' }, { status: 401 });

    const body = await req.json();
    const { product_id, order_item_id, rating, title, body: reviewBody, media_urls } = body;

    if (!product_id || !rating) {
      return NextResponse.json({ error: 'product_id and rating are required' }, { status: 400 });
    }
    if (rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
    }

    // Check if user has purchased (for verified badge)
    let is_verified = false;
    if (order_item_id) {
      const { data: orderItem } = await admin
        .from('order_items')
        .select('id, order:orders(user_id, status)')
        .eq('id', order_item_id)
        .single();
      if (orderItem && (orderItem.order as any)?.user_id === user.id && (orderItem.order as any)?.status === 'delivered') {
        is_verified = true;
      }
    }

    const { data, error } = await admin.from('reviews').upsert({
      product_id,
      user_id: user.id,
      order_item_id: order_item_id ?? null,
      rating,
      title: title?.slice(0, 200),
      body: reviewBody?.slice(0, 2000),
      is_verified,
      is_approved: false, // requires admin approval
      media_urls: media_urls ?? [],
    }, { onConflict: 'user_id,product_id' }).select().single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({
      data,
      message: 'Review submitted and pending approval. Thank you!',
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
