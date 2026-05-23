"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useUiStore } from "@/stores/uiStore";

type ResultItem = {
  id: string;
  type: "case" | "section" | "warrant" | "person" | "page";
  title: string;
  subtitle: string;
  href: string;
  icon: string;
  color?: string;
};

const STATIC_PAGES: ResultItem[] = [
  { id: "p1", type: "page", title: "Dashboard", subtitle: "Main command center", href: "/dashboard", icon: "⬡", color: "#00D4FF" },
  { id: "p2", type: "page", title: "Morning Briefing", subtitle: "Today's auto-generated briefing", href: "/briefing", icon: "◆", color: "#00D4FF" },
  { id: "p3", type: "page", title: "Register New FIR", subtitle: "Create new case record", href: "/cases/new", icon: "+", color: "#30D158" },
  { id: "p4", type: "page", title: "AI Assistant", subtitle: "Chat with your intelligence assistant", href: "/chat", icon: "◈", color: "#00D4FF" },
  { id: "p5", type: "page", title: "Live Map", subtitle: "Jurisdiction crime map", href: "/map", icon: "◇", color: "#1E90FF" },
  { id: "p6", type: "page", title: "Priority Queue", subtitle: "Cases needing immediate action", href: "/cases", icon: "⚠", color: "#FF2D55" },
  { id: "p7", type: "page", title: "Pending Warrants", subtitle: "NBW and arrest warrants", href: "/warrants", icon: "◉", color: "#FF9500" },
  { id: "p8", type: "page", title: "Court Calendar", subtitle: "Upcoming hearings", href: "/court-calendar", icon: "◈", color: "#FF9500" },
  { id: "p9", type: "page", title: "Missing Persons", subtitle: "Active missing persons", href: "/missing-persons", icon: "◇", color: "#FF9500" },
  { id: "p10", type: "page", title: "Gang Network", subtitle: "Criminal network visualization", href: "/gang-network", icon: "⬡", color: "#1E90FF" },
  { id: "p11", type: "page", title: "POCSO Cases", subtitle: "Child protection module", href: "/pocso", icon: "◆", color: "#FF2D55" },
  { id: "p12", type: "page", title: "Cybercrime", subtitle: "Online fraud, sextortion, UPI scams", href: "/cybercrime", icon: "⬡", color: "#1E90FF" },
  { id: "p13", type: "page", title: "NDPS Cases", subtitle: "Narcotic offences", href: "/ndps", icon: "◇", color: "#FF9500" },
  { id: "p14", type: "page", title: "History Sheets", subtitle: "Known criminal records", href: "/history-sheets", icon: "◉", color: "#FF9500" },
  { id: "p15", type: "page", title: "Law Reference", subtitle: "BNS/IPC/BNSS sections", href: "/law-reference", icon: "⬡", color: "#1E90FF" },
  { id: "p16", type: "page", title: "Settings", subtitle: "Preferences and assistant name", href: "/settings", icon: "◈", color: "#30D158" },
];

