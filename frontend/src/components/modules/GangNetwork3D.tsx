"use client";

import dynamic from "next/dynamic";
import { useUiStore } from "@/stores/uiStore";

const GangScene = dynamic(() => import("./GangNetworkScene").then((m) => m.GangNetworkScene), {
  ssr: false,
  loading: () => <div className="holo-panel h-64 flex items-center justify-center text-text-muted text-sm">Loading graph…</div>,
});

type Graph = { nodes: { id: string; label?: string }[]; edges: { from: string; to: string }[] };

export function GangNetwork3D({ graph }: { graph: Graph }) {
  const mode = useUiStore((s) => s.mode);
  if (mode === "2d") {
    return (
      <div className="holo-panel p-4 mt-4">
        <p className="text-xs text-text-secondary mb-2">Gang network (2D list view)</p>
        <pre className="text-xs text-text-muted overflow-auto max-h-64">{JSON.stringify(graph, null, 2)}</pre>
      </div>
    );
  }
  return (
    <div className="holo-panel h-72 mt-4 overflow-hidden">
      <GangScene graph={graph} />
    </div>
  );
}
