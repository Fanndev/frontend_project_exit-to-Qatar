import { useEffect, useState } from "react";
import { useAuthStore } from "../stores/authStore";
import useStaffStore from "../stores/staffStore";
import type { StaffResult } from "../types/staff";

export function useStaffAccount(id: number | null) {
  const token = useAuthStore(state => state.accessToken);
  const role = useAuthStore(state => state.role);
  const load = useStaffStore(state => state.getDataById);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ id: number; token: string; role: string | null; attempt: number; result: StaffResult } | null>(null);

  useEffect(() => {
    if (id === null || !token || !role) return;
    const controller = new AbortController();
    void load(id, controller.signal).then(result => {
      if (!controller.signal.aborted) setLoaded({ id, token, role, attempt, result });
    });
    return () => controller.abort();
  }, [id, token, role, attempt, load]);

  const matches = loaded?.id === id && loaded.token === token && loaded.role === role && loaded.attempt === attempt;
  return { result: matches ? loaded.result : null, loading: id !== null && !matches,
    retry: () => setAttempt(value => value + 1) };
}
