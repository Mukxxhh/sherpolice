"use client";

import { AppShell } from "@/components/AppShell";
import { ChildModulePage } from "@/components/ui/ChildModulePage";

interface CaseRow {
  id: string;
  fir_number: string;
  title: string;
  category: string;
  priority_level: string;
  location: string;
  incident_date: string;
  officer: string;
  [key: string]: unknown;
}

const PRIORITY_COLORS: Record<string, string> = {
  critical: "#FF2D55",
  high: "#FF9500",
  medium: "#1E90FF",
  low: "#30D158",
};

const DEMO_ROWS: CaseRow[] = [
  { id: "c1", fir_number: "FIR/NTR/2024/001", title: "Murder — Governorpet Main Rd",       category: "MURDER",    priority_level: "critical", location: "Governorpet",   incident_date: "2024-11-01", officer: "SI T. Narayana" },
  { id: "c2", fir_number: "FIR/NTR/2024/002", title: "POCSO — Child Protection",            category: "POCSO",     priority_level: "critical", location: "Benz Circle",   incident_date: "2024-11-10", officer: "ASI P. Ramadevi" },
  { id: "c4", fir_number: "FIR/NTR/2024/004", title: "Missing Person — Kavitha Devi",       category: "MISSING",   priority_level: "high",     location: "Patamata",      incident_date: "2024-11-20", officer: "HC M. Venkatesh" },
  { id: "c5", fir_number: "FIR/NTR/2024/005", title: "NDPS — Ganja Seizure 5 kg",          category: "NDPS",      priority_level: "high",     location: "Auto Nagar",    incident_date: "2024-11-22", officer: "SI T. Narayana" },
  { id: "c3", fir_number: "FIR/NTR/2024/003", title: "UPI Fraud — Rs 4.5 Lakh",            category: "CYBERCRIME",priority_level: "medium",   location: "Labbipet",      incident_date: "2024-11-15", officer: "ASI P. Ramadevi" },
  { id: "c6", fir_number: "FIR/NTR/2024/006", title: "Robbery — Jewellery Snatching",      category: "ROBBERY",   priority_level: "high",     location: "Suryaraopet",   incident_date: "2024-11-25", officer: "HC M. Venkatesh" },
  { id: "c7", fir_number: "FIR/NTR/2024/007", title: "Assault — Domestic Violence",        category: "ASSAULT",   priority_level: "medium",   location: "Moghalrajpuram", incident_date: "2024-11-28", officer: "PC G. Srinivas" },
];

const COLUMNS = [
  { key: "fir_number",    label: "FIR No.",   mono: true, color: "rgba(0,212,255,0.8)" },
  { key: "title",         label: "Case",      color: "rgba(255,255,255,0.85)" },
  { key: "category",     label: "Category",  mono: true, color: "rgba(255,255,255,0.45)" },
  {
    key: "priority_level",
    label: "Priority",
    mono: true,
    render: (row: CaseRow) => (
      <span
        style={{
          color: PRIORITY_COLORS[row.priority_level] ?? "#00D4FF",
          textTransform: "uppercase",
          fontSize: 10,
          fontFamily: "var(--font-mono)",
          letterSpacing: "0.5px",
        }}
      >
        {row.priority_level}
      </span>
    ),
  },
  { key: "location",      label: "Location",  color: "rgba(255,255,255,0.45)" },
  { key: "incident_date", label: "Date",      mono: true, color: "rgba(255,255,255,0.35)" },
  { key: "officer",       label: "IO",        color: "rgba(255,255,255,0.55)" },
];

export default function ActiveCasesPage() {
  const critical = DEMO_ROWS.filter((r) => r.priority_level === "critical").length;
  const high = DEMO_ROWS.filter((r) => r.priority_level === "high").length;

  return (
    <AppShell>
      <ChildModulePage<CaseRow>
        title="Active Cases"
        description="All open cases currently under investigation at this station."
        icon="◈"
        accentColor="#00D4FF"
        columns={COLUMNS}
        rows={DEMO_ROWS}
        keyField="id"
        rowHref={(row) => `/cases/${row.id}`}
        searchFields={["title", "fir_number", "location", "officer"]}
        emptyMessage="NO ACTIVE CASES"
        actions={[
          { label: "+ Register FIR", href: "/cases/new", primary: true, color: "#30D158" },
        ]}
        stats={[
          { label: "Total Active",  value: DEMO_ROWS.length, color: "#00D4FF" },
          { label: "Critical",      value: critical,          color: "#FF2D55" },
          { label: "High Priority", value: high,              color: "#FF9500" },
          { label: "Charge-Sheet Due", value: 2,             color: "#1E90FF" },
        ]}
      />
    </AppShell>
  );
}
