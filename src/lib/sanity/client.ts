// src/lib/sanity/client.ts
import { createClient } from 'next-sanity';
import imageUrlBuilder from '@sanity/image-url';

export const sanityConfig = {
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? '',
  dataset:   process.env.NEXT_PUBLIC_SANITY_DATASET    ?? 'production',
  apiVersion: '2024-01-01',
  useCdn:    process.env.NODE_ENV === 'production',
};

export const sanityClient = createClient(sanityConfig);

const builder = imageUrlBuilder(sanityClient);

export function urlForImage(source: any) {
  return builder.image(source);
}

// ─── Sanity queries ────────────────────────────────────────────────────────────

// Get all blog posts (for landing page / blog section)
export const ALL_POSTS_QUERY = `
  *[_type == "post"] | order(publishedAt desc) [0...$limit] {
    _id,
    title,
    slug,
    excerpt,
    mainImage,
    publishedAt,
    author-> { name, image },
    categories[]->{ title }
  }
`;

// Single blog post by slug
export const POST_BY_SLUG_QUERY = `
  *[_type == "post" && slug.current == $slug][0] {
    _id,
    title,
    slug,
    excerpt,
    mainImage,
    body,
    publishedAt,
    author-> { name, image, bio },
    categories[]->{ title },
    "relatedPosts": *[_type == "post" && slug.current != $slug][0..2] {
      _id, title, slug, mainImage, publishedAt
    }
  }
`;

// Get fashion lookbooks / style guides
export const LOOKBOOKS_QUERY = `
  *[_type == "lookbook"] | order(publishedAt desc) {
    _id,
    title,
    slug,
    coverImage,
    description,
    publishedAt
  }
`;

// Size guide content
export const SIZE_GUIDE_QUERY = `
  *[_type == "sizeGuide"][0] {
    title,
    description,
    women { xs, s, m, l, xl, xxl },
    men   { xs, s, m, l, xl, xxl },
    kids  { age_2, age_4, age_6, age_8, age_10, age_12 }
  }
`;

// ─── Fetchers ──────────────────────────────────────────────────────────────────

export async function fetchAllPosts(limit = 10) {
  try {
    return await sanityClient.fetch(ALL_POSTS_QUERY, { limit });
  } catch (err) {
    console.error('Sanity fetch error:', err);
    return [];
  }
}

export async function fetchPostBySlug(slug: string) {
  try {
    return await sanityClient.fetch(POST_BY_SLUG_QUERY, { slug });
  } catch (err) {
    console.error('Sanity fetch error:', err);
    return null;
  }
}

export async function fetchSizeGuide() {
  try {
    return await sanityClient.fetch(SIZE_GUIDE_QUERY);
  } catch (err) {
    console.error('Sanity fetch error:', err);
    return null;
  }
}
