"use client";

type Props = { subjects: { id: string; name: string; status: string }[] };

export function MissingPersonsTracker({ subjects }: Props) {
  return (
    <div className="space-y-2">
      {subjects.length === 0 ? (
        <p className="text-text-muted text-xs">No active BOLO / missing subjects in scope.</p>
      ) : (
        subjects.map((s) => (
          <div key={s.id} className="flex justify-between text-sm border-b border-[#1E90FF11] py-1">
            <span>{s.name}</span>
            <span className="text-status-warning">{s.status}</span>
          </div>
        ))
      )}
    </div>
  );
}
