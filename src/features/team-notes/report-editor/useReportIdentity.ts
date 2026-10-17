import { useCallback, useEffect, useRef, useState } from "react";
import type { ReportIdentity } from "../../../utils/reportFormats";
import { useStaffNotes } from "../staffNotesContext";
import { teamError } from "../teamData";

// Format may change without a new login. Keep the old draft visible, but never
// authorize a save from cached identity or replace a filled form automatically.
export function useReportIdentity() {
  const { api } = useStaffNotes()!;
  const [identity, setIdentity] = useState<ReportIdentity>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const requests = useRef({ sequence: 0 }).current;
  const refresh = useCallback(async () => {
    const request = ++requests.sequence;
    setLoading(true);
    try {
      const account = await api.editor.identity();
      if (request !== requests.sequence || !api.active()) throw new Error("Pemeriksaan akun sudah berubah. Coba kembali.");
      setIdentity(account);
      setError("");
      return account;
    } catch (failure) {
      if (request === requests.sequence && api.active()) setError(teamError(failure));
      throw failure;
    } finally {
      if (request === requests.sequence && api.active()) setLoading(false);
    }
  }, [api, requests]);
  useEffect(() => {
    const check = () => { void refresh().catch(() => {}); };
    check();
    window.addEventListener("focus", check);
    return () => { requests.sequence++; window.removeEventListener("focus", check); };
  }, [refresh, requests]);
  return { identity, error, loading, refresh };
}
