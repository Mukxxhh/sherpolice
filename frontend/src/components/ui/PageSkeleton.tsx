"use client";

interface Props {
  rows?: number;
  cards?: number;
  variant?: "table" | "cards" | "detail";
}

function Shimmer({ className }: { className: string }) {
  return (
    <div
      className={`rounded relative overflow-hidden ${className}`}
      style={{ background: "rgba(0,212,255,0.06)" }}
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0,212,255,0.08) 50%, transparent 100%)",
          animation: "shimmer 1.5s infinite",
          backgroundSize: "200% 100%",
        }}
      />
    </div>
  );
}

export function PageSkeleton({ rows = 5, cards = 4, variant = "table" }: Props) {
  if (variant === "cards") {
    return (
      <div className="p-5 space-y-6">
        {/* Header skeleton */}
        <div className="flex items-center justify-between">
          <Shimmer className="h-7 w-48" />
          <Shimmer className="h-8 w-32" />
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl p-4 space-y-2"
              style={{ background: "rgba(7,20,38,0.8)", border: "0.5px solid rgba(0,212,255,0.1)" }}
            >
              <Shimmer className="h-3 w-20" />
              <Shimmer className="h-7 w-12" />
            </div>
          ))}
        </div>

        {/* Cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: cards }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl p-4 space-y-3"
              style={{ background: "rgba(7,20,38,0.8)", border: "0.5px solid rgba(0,212,255,0.1)" }}
            >
              <div className="flex items-center justify-between">
                <Shimmer className="h-4 w-28" />
                <Shimmer className="h-5 w-16 rounded-full" />
              </div>
              <Shimmer className="h-3 w-full" />
              <Shimmer className="h-3 w-3/4" />
              <div className="flex gap-2 pt-1">
                <Shimmer className="h-5 w-20 rounded-full" />
                <Shimmer className="h-5 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div className="p-5 space-y-6 max-w-4xl">
        <Shimmer className="h-8 w-72" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-1">
              <Shimmer className="h-3 w-20" />
              <Shimmer className="h-5 w-full" />
            </div>
          ))}
        </div>
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Shimmer key={i} className="h-4 w-full" />
          ))}
          <Shimmer className="h-4 w-2/3" />
        </div>
      </div>
    );
  }

  // Default: table variant
  return (
    <div className="p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-2">
        <Shimmer className="h-7 w-40" />
        <Shimmer className="h-9 w-28" />
      </div>

      {/* Filter bar */}
      <div className="flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Shimmer key={i} className="h-8 w-20 rounded-lg" />
        ))}
      </div>

      {/* Table rows */}
      <div
        className="rounded-xl overflow-hidden"
        style={{ border: "0.5px solid rgba(0,212,255,0.1)" }}
      >
        {/* Header row */}
        <div
          className="grid grid-cols-5 gap-4 px-4 py-2.5"
          style={{ background: "rgba(0,212,255,0.04)", borderBottom: "0.5px solid rgba(0,212,255,0.08)" }}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Shimmer key={i} className="h-3 w-full" />
          ))}
        </div>
        {/* Data rows */}
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="grid grid-cols-5 gap-4 px-4 py-3"
            style={{ borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}
          >
            {Array.from({ length: 5 }).map((_, j) => (
              <Shimmer
                key={j}
                className={`h-4 ${j === 0 ? "w-3/4" : j === 4 ? "w-1/2" : "w-full"}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
