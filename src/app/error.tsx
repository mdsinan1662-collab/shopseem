// src/app/error.tsx
'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('App error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[var(--brand-bg)] flex items-center justify-center px-4">
      <div className="text-center max-w-md space-y-6">
        <div className="text-6xl">⚠️</div>
        <div className="space-y-2">
          <h1 className="font-display font-bold text-2xl">Something went wrong</h1>
          <p className="text-[var(--brand-ink-muted)]">
            We're sorry, an unexpected error occurred. Our team has been notified.
          </p>
          {error.digest && (
            <p className="text-xs font-mono text-[var(--brand-ink-faint)]">Error: {error.digest}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-3 justify-center">
          <button onClick={reset} className="btn-primary px-8 py-3 rounded-2xl">
            ↻ Try Again
          </button>
          <Link href="/" className="btn-secondary px-8 py-3 rounded-2xl">
            🏠 Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
