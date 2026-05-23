"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function NewCasePage() {
  const router = useRouter();
  const { token } = useRequireAuth();
  const [title, setTitle] = useState("");
  const [firNumber, setFirNumber] = useState("");
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("theft");
  const [location, setLocation] = useState("");
  const [sections, setSections] = useState("");
  const [isPocso, setIsPocso] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const sectionsList = sections
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      // Use same-origin fetch so the Next.js route handles it (with backend proxy + demo fallback)
      const res = await fetch("/api/v1/cases", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title,
          fir_number: firNumber || null,
          incident_date: incidentDate,
          category,
          location: location || null,
          sections_charged: sectionsList.length ? sectionsList : null,
          is_pocso: isPocso,
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || `HTTP ${res.status}`);
      }
      const created = (await res.json()) as { id: string };
      router.push(`/cases/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create case");
    } finally {
      setLoading(false);
    }
  }

  if (!token) return null;

  const fieldStyle = {
    width: "100%",
    marginTop: 6,
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #3D4F6B",
    background: "#0A1628",
    color: "#fff",
    boxSizing: "border-box" as const,
  };

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>Register FIR / Case</h1>
      <p style={{ color: "#8E9BB5", fontSize: 14 }}>
        Law (IPC vs BNS) is auto-selected from incident date. Sections: e.g. BNS_303, IPC_379
      </p>
      <form onSubmit={onSubmit} style={{ maxWidth: 560, display: "grid", gap: 14 }}>
        <label style={{ fontSize: 13, color: "#8E9BB5" }}>
          Title / offence summary
          <input required value={title} onChange={(e) => setTitle(e.target.value)} style={fieldStyle} />
        </label>
        <label style={{ fontSize: 13, color: "#8E9BB5" }}>
          FIR number (optional)
          <input value={firNumber} onChange={(e) => setFirNumber(e.target.value)} placeholder="234/2026" style={fieldStyle} />
        </label>
        <label style={{ fontSize: 13, color: "#8E9BB5" }}>
          Incident date
          <input type="date" required value={incidentDate} onChange={(e) => setIncidentDate(e.target.value)} style={fieldStyle} />
        </label>
        <label style={{ fontSize: 13, color: "#8E9BB5" }}>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={fieldStyle}>
            <option value="theft">Theft</option>
            <option value="assault">Assault</option>
            <option value="murder">Murder</option>
            <option value="cybercrime">Cybercrime</option>
            <option value="missing">Missing person</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label style={{ fontSize: 13, color: "#8E9BB5" }}>
          Location
          <input value={location} onChange={(e) => setLocation(e.target.value)} style={fieldStyle} />
        </label>
        <label style={{ fontSize: 13, color: "#8E9BB5" }}>
          Sections (comma-separated)
          <input value={sections} onChange={(e) => setSections(e.target.value)} placeholder="BNS_303, BNS_318" style={fieldStyle} />
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 8, color: "#FF2D55", fontSize: 13 }}>
          <input type="checkbox" checked={isPocso} onChange={(e) => setIsPocso(e.target.checked)} />
          POCSO case (critical priority override)
        </label>
        {error ? <p style={{ color: "#FF2D55", margin: 0 }}>{error}</p> : null}
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: 12,
            borderRadius: 10,
            border: "none",
            background: "linear-gradient(90deg, #00D4FF, #1E90FF)",
            color: "#050A14",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {loading ? "Registering…" : "Register case"}
        </button>
      </form>
      <AdvisoryFooter />
    </AppShell>
  );
}
