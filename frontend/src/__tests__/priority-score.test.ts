/**
 * Unit tests for the SHER priority score engine.
 * Run: npm test
 */

import { describe, it, expect } from "vitest";

// ─────────────────────────────────────────────────────────────────────────────
// Inline copy of the engine (avoids Next.js server imports in test env)
// ─────────────────────────────────────────────────────────────────────────────

const BASE_SCORES: Record<string, number> = {
  murder: 95,
  rape: 95,
  pocso: 100,
  kidnapping: 85,
  missing: 75,
  dacoity: 88,
  robbery: 78,
  assault: 72,
  cybercrime: 65,
  ndps: 70,
  fraud: 60,
  theft: 55,
  "property-damage": 40,
  other: 50,
};

interface PriorityInput {
  category: string;
  is_pocso?: boolean;
  incident_date?: string;
  sections_charged?: string[];
  victim_count?: number;
  media_attention?: boolean;
}

interface PriorityResult {
  score: number;
  level: "critical" | "high" | "medium" | "low";
  charge_sheet_deadline: string;
}

function calcPriority(input: PriorityInput): PriorityResult {
  let score = BASE_SCORES[input.category?.toLowerCase()] ?? 50;

  if (input.is_pocso) score = 100;

  const victims = input.victim_count ?? 1;
  if (victims > 5) score = Math.min(score + 10, 100);
  else if (victims > 1) score = Math.min(score + 5, 100);

  if (input.media_attention) score = Math.min(score + 8, 100);

  const severeKeywords = ["302", "376", "103", "309", "363", "364"];
  if ((input.sections_charged ?? []).some((s) => severeKeywords.some((k) => s.includes(k)))) {
    score = Math.min(score + 5, 100);
  }

  const level: PriorityResult["level"] =
    score >= 90 ? "critical" : score >= 70 ? "high" : score >= 50 ? "medium" : "low";

  const base = new Date(input.incident_date ?? "2024-01-01");
  const days = score >= 90 ? 60 : score >= 70 ? 90 : 180;
  const deadline = new Date(base.getTime() + days * 86400000).toISOString().slice(0, 10);

  return { score, level, charge_sheet_deadline: deadline };
}

function detectLaw(incidentDate: string): "BNS" | "IPC" {
  const LAW_CUTOFF = new Date("2024-07-01");
  const d = new Date(incidentDate);
  return isNaN(d.getTime()) || d >= LAW_CUTOFF ? "BNS" : "IPC";
}

// ─────────────────────────────────────────────────────────────────────────────
// Tests
// ─────────────────────────────────────────────────────────────────────────────

