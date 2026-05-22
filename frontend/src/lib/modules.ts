/** Intelligence module registry — Phase 7 routes. */

export type ModuleDef = {
  slug: string;
  titleKey: string;
  apiPath: string;
  minRank: number;
};

export const MODULES: ModuleDef[] = [
  { slug: "case-diary", titleKey: "modules.case_diary", apiPath: "case-diary", minRank: 4 },
  { slug: "history-sheets", titleKey: "modules.history_sheets", apiPath: "history-sheets", minRank: 6 },
  { slug: "missing-persons", titleKey: "modules.missing_persons", apiPath: "missing-persons", minRank: 5 },
  { slug: "gang-network", titleKey: "modules.gang_network", apiPath: "gang-network", minRank: 8 },
  { slug: "cybercrime", titleKey: "modules.cybercrime", apiPath: "cybercrime", minRank: 5 },
  { slug: "ndps", titleKey: "modules.ndps", apiPath: "ndps", minRank: 5 },
  { slug: "pocso", titleKey: "modules.pocso", apiPath: "pocso", minRank: 5 },
  { slug: "evidence-room", titleKey: "modules.evidence", apiPath: "evidence-room", minRank: 5 },
  { slug: "forensics", titleKey: "modules.forensics", apiPath: "forensics", minRank: 6 },
  { slug: "victim-support", titleKey: "modules.victim_support", apiPath: "victim-support", minRank: 5 },
  { slug: "witness-protection", titleKey: "modules.witness", apiPath: "witness-protection", minRank: 7 },
  { slug: "anti-corruption", titleKey: "modules.anti_corruption", apiPath: "anti-corruption", minRank: 9 },
  { slug: "inter-agency", titleKey: "modules.inter_agency", apiPath: "inter-agency", minRank: 8 },
  { slug: "traffic", titleKey: "modules.traffic", apiPath: "traffic", minRank: 4 },
  { slug: "financial-crime", titleKey: "modules.financial", apiPath: "financial-crime", minRank: 6 },
  { slug: "elections", titleKey: "modules.elections", apiPath: "elections", minRank: 8 },
  { slug: "disaster", titleKey: "modules.disaster", apiPath: "disaster", minRank: 7 },
  { slug: "personnel", titleKey: "modules.personnel", apiPath: "personnel", minRank: 8 },
  { slug: "beats", titleKey: "modules.beats", apiPath: "beats", minRank: 4 },
  { slug: "law-reference", titleKey: "modules.law", apiPath: "law-reference", minRank: 3 },
  { slug: "training", titleKey: "modules.training", apiPath: "training", minRank: 3 },
  { slug: "lockup", titleKey: "modules.lockup", apiPath: "lockup", minRank: 5 },
  { slug: "inquest", titleKey: "modules.inquest", apiPath: "inquest", minRank: 6 },
  { slug: "malkhana", titleKey: "modules.malkhana", apiPath: "malkhana", minRank: 5 },
  { slug: "mediation", titleKey: "modules.mediation", apiPath: "mediation", minRank: 6 },
  { slug: "victim-compensation", titleKey: "modules.compensation", apiPath: "victim-compensation", minRank: 6 },
  { slug: "statistics", titleKey: "modules.statistics", apiPath: "statistics", minRank: 7 },
  { slug: "daily-report", titleKey: "modules.daily_report", apiPath: "daily-report", minRank: 4 },
  { slug: "remand", titleKey: "modules.remand", apiPath: "remand", minRank: 6 },
  { slug: "templates", titleKey: "modules.templates", apiPath: "templates", minRank: 3 },
  { slug: "documents", titleKey: "modules.documents", apiPath: "documents", minRank: 3 },
  { slug: "chat", titleKey: "modules.chat", apiPath: "chat", minRank: 3 },
  { slug: "briefing", titleKey: "modules.briefing", apiPath: "briefing", minRank: 4 },
];

export function moduleBySlug(slug: string): ModuleDef | undefined {
  return MODULES.find((m) => m.slug === slug);
}
