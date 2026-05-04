// src/lib/analytics/ab-testing.ts
// A/B Testing system using Supabase ab_tests + ab_assignments tables

import { createAdminClient } from '@/lib/supabase/server';

export interface ABVariant {
  name:   string;
  weight: number; // 0–100, must sum to 100
}

export interface ABTest {
  id:       string;
  name:     string;
  variants: ABVariant[];
}

/**
 * Get or assign an A/B test variant for a user/session.
 * Deterministic: same user always gets the same variant.
 */
export async function getABVariant(
  testName: string,
  userId:   string | null,
  sessionId: string | null
): Promise<string | null> {
  const admin = createAdminClient();

  // Get active test
  const { data: test } = await admin
    .from('ab_tests')
    .select('id, variants')
    .eq('name', testName)
    .eq('is_active', true)
    .single();

  if (!test) return null;

  // Check existing assignment
  const identifier = userId ?? sessionId;
  if (!identifier) return (test.variants as ABVariant[])[0]?.name ?? null;

  const existing = userId
    ? await admin.from('ab_assignments').select('variant').eq('test_id', test.id).eq('user_id', userId).single()
    : await admin.from('ab_assignments').select('variant').eq('test_id', test.id).eq('session_id', sessionId).single();

  if (existing.data) return existing.data.variant;

  // Assign new variant (weighted random)
  const variants   = test.variants as ABVariant[];
  const totalWeight = variants.reduce((s, v) => s + v.weight, 0);
  const rand       = Math.random() * totalWeight;
  let   cumulative = 0;
  let   chosen     = variants[0].name;

  for (const variant of variants) {
    cumulative += variant.weight;
    if (rand <= cumulative) { chosen = variant.name; break; }
  }

  // Save assignment
  await admin.from('ab_assignments').upsert({
    test_id:    test.id,
    user_id:    userId ?? null,
    session_id: sessionId ?? null,
    variant:    chosen,
  }, { onConflict: userId ? 'test_id,user_id' : 'test_id,session_id' });

  return chosen;
}

/**
 * Track a conversion event for an A/B test.
 * Store as a page_view with test metadata for analysis.
 */
export async function trackABConversion(
  testName:  string,
  variant:   string,
  userId:    string | null,
  sessionId: string | null,
  event:     string
): Promise<void> {
  const admin = createAdminClient();
  await admin.from('page_views').insert({
    user_id:    userId,
    session_id: sessionId,
    path:       `__ab_conversion__/${testName}/${variant}/${event}`,
  });
}
