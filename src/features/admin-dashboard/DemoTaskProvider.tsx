import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuthStore } from "../../stores/authStore";
import { getDashboardPreview } from "./dashboardPreview";
import { DemoTaskContext, type DemoTask } from "./demoTaskContext";
import type { AccountRole } from "../../types/auth";

export function DemoTaskProvider({ children }: { children: ReactNode }) {
  const role = useAuthStore(state => state.role);
  if (!getDashboardPreview(role) || !role) return children;
  return <EnabledDemoTasks key={role} role={role}>{children}</EnabledDemoTasks>;
}

function EnabledDemoTasks({ role, children }: { role: AccountRole; children: ReactNode }) {
  const [tasks, setTasks] = useState<DemoTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    try {
      const response = await fetch("/__dashboard_demo/tasks", { signal: controller.signal });
      if (!response.ok) throw new Error("Tugas demo belum dapat dimuat.");
      const result = await response.json();
      if (!Array.isArray(result.tasks)) throw new Error("Data tugas demo tidak valid.");
      if (!controller.signal.aborted) { setTasks(result.tasks); setError(null); }
    } catch (failure) { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Tugas demo belum dapat dimuat."); }
    finally { if (!controller.signal.aborted) setLoading(false); }
  }, []);
  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 5000);
    const onFocus = () => void refresh(); window.addEventListener("focus", onFocus);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", onFocus); request.current?.abort(); };
  }, [refresh]);
  const mutate = async (url: string, method: string, body?: unknown) => {
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Perubahan tugas demo gagal.");
      await refresh();
    } catch (failure) { const message = failure instanceof Error ? failure.message : "Perubahan tugas demo gagal."; setError(message); throw new Error(message); }
  };
  return <DemoTaskContext.Provider value={{ role, tasks, loading, error, refresh,
    create: data => mutate("/__dashboard_demo/tasks", "POST", data),
    markRead: id => mutate(`/__dashboard_demo/tasks/${encodeURIComponent(id)}/read`, "PATCH"),
    complete: id => mutate(`/__dashboard_demo/tasks/${encodeURIComponent(id)}/complete`, "PATCH"),
  }}>{children}</DemoTaskContext.Provider>;
}