export function CommandPalette() {
  const router = useRouter();
  const isOpen = useUiStore((s) => s.searchOpen);
  const setOpen = useUiStore((s) => s.setSearchOpen);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ResultItem[]>(STATIC_PAGES.slice(0, 7));
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setResults(STATIC_PAGES.slice(0, 7));
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults(STATIC_PAGES.slice(0, 7));
      return;
    }
    setLoading(true);
    const lower = q.toLowerCase();
    const pageResults = STATIC_PAGES.filter(
      (p) =>
        p.title.toLowerCase().includes(lower) ||
        p.subtitle.toLowerCase().includes(lower),
    );

    try {
      const res = await fetch(`/api/v1/search?q=${encodeURIComponent(q)}&limit=6`);
      if (res.ok) {
        const data = await res.json() as {
          cases?: Array<{ id: string; case_number?: string; fir_number?: string; title: string; status: string; priority_score: number }>;
          sections?: Array<{ id: string; section_number: string; section_name: string; law_type: string }>;
          warrants?: Array<{ id: string; accused_name: string; warrant_type: string; status: string }>;
          persons?: Array<{ id: string; subject_name?: string; full_name?: string; category?: string; current_status?: string }>;
        };
        const apiResults: ResultItem[] = [
          ...(data.cases ?? []).map((c) => ({
            id: c.id,
            type: "case" as const,
            title: `${c.case_number ?? c.fir_number ?? "—"} — ${c.title}`,
            subtitle: `Case · ${c.status} · Priority ${c.priority_score}`,
            href: `/cases/${c.id}`,
            icon: "◈",
            color: c.priority_score > 85 ? "#FF2D55" : c.priority_score > 60 ? "#FF9500" : "#00D4FF",
          })),
          ...(data.sections ?? []).map((s) => ({
            id: s.id,
            type: "section" as const,
            title: `${s.law_type} §${s.section_number} — ${s.section_name}`,
            subtitle: "Law section",
            href: `/law-reference?section=${s.law_type}-${s.section_number}`,
            icon: "⬡",
            color: "#1E90FF",
          })),
          ...(data.warrants ?? []).map((w) => ({
            id: w.id,
            type: "warrant" as const,
            title: `Warrant — ${w.accused_name}`,
            subtitle: `${w.warrant_type} · ${w.status}`,
            href: `/warrants`,
            icon: "◆",
            color: "#FF9500",
          })),
          ...(data.persons ?? []).map((p) => ({
            id: p.id,
            type: "person" as const,
            title: p.subject_name ?? p.full_name ?? "Unknown",
            subtitle: `${p.category ?? "Person"} · ${p.current_status ?? ""}`,
            href: `/persons/${p.id}`,
            icon: "◉",
            color: "#FF9500",
          })),
        ];
        setResults([...pageResults, ...apiResults].slice(0, 10));
      } else {
        setResults(pageResults.slice(0, 7));
      }
    } catch {
      setResults(pageResults.slice(0, 7));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => search(query), 200);
    return () => clearTimeout(searchTimeoutRef.current);
  }, [query, search]);

  const navigate = (item: ResultItem) => {
    router.push(item.href);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    }
    if (e.key === "Enter" && results[selectedIndex]) {
      navigate(results[selectedIndex]);
    }
    if (e.key === "Escape") setOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-start justify-center pt-[14vh]"
      style={{ background: "rgba(4,13,26,0.85)", backdropFilter: "blur(8px)" }}
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-[600px] mx-4 rounded-2xl overflow-hidden"
        style={{
          background: "#071426",
          border: "0.5px solid rgba(0,212,255,0.25)",
          boxShadow: "0 24px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,212,255,0.05)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[rgba(0,212,255,0.12)]">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="rgba(0,212,255,0.55)" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            onKeyDown={handleKeyDown}
            placeholder="Search cases, warrants, sections, persons..."
            className="flex-1 bg-transparent text-[14px] text-white placeholder-[rgba(255,255,255,0.3)] outline-none font-sans"
          />
          {loading && (
            <div className="w-3 h-3 rounded-full border border-[rgba(0,212,255,0.4)] border-t-[#00D4FF] animate-spin" />
          )}
          <kbd className="text-micro font-mono text-[rgba(255,255,255,0.25)] bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] px-1.5 py-0.5 rounded">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="py-1.5 max-h-[400px] overflow-y-auto">
          {!query && (
            <div className="px-4 py-1.5 text-micro font-mono text-[rgba(0,212,255,0.4)] tracking-wider">
              QUICK NAVIGATION
            </div>
          )}

          {results.length === 0 && query && (
            <div className="px-4 py-8 text-center text-[13px] text-[rgba(255,255,255,0.3)]">
              No results for &ldquo;{query}&rdquo;
            </div>
          )}

          {results.map((item, i) => (
            <button
              key={item.id}
              onClick={() => navigate(item)}
              onMouseEnter={() => setSelectedIndex(i)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                i === selectedIndex
                  ? "bg-[rgba(0,212,255,0.08)]"
                  : "hover:bg-[rgba(255,255,255,0.03)]"
              }`}
            >
              <span
                style={{ color: item.color ?? "#00D4FF" }}
                className="text-[15px] w-5 flex-shrink-0 text-center"
              >
                {item.icon}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] text-[rgba(255,255,255,0.85)] truncate">
                  {item.title}
                </div>
                <div className="text-micro font-mono text-[rgba(255,255,255,0.35)] truncate">
                  {item.subtitle}
                </div>
              </div>
              <span className="text-micro font-mono text-[rgba(255,255,255,0.2)] bg-[rgba(255,255,255,0.05)] px-1.5 py-0.5 rounded capitalize">
                {item.type}
              </span>
            </button>
          ))}
        </div>

        {/* Footer hints */}
        <div className="px-4 py-2 border-t border-[rgba(0,212,255,0.08)] flex items-center gap-4">
          <span className="text-micro font-mono text-[rgba(255,255,255,0.25)]">↑↓ navigate</span>
          <span className="text-micro font-mono text-[rgba(255,255,255,0.25)]">↵ open</span>
          <span className="text-micro font-mono text-[rgba(255,255,255,0.25)]">esc close</span>
        </div>
      </div>
    </div>
  );
}
