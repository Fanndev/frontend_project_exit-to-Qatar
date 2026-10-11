import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../services/axios";
import type { AccountRole } from "../../types/auth";
import { readDashboardSnapshot, type DashboardSnapshot } from "./dashboardData";

export function useDashboard(role: AccountRole) {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);
    setRefreshVersion((value) => value + 1);
    try {
      const response = await api.get("/v1/admin/reports/dashboard/", {
        signal: controller.signal,
      });
      const next = readDashboardSnapshot(response.data, role);
      if (!controller.signal.aborted) setSnapshot(next);
    } catch (failure) {
      if (!controller.signal.aborted) {
        const status = (failure as { response?: { status: number } }).response
          ?.status;
        setError(
          status === 403
            ? "Akses dashboard ditolak oleh server."
            : "Dashboard belum dapat dimuat. Periksa koneksi lalu coba lagi.",
        );
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [role]);
  useEffect(() => {
    void refresh();
    return () => request.current?.abort();
  }, [refresh]);
  return { snapshot, loading, error, refresh, refreshVersion };
}
