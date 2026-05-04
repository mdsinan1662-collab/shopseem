// src/app/loading.tsx — root loading state
export default function RootLoading() {
  return (
    <div className="min-h-screen bg-[var(--brand-bg)] animate-pulse">
      {/* Navbar skeleton */}
      <div className="h-16 bg-white border-b border-[var(--brand-border)]" />
      {/* Content skeleton */}
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
        <div className="skeleton h-64 rounded-3xl" />
        <div className="grid grid-cols-4 gap-4">
          {Array(4).fill(0).map((_, i) => <div key={i} className="skeleton h-8 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array(8).fill(0).map((_, i) => (
            <div key={i} className="rounded-2xl overflow-hidden">
              <div className="skeleton aspect-[3/4]" />
              <div className="p-3 space-y-2 bg-white">
                <div className="skeleton h-3 rounded" />
                <div className="skeleton h-4 w-20 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
