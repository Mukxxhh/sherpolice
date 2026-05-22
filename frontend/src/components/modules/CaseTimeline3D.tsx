"use client";

type Props = { events: { label: string; date: string }[] };

/** 2D timeline fallback (no @react-three/fiber dependency) */
export function CaseTimeline3D({ events }: Props) {
  if (!events.length) {
    return <p className="text-text-muted text-xs">No timeline events.</p>;
  }
  return (
    <div className="flex gap-2 overflow-x-auto py-2">
      {events.slice(0, 10).map((ev, i) => (
        <div
          key={ev.date + i}
          className="min-w-[100px] holo-panel p-2 text-center"
          style={{ transform: `translateY(${i % 2 === 0 ? 0 : 8}px)` }}
        >
          <div
            className="w-3 h-3 rounded-full bg-accent-cyan mx-auto mb-1"
            style={{ boxShadow: "0 0 8px #00D4FF" }}
          />
          <p className="text-[10px] text-accent-cyan">{ev.label.slice(0, 14)}</p>
          <p className="text-[9px] text-text-muted">{ev.date}</p>
        </div>
      ))}
    </div>
  );
}
