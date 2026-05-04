// src/app/api/cron/smart-pricing/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { runSmartPricingEngine } from '@/lib/analytics/smart-pricing';

export async function GET(req: NextRequest) {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '');
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const result = await runSmartPricingEngine();
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
