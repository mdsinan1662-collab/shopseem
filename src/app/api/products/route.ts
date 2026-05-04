// src/app/api/products/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server';
import type { SearchParams } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const url = new URL(req.url);
    
    const params: SearchParams = {
      q: url.searchParams.get('q') || undefined,
      category: url.searchParams.get('category') || undefined,
      min_price: url.searchParams.get('min_price') ? Number(url.searchParams.get('min_price')) : undefined,
      max_price: url.searchParams.get('max_price') ? Number(url.searchParams.get('max_price')) : undefined,
      size: url.searchParams.getAll('size'),
      color: url.searchParams.getAll('color'),
      brand: url.searchParams.get('brand') || undefined,
      badge: url.searchParams.get('badge') as any || undefined,
      sort: (url.searchParams.get('sort') as any) || 'relevance',
      page: parseInt(url.searchParams.get('page') || '1'),
      per_page: Math.min(parseInt(url.searchParams.get('per_page') || '24'), 100),
    };

    let query = supabase
      .from('products')
      .select(`
        id, name_en, name_bn, slug, base_price, sale_price, dynamic_price,
        badges, avg_rating, review_count, total_sold, view_count, is_featured,
        brand, currency,
        category:categories(id, name_en, slug),
        media:product_media(url, is_primary, type, alt_text),
        variants:product_variants(
          id, sku, size, color, color_hex, price_offset,
          inventory:inventory(quantity, reserved)
        )
      `, { count: 'exact' })
      .eq('is_active', true)
      .eq('is_archived', false);

    // Full-text search
    if (params.q) {
      query = query.textSearch('search_vector', params.q, { 
        type: 'websearch',
        config: 'english',
      });
    }

    // Category filter (by slug or id)
    if (params.category) {
      const { data: cat } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', params.category)
        .single();
      
      if (cat) {
        // Get all sub-category IDs
        const { data: allCats } = await supabase
          .from('categories')
          .select('id')
          .or(`id.eq.${cat.id},parent_id.eq.${cat.id}`);
        
        const catIds = allCats?.map(c => c.id) ?? [cat.id];
        query = query.in('category_id', catIds);
      }
    }

    // Price range
    if (params.min_price !== undefined) {
      query = query.gte('base_price', params.min_price);
    }
    if (params.max_price !== undefined) {
      query = query.lte('base_price', params.max_price);
    }

    // Badge filter
    if (params.badge) {
      query = query.contains('badges', [params.badge]);
    }

    // Brand filter
    if (params.brand) {
      query = query.ilike('brand', `%${params.brand}%`);
    }

    // Sorting
    switch (params.sort) {
      case 'price_asc':
        query = query.order('base_price', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('base_price', { ascending: false });
        break;
      case 'newest':
        query = query.order('created_at', { ascending: false });
        break;
      case 'popular':
        query = query.order('total_sold', { ascending: false });
        break;
      case 'rating':
        query = query.order('avg_rating', { ascending: false });
        break;
      default: // relevance
        if (params.q) {
          // FTS handles relevance
        } else {
          query = query.order('is_featured', { ascending: false })
                       .order('total_sold', { ascending: false });
        }
    }

    // Pagination
    const from = ((params.page ?? 1) - 1) * (params.per_page ?? 24);
    const to = from + (params.per_page ?? 24) - 1;
    query = query.range(from, to);

    const { data: products, error, count } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Post-process: filter by size/color from variants
    let filtered = products ?? [];
    if (params.size && params.size.length > 0) {
      filtered = filtered.filter(p =>
        (p.variants as any[])?.some(v =>
          params.size!.includes(v.size?.toLowerCase())
        )
      );
    }
    if (params.color && params.color.length > 0) {
      filtered = filtered.filter(p =>
        (p.variants as any[])?.some(v =>
          params.color!.includes(v.color?.toLowerCase())
        )
      );
    }

    // Increment view count (background, non-blocking)
    if (params.q && products && products.length > 0) {
      supabase.from('search_queries').insert({
        query: params.q,
        results_count: count ?? 0,
      }).then(() => {});
    }

    return NextResponse.json({
      data: filtered,
      total: count ?? 0,
      page: params.page,
      per_page: params.per_page,
      total_pages: Math.ceil((count ?? 0) / (params.per_page ?? 24)),
    }, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (error) {
    console.error('Products list error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/products — Create product (admin only)
export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const admin = createAdminClient();
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
    
    if (!['admin', 'super_admin'].includes(profile?.role ?? '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    
    // Generate slug if not provided
    if (!body.slug) {
      body.slug = body.name_en
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      
      // Ensure uniqueness
      const { data: existing } = await admin
        .from('products')
        .select('id')
        .eq('slug', body.slug);
      
      if (existing && existing.length > 0) {
        body.slug = `${body.slug}-${Date.now()}`;
      }
    }

    const { data: product, error } = await admin
      .from('products')
      .insert(body)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ data: product }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
