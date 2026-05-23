"use client";

import { severityColor, severityHex } from "@/styles/design-system";

type Props = {
  score: number;
  className?: string;
};

export function SeverityBar({ score, className }: Props) {
  const level = severityColor(score);
  const color = severityHex(level);

  return (
    <div
      className={className}
      style={{
        width: 3,
        height: '100%',
        minHeight: 28,
        borderRadius: 1,
        background: color,
        boxShadow: `0 0 6px ${color}40`,
      }}
    />
  );
}
