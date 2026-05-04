// src/middleware.ts
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

// Routes that require authentication
const PROTECTED_ROUTES = ['/account', '/orders', '/wishlist', '/checkout'];
const ADMIN_ROUTES = ['/admin'];
const API_RATE_LIMITS: Record<string, { limit: number; window: number }> = {
  '/api/orders':  { limit: 10,  window: 60 },  // 10 orders per minute
  '/api/reviews': { limit: 5,   window: 60 },  // 5 reviews per minute
  '/api/cart':    { limit: 60,  window: 60 },  // 60 cart ops per minute
  '/api/search':  { limit: 100, window: 60 },  // 100 searches per minute
  '/api/restock': { limit: 10,  window: 300 }, // 10 alerts per 5 min
};

// Simple in-memory rate limit store (use Redis/Upstash in production)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const record = rateLimitStore.get(key);
  if (!record || now > record.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs * 1000 });
    return true;
  }
  if (record.count >= limit) return false;
  record.count++;
  return true;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let response = NextResponse.next({ request: { headers: request.headers } });

  // ── Rate limiting for API routes ──────────────────────────────────────
  if (pathname.startsWith('/api/')) {
    const matchedRoute = Object.keys(API_RATE_LIMITS).find(r => pathname.startsWith(r));
    if (matchedRoute) {
      const { limit, window } = API_RATE_LIMITS[matchedRoute];
      const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
              ?? request.headers.get('x-real-ip')
              ?? 'unknown';
      const key = `${ip}:${matchedRoute}`;
      if (!checkRateLimit(key, limit, window)) {
        return NextResponse.json(
          { error: 'Too many requests. Please slow down.' },
          { status: 429, headers: { 'Retry-After': String(window) } }
        );
      }
    }

    // Block suspicious COD order patterns (prevent fake COD)
    if (pathname === '/api/orders' && request.method === 'POST') {
      const body = await request.clone().json().catch(() => ({}));
      if (body.payment_method === 'cod') {
        const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
        const codKey = `cod:${ip}`;
        const codRecord = rateLimitStore.get(codKey);
        const now = Date.now();
        if (codRecord && now < codRecord.resetAt && codRecord.count >= 3) {
          return NextResponse.json(
            { error: 'Too many COD orders. Please try again later or use online payment.' },
            { status: 429 }
          );
        }
        rateLimitStore.set(codKey, {
          count: (codRecord?.count ?? 0) + 1,
          resetAt: codRecord?.resetAt ?? now + 3600000, // 1 hour window
        });
      }
    }

    // Security headers for all API routes
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
  }

  // ── Supabase auth session refresh ─────────────────────────────────────
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return request.cookies.get(name)?.value; },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options } as any);
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options } as any);
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value: '', ...options });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // ── Protected routes ──────────────────────────────────────────────────
  const isProtected = PROTECTED_ROUTES.some(r => pathname.startsWith(r));
  const isAdmin = ADMIN_ROUTES.some(r => pathname.startsWith(r));

  if (isProtected && !user) {
    const loginUrl = new URL('/auth/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAdmin && !user) {
    return NextResponse.redirect(new URL('/auth/login?redirect=/admin', request.url));
  }

  if (isAdmin && user) {
    // Check admin role (lightweight — full check happens in API)
    const { data: profile } = await supabase
      .from('profiles').select('role').eq('id', user.id).single();
    if (!['admin', 'super_admin'].includes(profile?.role ?? '')) {
      return NextResponse.redirect(new URL('/?error=unauthorized', request.url));
    }
  }

  // ── i18n routing (/bn/* redirect, /en/* clean) ────────────────────────
  if (pathname.startsWith('/en/')) {
    return NextResponse.redirect(new URL(pathname.replace('/en', ''), request.url));
  }

  // ── Security headers for all pages ───────────────────────────────────
  response.headers.set('X-DNS-Prefetch-Control', 'on');
  response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(self), payment=(self)'
  );
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://securepay.sslcommerz.com https://www.googletagmanager.com https://vercel.live",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      `img-src 'self' data: blob: ${process.env.NEXT_PUBLIC_SUPABASE_URL} https://cdn.sanity.io https://*.supabase.co`,
      `connect-src 'self' ${process.env.NEXT_PUBLIC_SUPABASE_URL} https://securepay.sslcommerz.com`,
      "frame-src https://securepay.sslcommerz.com",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; ')
  );

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons/|public/).*)',
  ],
};
