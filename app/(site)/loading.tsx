export default function SiteLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading page"
      className="min-h-screen bg-[#e9eff6] dark:bg-[#0b0a08]"
    >
      {/* Matching Banner Skeleton */}
      <div className="border-b border-white/10 bg-[#001d3d] pb-10 pt-28 dark:border-amber-100/10 dark:bg-[#0e0c09] sm:pb-14 sm:pt-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="h-3 w-28 animate-pulse rounded-full bg-white/15" />
          <div className="mt-4 h-8 w-72 max-w-[80%] animate-pulse rounded-xl bg-white/15 sm:h-10 sm:w-96" />
          <div className="mt-3 h-4 w-96 max-w-[90%] animate-pulse rounded-lg bg-white/10" />
        </div>
      </div>

      {/* Matching Content Skeleton */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-48 animate-pulse rounded-2xl border border-slate-300/60 bg-white/80 dark:border-amber-100/10 dark:bg-[#161410]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
