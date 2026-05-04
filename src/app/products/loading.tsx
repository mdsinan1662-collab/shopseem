// src/app/products/loading.tsx
export default function ProductsLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="skeleton h-8 w-48 rounded mb-2" />
      <div className="skeleton h-4 w-32 rounded mb-8" />
      <div className="flex gap-8">
        {/* Filter sidebar skeleton */}
        <div className="hidden lg:block w-60 flex-shrink-0 space-y-4">
          <div className="skeleton h-6 rounded w-32" />
          <div className="space-y-2">
            {Array(5).fill(0).map((_, i) => <div key={i} className="skeleton h-4 rounded" />)}
          </div>
          <div className="skeleton h-6 rounded w-28 mt-4" />
          <div className="flex gap-2">
            <div className="skeleton h-9 flex-1 rounded-xl" />
            <div className="skeleton h-9 flex-1 rounded-xl" />
          </div>
        </div>
        {/* Grid skeleton */}
        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array(24).fill(0).map((_, i) => (
            <div key={i} className="rounded-2xl overflow-hidden bg-white border border-[var(--brand-border)]">
              <div className="aspect-[3/4] skeleton" />
              <div className="p-3 space-y-2">
                <div className="skeleton h-3 rounded" />
                <div className="skeleton h-3 w-3/4 rounded" />
                <div className="skeleton h-4 w-20 rounded mt-1" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
