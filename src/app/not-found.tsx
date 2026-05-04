// src/app/not-found.tsx
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[var(--brand-bg)] flex items-center justify-center px-4">
      <div className="text-center max-w-md space-y-6">
        <div className="text-8xl font-display font-black text-[var(--brand-border)]">404</div>
        <div className="space-y-2">
          <h1 className="font-display font-bold text-2xl">Page not found</h1>
          <p className="text-[var(--brand-ink-muted)]">
            Sorry, we couldn't find the page you're looking for.
            It may have been moved or no longer exists.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link href="/" className="btn-primary px-8 py-3 rounded-2xl">
            🏠 Go Home
          </Link>
          <Link href="/products" className="btn-secondary px-8 py-3 rounded-2xl">
            🛍️ Browse Products
          </Link>
        </div>
      </div>
    </div>
  );
}
