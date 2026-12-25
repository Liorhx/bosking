export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-4 h-4 w-32 animate-pulse rounded bg-[#1c1815]" />

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="aspect-square w-full animate-pulse rounded-2xl border border-[#2a241d] bg-[#141210] sm:rounded-3xl" />

        <div className="flex flex-col justify-center space-y-4">
          <div className="h-3.5 w-44 animate-pulse rounded bg-[#1c1815]" />
          <div className="h-10 w-3/4 animate-pulse rounded-lg bg-[#1c1815]" />
          <div className="h-5 w-1/2 animate-pulse rounded bg-[#1c1815]" />
          <div className="h-8 w-36 animate-pulse rounded bg-[#1c1815]" />
          <div className="h-16 w-full animate-pulse rounded-xl bg-[#141210]" />
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <div className="h-11 animate-pulse rounded-full bg-[#1c1815]" />
            <div className="h-11 animate-pulse rounded-full bg-[#c8a46b]/30" />
          </div>
          <div className="h-36 w-full animate-pulse rounded-2xl border border-[#2a241d] bg-[#141210]" />
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-square animate-pulse rounded-2xl border border-[#2a241d] bg-[#141210]"
          />
        ))}
      </div>
    </div>
  );
}
