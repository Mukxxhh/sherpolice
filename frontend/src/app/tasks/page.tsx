"use client";

import { useEffect, useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type TaskRow = {
  id: string;
  title: string;
  due_date: string;
  priority: string;
  status: string;
  task_type: string | null;
};

export default function TasksPage() {
  const { token } = useRequireAuth();
  const [tasks, setTasks] = useState<TaskRow[] | null>(null);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));

  function load() {
    if (!token) return;
    apiFetch<TaskRow[]>("/api/v1/tasks?status=open", { token }).then(setTasks).catch(() => setTasks([]));
  }

  useEffect(load, [token]);

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    await apiFetch("/api/v1/tasks", {
      method: "POST",
      token,
      body: JSON.stringify({ title, due_date: dueDate, priority: "medium" }),
    });
    setTitle("");
    load();
  }

  async function complete(id: string) {
    if (!token) return;
    await apiFetch(`/api/v1/tasks/${id}/complete`, {
      method: "PUT",
      token,
      body: JSON.stringify({}),
    });
    load();
  }

  if (!token) return null;

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>Tasks</h1>
      <form onSubmit={createTask} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task title"
          style={{ flex: 1, minWidth: 200, padding: 10, borderRadius: 8, border: "1px solid #3D4F6B", background: "#0A1628", color: "#fff" }}
        />
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={{ padding: 10, borderRadius: 8, border: "1px solid #3D4F6B", background: "#0A1628", color: "#fff" }} />
        <button type="submit" style={{ padding: "10px 14px", borderRadius: 8, border: "none", background: "#00D4FF", cursor: "pointer" }}>
          Add
        </button>
      </form>
      {!tasks ? <p style={{ color: "#8E9BB5" }}>Loading…</p> : null}
      {tasks?.length === 0 ? <p style={{ color: "#8E9BB5" }}>No open tasks.</p> : null}
      {tasks?.map((t) => (
        <div key={t.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: 12, marginBottom: 8, borderRadius: 10, border: "1px solid #3D4F6B", background: "#0A1628" }}>
          <div>
            <strong>{t.title}</strong>
            <div style={{ fontSize: 12, color: "#8E9BB5", marginTop: 4 }}>
              Due {t.due_date} · {t.priority}
            </div>
          </div>
          <button type="button" onClick={() => complete(t.id)} style={{ padding: "6px 10px", borderRadius: 8, border: "none", background: "#30D158", cursor: "pointer" }}>
            Done
          </button>
        </div>
      ))}
      <AdvisoryFooter />
    </AppShell>
  );
}
