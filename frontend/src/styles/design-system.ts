export const colors = {
  bg: {
    base: '#040D1A',
    surface: '#071426',
    panel: '#0A1F3D',
    elevated: '#0D2347',
  },
  border: {
    subtle: 'rgba(0, 212, 255, 0.08)',
    default: 'rgba(0, 212, 255, 0.15)',
    strong: 'rgba(0, 212, 255, 0.35)',
    glow: 'rgba(0, 212, 255, 0.6)',
  },
  accent: {
    cyan: '#00D4FF',
    blue: '#1E90FF',
    cyanDim: 'rgba(0, 212, 255, 0.08)',
  },
  severity: {
    critical: '#FF2D55',
    criticalBg: 'rgba(255, 45, 85, 0.12)',
    high: '#FF9500',
    highBg: 'rgba(255, 149, 0, 0.12)',
    medium: '#1E90FF',
    mediumBg: 'rgba(30, 144, 255, 0.12)',
    low: '#30D158',
    lowBg: 'rgba(48, 209, 88, 0.1)',
  },
  text: {
    primary: '#E2E8F0',
    secondary: 'rgba(255, 255, 255, 0.55)',
    muted: 'rgba(255, 255, 255, 0.3)',
    accent: '#00D4FF',
    code: 'rgba(0, 212, 255, 0.8)',
  },
} as const;

export const fonts = {
  ui: "'Space Grotesk', 'Inter', sans-serif",
  mono: "'JetBrains Mono', 'Fira Code', 'Courier New', monospace",
} as const;

export const spacing = {
  topBarHeight: 48,
  sidebarWidth: 192,
  sidebarCollapsed: 48,
  aiBarHeight: 52,
} as const;

export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low';

export function severityColor(score: number): SeverityLevel {
  if (score > 85) return 'critical';
  if (score > 60) return 'high';
  if (score > 40) return 'medium';
  return 'low';
}

export function severityHex(level: SeverityLevel): string {
  return colors.severity[level];
}

export function severityBgHex(level: SeverityLevel): string {
  return colors.severity[`${level}Bg`];
}
