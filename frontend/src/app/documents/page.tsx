"use client";

import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { AdvisoryBanner } from "@/components/AdvisoryBanner";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch, getApiBase } from "@/lib/api";

type DocItem = {
  id: string;
  original_filename: string;
  processing_status: string;
  sha256_hash: string;
  extracted_text_preview?: string | null;
};

export default function DocumentsPage() {
  const { token } = useRequireAuth();
  const [items, setItems] = useState<DocItem[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{ items: DocItem[] }>("/api/v1/documents", { token });
      setItems(res.items ?? []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Load failed");
    }
  }, [token]);

  useEffect(() => {
    load();
    const pending = items.some((d) => d.processing_status === "queued" || d.processing_status === "processing");
    if (!pending) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load, items]);

  const onDrop = useCallback(
    async (files: File[]) => {
      if (!token || !files[0]) return;
      setUploading(true);
      setErr(null);
      const fd = new FormData();
      fd.append("file", files[0]);
      try {
        const base = getApiBase();
        const url = base ? `${base}/api/v1/documents/upload` : "/api/v1/documents/upload";
        const res = await fetch(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        if (!res.ok) throw new Error(await res.text());
        await load();
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [token, load],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, maxFiles: 1 });

  if (!token) return null;

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-xl font-bold text-accent-cyan">Documents</h1>
        <AdvisoryBanner />
        <div
          {...getRootProps()}
          className={`holo-panel p-8 border-dashed cursor-pointer text-center text-sm ${
            isDragActive ? "border-accent-cyan" : "border-[#3D4F6B]"
          }`}
        >
          <input {...getInputProps()} />
          {uploading ? "Uploading…" : "Drop FIR scan / PDF here (MinIO → OCR queue)"}
        </div>
        {err && <p className="text-status-critical text-sm">{err}</p>}
        <ul className="space-y-2 text-sm">
          {items.length === 0 && (
            <p className="text-text-secondary text-sm">No documents — upload FIR scan for OCR. / పత్రాలు లేవు.</p>
          )}
          {items.map((d) => (
            <li key={d.id} className="holo-panel p-3">
              <div className="flex justify-between gap-2">
                <span>{d.original_filename}</span>
                <span className="text-text-muted text-xs">
                  {d.processing_status} · SHA-256 {d.sha256_hash.slice(0, 12)}…
                </span>
              </div>
              {d.extracted_text_preview && (
                <p className="text-xs text-text-secondary mt-2 whitespace-pre-wrap border-t border-border pt-2">
                  {d.extracted_text_preview}
                </p>
              )}
            </li>
          ))}
        </ul>
        <AdvisoryFooter />
      </div>
    </AppShell>
  );
}
