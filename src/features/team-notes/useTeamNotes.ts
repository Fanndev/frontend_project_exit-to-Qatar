import { useCallback, useEffect, useRef, useState } from "react";
import { readTeamNotes, type NoteInput, type TeamNote } from "./notesData";

export function useTeamNotes(enabled: boolean) {
  const [notes, setNotes] = useState<TeamNote[] | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    if (!enabled) return;
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    setLoading(true);
    try {
      const response = await fetch("/__dashboard_demo/notes", { signal: controller.signal });
      if (!response.ok) throw new Error("Catatan belum dapat dimuat. Coba lagi.");
      const next = readTeamNotes(await response.json());
      if (!controller.signal.aborted) { setNotes(next); setError(null); }
    } catch (failure) { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Catatan gagal dimuat."); }
    finally { if (!controller.signal.aborted) setLoading(false); }
  }, [enabled]);
  useEffect(() => { void refresh(); return () => request.current?.abort(); }, [refresh]);
  const create = async (input: NoteInput) => {
    if (!enabled) throw new Error("Layanan catatan backend belum tersedia.");
    const response = await fetch("/__dashboard_demo/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || "Catatan gagal disimpan.");
    await refresh();
  };
  return { notes, loading, error, refresh, create };
}