describe("Priority Score Engine", () => {
  // ── POCSO ──────────────────────────────────────────────────────────────────
  describe("POCSO cases", () => {
    it("always scores 100 (critical) when is_pocso=true", () => {
      const result = calcPriority({ category: "theft", is_pocso: true });
      expect(result.score).toBe(100);
      expect(result.level).toBe("critical");
    });

    it("POCSO category alone gives score 100", () => {
      const result = calcPriority({ category: "pocso" });
      expect(result.score).toBe(100);
      expect(result.level).toBe("critical");
    });

    it("POCSO charge-sheet deadline is 60 days", () => {
      const result = calcPriority({ category: "pocso", incident_date: "2024-01-01" });
      expect(result.charge_sheet_deadline).toBe("2024-03-01");
    });
  });

  // ── Murder / Rape ──────────────────────────────────────────────────────────
  describe("Murder and rape cases", () => {
    it("murder base score is 95 (critical)", () => {
      const result = calcPriority({ category: "murder" });
      expect(result.score).toBe(95);
      expect(result.level).toBe("critical");
    });

    it("rape base score is 95 (critical)", () => {
      const result = calcPriority({ category: "rape" });
      expect(result.score).toBe(95);
      expect(result.level).toBe("critical");
    });

    it("severe IPC section bumps murder score to 100", () => {
      const result = calcPriority({ category: "murder", sections_charged: ["302 IPC"] });
      expect(result.score).toBe(100);
    });

    it("critical cases get 60-day charge-sheet deadline", () => {
      const result = calcPriority({ category: "murder", incident_date: "2024-01-01" });
      expect(result.charge_sheet_deadline).toBe("2024-03-01");
    });
  });

  // ── High priority (70–89) ──────────────────────────────────────────────────
  describe("High priority cases", () => {
    it("missing person scores 75 (high)", () => {
      const result = calcPriority({ category: "missing" });
      expect(result.score).toBe(75);
      expect(result.level).toBe("high");
    });

    it("NDPS scores 70 (high)", () => {
      const result = calcPriority({ category: "ndps" });
      expect(result.score).toBe(70);
      expect(result.level).toBe("high");
    });

    it("high priority gets 90-day deadline", () => {
      const result = calcPriority({ category: "missing", incident_date: "2024-01-01" });
      expect(result.charge_sheet_deadline).toBe("2024-03-31"); // 2024-01-01 + 90 days
    });
  });

  // ── Medium priority (50–69) ────────────────────────────────────────────────
  describe("Medium priority cases", () => {
    it("cybercrime scores 65 (medium)", () => {
      const result = calcPriority({ category: "cybercrime" });
      expect(result.score).toBe(65);
      expect(result.level).toBe("medium");
    });

    it("fraud scores 60 (medium)", () => {
      const result = calcPriority({ category: "fraud" });
      expect(result.score).toBe(60);
      expect(result.level).toBe("medium");
    });

    it("medium priority gets 180-day deadline", () => {
      const result = calcPriority({ category: "cybercrime", incident_date: "2024-01-01" });
      expect(result.charge_sheet_deadline).toBe("2024-06-29");
    });
  });

  // ── Low priority ───────────────────────────────────────────────────────────
  describe("Low priority cases", () => {
    it("property-damage scores 40 (low)", () => {
      const result = calcPriority({ category: "property-damage" });
      expect(result.score).toBe(40);
      expect(result.level).toBe("low");
    });

    it("unknown category defaults to 50 (medium)", () => {
      const result = calcPriority({ category: "xyz-unknown" });
      expect(result.score).toBe(50);
      expect(result.level).toBe("medium");
    });
  });

  // ── Victim count bumps ─────────────────────────────────────────────────────
  describe("Victim count adjustments", () => {
    it("more than 1 victim adds +5", () => {
      const base = calcPriority({ category: "assault" });
      const multi = calcPriority({ category: "assault", victim_count: 3 });
      expect(multi.score).toBe(Math.min(base.score + 5, 100));
    });

    it("more than 5 victims adds +10", () => {
      const base = calcPriority({ category: "assault" });
      const mass = calcPriority({ category: "assault", victim_count: 6 });
      expect(mass.score).toBe(Math.min(base.score + 10, 100));
    });

    it("victim bumps are capped at 100", () => {
      const result = calcPriority({ category: "murder", victim_count: 6 });
      expect(result.score).toBe(100);
    });
  });

  // ── Media attention bump ───────────────────────────────────────────────────
  describe("Media attention bump", () => {
    it("media attention adds +8 to score", () => {
      const base = calcPriority({ category: "theft" });
      const media = calcPriority({ category: "theft", media_attention: true });
      expect(media.score).toBe(Math.min(base.score + 8, 100));
    });

    it("media bump on high-score case stays at 100", () => {
      const result = calcPriority({ category: "murder", media_attention: true });
      expect(result.score).toBe(100);
    });
  });

  // ── Law detection ──────────────────────────────────────────────────────────
  describe("Law detection (BNS vs IPC)", () => {
    it("incidents before 1 July 2024 use IPC", () => {
      expect(detectLaw("2024-06-30")).toBe("IPC");
    });

    it("incidents on or after 1 July 2024 use BNS", () => {
      expect(detectLaw("2024-07-01")).toBe("BNS");
    });

    it("incidents in 2025 use BNS", () => {
      expect(detectLaw("2025-01-15")).toBe("BNS");
    });

    it("invalid dates default to BNS", () => {
      expect(detectLaw("not-a-date")).toBe("BNS");
    });
  });

  // ── Score levels ───────────────────────────────────────────────────────────
  describe("Score to level mapping", () => {
    it("score >= 90 → critical", () => {
      expect(calcPriority({ category: "murder" }).level).toBe("critical");
    });

    it("score 70–89 → high", () => {
      expect(calcPriority({ category: "missing" }).level).toBe("high");
    });

    it("score 50–69 → medium", () => {
      expect(calcPriority({ category: "cybercrime" }).level).toBe("medium");
    });

    it("score < 50 → low", () => {
      expect(calcPriority({ category: "property-damage" }).level).toBe("low");
    });
  });
});
