export function ProductCardSkeleton() {
  return (
    <div className="bg-white border border-softgray p-3 animate-pulse">
      <div className="aspect-[3/4] bg-ivory-dark mb-3.5" />
      <div className="h-4 bg-ivory-dark w-3/4 mb-2" />
      <div className="h-3 bg-ivory-dark w-1/3 mb-3" />
      <div className="h-4 bg-ivory-dark w-1/2 mb-3.5" />
      <div className="h-9 bg-ivory-dark w-full" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-9 h-9 border-2 border-softgray border-t-burgundy rounded-full animate-spin" />
        <p className="text-xs uppercase tracking-[0.18em] text-neutral-500">Loading Zuby&apos;s Collection</p>
      </div>
    </div>
  );
}
