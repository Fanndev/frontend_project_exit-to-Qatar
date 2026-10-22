import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../services/axios";
import { useAuthStore } from "../../stores/authStore";
import { loadPackageCatalog, type CatalogPackage } from "./packageCatalog";

export function usePackageCatalog() {
  const token = useAuthStore((s) => s.accessToken),
    role = useAuthStore((s) => s.role);
  const [catalog, setCatalog] = useState<{
    items: CatalogPackage[];
    count: number;
  } | null>(null);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const active = () =>
      !controller.signal.aborted &&
      useAuthStore.getState().accessToken === token &&
      useAuthStore.getState().role === role;
    setLoading(true);
    setError("");
    setCatalog(null);
    try {
      if (!token || !role || !active()) return;
      const next = await loadPackageCatalog(async (page) => {
        if (!active()) throw new DOMException("Sesi berubah", "AbortError");
        const response = await api.get("/v1/paket/", {
          params: { page, page_size: 100, ordering: "-created_at" },
          signal: controller.signal,
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!active()) throw new DOMException("Sesi berubah", "AbortError");
        return response.data;
      }, controller.signal);
      if (active()) setCatalog(next);
    } catch (failure) {
      if (active()) {
        const serverFailure = failure as {
          isAxiosError?: boolean;
          response?: { data?: { detail?: string; message?: string } };
        };
        setError(
          serverFailure.isAxiosError
            ? serverFailure.response?.data?.detail ||
                serverFailure.response?.data?.message ||
                "Paket belum dapat dimuat. Periksa koneksi lalu coba lagi."
            : failure instanceof Error
              ? failure.message
              : "Paket belum dapat dimuat. Coba lagi.",
        );
      }
    } finally {
      if (active()) setLoading(false);
    }
  }, [token, role]);
  useEffect(() => {
    void refresh();
    return () => request.current?.abort();
  }, [refresh]);
  return { catalog, loading, error, refresh };
}
