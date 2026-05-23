"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ChildColumn<T> {
  key: keyof T | string;
  label: string;
  mono?: boolean;
  color?: string | ((row: T) => string);
  render?: (row: T) => React.ReactNode;
}

export interface ChildAction {
  label: string;
  href?: string;
  onClick?: () => void;
  color?: string;
  primary?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface Props<T extends Record<string, any>> {
  title: string;
  description?: string;
  icon?: string;
  accentColor?: string;
  columns: ChildColumn<T>[];
  rows: T[];
  keyField: keyof T;
  actions?: ChildAction[];
  rowHref?: (row: T) => string;
  searchFields?: (keyof T)[];
  emptyMessage?: string;
  stats?: { label: string; value: string | number; color?: string }[];
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      <div style={{ fontSize: 32, opacity: 0.2 }}>◈</div>
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "rgba(255,255,255,0.22)",
          letterSpacing: "2px",
          textTransform: "uppercase",
        }}
      >
        {message}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ChildModulePage<T extends Record<string, any>>({
  title,
  description,
  icon = "◈",
  accentColor = "#00D4FF",
  columns,
  rows,
  keyField,
  actions = [],
  rowHref,
  searchFields = [],
  emptyMessage = "NO RECORDS FOUND",
  stats,
}: Props<T>) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim() || searchFields.length === 0) return rows;
    const q = query.toLowerCase();
    return rows.filter((row) =>
      searchFields.some((f) => {
        const val = row[f];
        return typeof val === "string" && val.toLowerCase().includes(q);
      })
    );
  }, [rows, query, searchFields]);

  return (
    <div className="space-y-4 max-w-[1200px]">
      {/* ── Header ────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span style={{ color: accentColor, fontSize: 18 }}>{icon}</span>
            <h1
              style={{
                fontSize: 17,
                fontWeight: 600,
                color: "rgba(255,255,255,0.9)",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              {title}
            </h1>
          </div>
          {description && (
            <p style={{ fontSize: 13, color: "rgba(255,255,255,0.38)", lineHeight: 1.5 }}>
              {description}
            </p>
          )}
        </div>

        {/* Action buttons */}
        {actions.length > 0 && (
          <div className="flex items-center gap-2 flex-shrink-0">
            {actions.map((action, i) =>
              action.href ? (
                <Link
                  key={i}
                  href={action.href}
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 11,
                    padding: "8px 16px",
                    borderRadius: 8,
                    textDecoration: "none",
                    transition: "all 0.15s",
                    ...(action.primary
                      ? {
                          background: `${action.color ?? accentColor}22`,
                          border: `0.5px solid ${action.color ?? accentColor}55`,
                          color: action.color ?? accentColor,
                        }
                      : {
                          background: "transparent",
                          border: "0.5px solid rgba(255,255,255,0.12)",
                          color: "rgba(255,255,255,0.5)",
                        }),
                  }}
                >
                  {action.label}
                </Link>
              ) : (
                <button
                  key={i}
                  onClick={action.onClick}
                  type="button"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 11,
                    padding: "8px 16px",
                    borderRadius: 8,
                    cursor: "pointer",
                    transition: "all 0.15s",
                    ...(action.primary
                      ? {
                          background: `${action.color ?? accentColor}22`,
                          border: `0.5px solid ${action.color ?? accentColor}55`,
                          color: action.color ?? accentColor,
                        }
                      : {
                          background: "transparent",
                          border: "0.5px solid rgba(255,255,255,0.12)",
                          color: "rgba(255,255,255,0.5)",
                        }),
                  }}
                >
                  {action.label}
                </button>
              )
            )}
          </div>
        )}
      </div>

      {/* ── Stats row ──────────────────────────────────────────── */}
      {stats && stats.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.map((s, i) => (
            <div
              key={i}
              className="rounded-xl p-3.5"
              style={{
                background: "rgba(7,20,38,0.85)",
                border: `0.5px solid ${s.color ? s.color + "20" : "rgba(0,212,255,0.08)"}`,
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 10,
                  color: "rgba(255,255,255,0.3)",
                  letterSpacing: "1.5px",
                  textTransform: "uppercase",
                  marginBottom: 6,
                }}
              >
                {s.label}
              </div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontWeight: 700,
                  fontSize: 28,
                  color: s.color ?? "#00D4FF",
                  lineHeight: 1,
                }}
              >
                {s.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Search bar ─────────────────────────────────────────── */}
      {searchFields.length > 0 && (
        <div className="relative">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="2"
            className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            style={{
              width: "100%",
              maxWidth: 340,
              background: "rgba(7,20,38,0.85)",
              border: "0.5px solid rgba(0,212,255,0.12)",
              borderRadius: 8,
              padding: "9px 12px 9px 34px",
              color: "rgba(255,255,255,0.8)",
              fontFamily: "var(--font-mono)",
              fontSize: 13,
              outline: "none",
              transition: "border-color 0.2s",
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = "rgba(0,212,255,0.35)")}
            onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(0,212,255,0.12)")}
          />
          {query && (
            <span
              style={{
                marginLeft: 12,
                fontFamily: "var(--font-mono)",
                fontSize: 11,
                color: "rgba(255,255,255,0.25)",
              }}
            >
              {filtered.length} of {rows.length}
            </span>
          )}
        </div>
      )}

      {/* ── Table ──────────────────────────────────────────────── */}
      <div
        className="rounded-xl overflow-hidden"
        style={{ border: "0.5px solid rgba(0,212,255,0.08)" }}
      >
        {/* Header */}
        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
            background: "rgba(0,212,255,0.025)",
            borderBottom: "0.5px solid rgba(0,212,255,0.07)",
            padding: "10px 16px",
          }}
        >
          {columns.map((col) => (
            <div
              key={String(col.key)}
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 10,
                color: "rgba(0,212,255,0.45)",
                letterSpacing: "1.2px",
                textTransform: "uppercase",
              }}
            >
              {col.label}
            </div>
          ))}
        </div>

        {/* Rows */}
        {filtered.length === 0 ? (
          <EmptyState message={emptyMessage} />
        ) : (
          filtered.map((row, ri) => {
            const rowContent = (
              <div
                className="grid"
                style={{
                  gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
                  padding: "12px 16px",
                  borderBottom: ri < filtered.length - 1 ? "0.5px solid rgba(255,255,255,0.04)" : "none",
                  transition: "background 0.12s",
                  cursor: rowHref ? "pointer" : "default",
                }}
                onMouseOver={(e) => {
                  if (rowHref) (e.currentTarget as HTMLElement).style.background = "rgba(0,212,255,0.025)";
                }}
                onMouseOut={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "transparent";
                }}
              >
                {columns.map((col) => {
                  const val = row[col.key as keyof T] as unknown;
                  const color =
                    typeof col.color === "function"
                      ? col.color(row)
                      : col.color;

                  return (
                    <div
                      key={String(col.key)}
                      style={{
                        fontFamily: col.mono ? "var(--font-mono)" : undefined,
                        fontSize: 13,
                        color: color ?? "rgba(255,255,255,0.75)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        paddingRight: 12,
                      }}
                    >
                      {col.render ? col.render(row) : String(val ?? "—")}
                    </div>
                  );
                })}
              </div>
            );

            return rowHref ? (
              <Link
                key={String(row[keyField])}
                href={rowHref(row)}
                style={{ textDecoration: "none", display: "block" }}
              >
                {rowContent}
              </Link>
            ) : (
              <div key={String(row[keyField])}>{rowContent}</div>
            );
          })
        )}
      </div>

      {/* Row count footer */}
      {filtered.length > 0 && (
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color: "rgba(255,255,255,0.2)",
            textAlign: "right",
            paddingRight: 4,
          }}
        >
          {filtered.length} record{filtered.length !== 1 ? "s" : ""}
        </div>
      )}
    </div>
  );
}
