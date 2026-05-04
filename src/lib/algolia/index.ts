// src/lib/algolia/index.ts
// Algolia search integration — falls back to Supabase FTS if not configured

const ALGOLIA_APP_ID    = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID;
const ALGOLIA_SEARCH_KEY = process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_KEY;
const ALGOLIA_ADMIN_KEY  = process.env.ALGOLIA_ADMIN_KEY;
const INDEX_NAME         = 'shopsee_products';

export const algoliaEnabled =
  Boolean(ALGOLIA_APP_ID) && Boolean(ALGOLIA_SEARCH_KEY);

// ─── Client-side search ────────────────────────────────────────────────────────
export interface AlgoliaHit {
  objectID: string;
  name_en:  string;
  name_bn:  string | null;
  slug:     string;
  brand:    string | null;
  category: string | null;
  base_price: number;
  sale_price: number | null;
  avg_rating: number;
  badges:   string[];
  tags:     string[];
  image_url: string | null;
  _highlightResult?: Record<string, { value: string }>;
}

export interface AlgoliaSearchParams {
  query: string;
  filters?: string;         // e.g. "base_price < 1000"
  facetFilters?: string[];  // e.g. ["badges:sale"]
  numericFilters?: string[];
  hitsPerPage?: number;
  page?: number;
}

export interface AlgoliaSearchResult {
  hits:        AlgoliaHit[];
  nbHits:      number;
  page:        number;
  nbPages:     number;
  hitsPerPage: number;
  processingTimeMS: number;
  facets?: Record<string, Record<string, number>>;
}

export async function searchAlgolia(
  params: AlgoliaSearchParams
): Promise<AlgoliaSearchResult | null> {
  if (!algoliaEnabled) return null;

  try {
    const body = {
      query:          params.query,
      filters:        params.filters,
      facetFilters:   params.facetFilters,
      numericFilters: params.numericFilters,
      hitsPerPage:    params.hitsPerPage ?? 24,
      page:           params.page ?? 0,
      attributesToRetrieve: [
        'objectID', 'name_en', 'name_bn', 'slug', 'brand', 'category',
        'base_price', 'sale_price', 'avg_rating', 'badges', 'tags', 'image_url',
      ],
      attributesToHighlight: ['name_en', 'name_bn', 'brand'],
      facets: ['badges', 'brand', 'category'],
    };

    const res = await fetch(
      `https://${ALGOLIA_APP_ID}-dsn.algolia.net/1/indexes/${INDEX_NAME}/query`,
      {
        method: 'POST',
        headers: {
          'X-Algolia-Application-Id': ALGOLIA_APP_ID!,
          'X-Algolia-API-Key':        ALGOLIA_SEARCH_KEY!,
          'Content-Type':             'application/json',
        },
        body: JSON.stringify(body),
        next: { revalidate: 30 },
      }
    );

    if (!res.ok) throw new Error(`Algolia HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('Algolia search error:', err);
    return null;
  }
}

// ─── Autocomplete ──────────────────────────────────────────────────────────────
export async function algoliaAutocomplete(
  query: string,
  limit = 6
): Promise<AlgoliaHit[]> {
  if (!algoliaEnabled || !query.trim()) return [];

  const result = await searchAlgolia({
    query,
    hitsPerPage: limit,
  });

  return result?.hits ?? [];
}

// ─── Server-side indexing (admin) ─────────────────────────────────────────────
export interface AlgoliaIndexRecord {
  objectID:   string;
  name_en:    string;
  name_bn:    string | null;
  slug:       string;
  brand:      string | null;
  category:   string | null;
  base_price: number;
  sale_price: number | null;
  dynamic_price: number | null;
  avg_rating: number;
  review_count: number;
  total_sold: number;
  badges:     string[];
  tags:       string[];
  image_url:  string | null;
  sizes:      string[];
  colors:     string[];
  is_active:  boolean;
}

export async function indexProductsInAlgolia(
  products: AlgoliaIndexRecord[]
): Promise<{ success: boolean; objectIDs?: string[]; error?: string }> {
  if (!ALGOLIA_ADMIN_KEY || !ALGOLIA_APP_ID) {
    return { success: false, error: 'Algolia admin credentials not configured' };
  }

  try {
    const res = await fetch(
      `https://${ALGOLIA_APP_ID}.algolia.net/1/indexes/${INDEX_NAME}/batch`,
      {
        method: 'POST',
        headers: {
          'X-Algolia-Application-Id': ALGOLIA_APP_ID,
          'X-Algolia-API-Key':        ALGOLIA_ADMIN_KEY,
          'Content-Type':             'application/json',
        },
        body: JSON.stringify({
          requests: products.map(p => ({
            action: 'updateObject',
            body:   { ...p, objectID: p.objectID },
          })),
        }),
      }
    );

    if (!res.ok) throw new Error(`Algolia index HTTP ${res.status}`);
    const data = await res.json();
    return { success: true, objectIDs: data.objectIDs };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function deleteProductFromAlgolia(productId: string): Promise<boolean> {
  if (!ALGOLIA_ADMIN_KEY || !ALGOLIA_APP_ID) return false;
  try {
    const res = await fetch(
      `https://${ALGOLIA_APP_ID}.algolia.net/1/indexes/${INDEX_NAME}/${productId}`,
      {
        method: 'DELETE',
        headers: {
          'X-Algolia-Application-Id': ALGOLIA_APP_ID,
          'X-Algolia-API-Key':        ALGOLIA_ADMIN_KEY,
        },
      }
    );
    return res.ok;
  } catch { return false; }
}
