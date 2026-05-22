"use client";

import { useEffect, useRef } from "react";

type Node = { id: string; label: string };
type Edge = { from: string; to: string; weight?: number };

type Props = { nodes: Node[]; edges: Edge[] };

/** D3-free SVG fallback for financial crime money-flow view */
export function MoneyFlowGraph2D({ nodes, edges }: Props) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || !nodes.length) return;
    const w = 400;
    const h = 200;
    svg.innerHTML = "";
    const positions = new Map<string, { x: number; y: number }>();
    nodes.forEach((n, i) => {
      const x = 40 + (i % 5) * 70;
      const y = 40 + Math.floor(i / 5) * 60;
      positions.set(n.id, { x, y });
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", String(x));
      circle.setAttribute("cy", String(y));
      circle.setAttribute("r", "8");
      circle.setAttribute("fill", "#00D4FF");
      svg.appendChild(circle);
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("x", String(x - 20));
      text.setAttribute("y", String(y + 22));
      text.setAttribute("fill", "#8E9BB5");
      text.setAttribute("font-size", "9");
      text.textContent = n.label.slice(0, 10);
      svg.appendChild(text);
    });
    edges.forEach((e) => {
      const a = positions.get(e.from);
      const b = positions.get(e.to);
      if (!a || !b) return;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(a.x));
      line.setAttribute("y1", String(a.y));
      line.setAttribute("x2", String(b.x));
      line.setAttribute("y2", String(b.y));
      line.setAttribute("stroke", "#FF950066");
      line.setAttribute("stroke-width", "1");
      svg.appendChild(line);
    });
  }, [nodes, edges]);

  return (
    <svg ref={ref} viewBox="0 0 400 200" className="w-full h-48 bg-[#050A14] rounded-xl border border-[#1E90FF22]" />
  );
}
