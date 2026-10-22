import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuthStore } from "../../stores/authStore";
import { getDashboardPreview } from "../admin-dashboard/dashboardPreview";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { createTeamApi } from "./teamApi";
import {
  mergeNotes,
  teamError,
  type NoteInput,
  type StaffNote,
  type TeamRole,
} from "./teamData";
import {
  StaffNotesContext,
  useStaffNotes,
  type NoteList,
} from "./staffNotesContext";
import { TeamError } from "./teamUi";
import { teamTime } from "./teamData";

const emptyList = (): NoteList => ({
  ids: [],
  count: 0,
  pages: 1,
  loading: true,
  error: "",
});
export function StaffNotesProvider({ children }: { children: ReactNode }) {
  const token = useAuthStore((s) => s.accessToken),
    role = useAuthStore((s) => s.role),
    user = useAuthStore((s) => s.userId);
  if (getDashboardPreview(role) || !role || !token) return children;
  return (
    <LiveNotes key={`${user}:${role}:${token}`} token={token} role={role}>
      {children}
    </LiveNotes>
  );
}
function LiveNotes({
  children,
  token,
  role,
}: {
  children: ReactNode;
  token: string;
  role: TeamRole;
}) {
  const lifetime = useRef(new AbortController());
  const api = useMemo(
    () => createTeamApi(token, role, () => lifetime.current.signal),
    [token, role],
  );
  const [entities, setEntities] = useState<Record<string, StaffNote>>({});
  const [header, setHeader] = useState(emptyList),
    [history, setHistory] = useState(emptyList);
  const [count, setCount] = useState<number | null>(null),
    [countError, setCountError] = useState(""),
    [countLoading, setCountLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null),
    [detailReady, setDetailReady] = useState(false),
    [detailError, setDetailError] = useState("");
  const [readStates, setReadStates] = useState<
    Record<string, { loading: boolean; error: string }>
  >({});
  const headVersion = useRef(0),
    countVersion = useRef(0),
    historyVersion = useRef(0),
    detailVersion = useRef(0);
  const selectedRef = useRef<string | null>(null),
    readPending = useRef(new Set<string>()),
    historyPage = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (lifetime.current.signal.aborted)
      lifetime.current = new AbortController();
    const controller = lifetime.current;
    const versions = [headVersion, countVersion, historyVersion, detailVersion];
    return () => {
      controller.abort();
      versions.forEach((version) => version.current++);
    };
  }, []);
  const remember = useCallback(
    (items: StaffNote[]) => setEntities((old) => mergeNotes(old, items)),
    [],
  );
  const refreshCount = useCallback(async () => {
    if (role !== "staff") return;
    const version = ++countVersion.current;
    setCountLoading(true);
    try {
      const value = await api.count();
      if (api.active() && version === countVersion.current) {
        setCount(value);
        setCountError("");
      }
    } catch (e) {
      if (api.active() && version === countVersion.current) {
        setCount(null);
        setCountError(teamError(e));
      }
    } finally {
      if (api.active() && version === countVersion.current)
        setCountLoading(false);
    }
  }, [api, role]);
  const loadHistory = useCallback(
    async (page: number) => {
      historyPage.current = page;
      const version = ++historyVersion.current;
      setHistory((old) => ({ ...old, loading: true, error: "" }));
      try {
        const data = await api.notes(page);
        if (api.active() && version === historyVersion.current) {
          remember(data.items);
          setHistory({
            ids: data.items.map((n) => n.id),
            count: data.count,
            pages: data.pages,
            loading: false,
            error: "",
            page,
          });
        }
      } catch (e) {
        if (api.active() && version === historyVersion.current)
          setHistory((old) => ({
            ...old,
            loading: false,
            error: teamError(e),
          }));
      }
    },
    [api, remember],
  );
  const refreshHeader = useCallback(async () => {
    const version = ++headVersion.current;
    setHeader((old) => ({ ...old, loading: true }));
    try {
      const data = await api.notes(1, 5);
      if (api.active() && version === headVersion.current) {
        remember(data.items);
        setHeader({
          ids: data.items.map((n) => n.id),
          count: data.count,
          pages: data.pages,
          loading: false,
          error: "",
        });
      }
    } catch (e) {
      if (api.active() && version === headVersion.current)
        setHeader((old) => ({ ...old, loading: false, error: teamError(e) }));
    }
  }, [api, remember]);
  const refresh = useCallback(async () => {
    await Promise.all([
      refreshHeader(),
      refreshCount(),
      ...(historyPage.current ? [loadHistory(historyPage.current)] : []),
    ]);
  }, [refreshHeader, refreshCount, loadHistory]);
  useEffect(() => {
    void refresh();
    const visibleRefresh = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const interval = window.setInterval(visibleRefresh, 45000);
    window.addEventListener("focus", visibleRefresh);
    document.addEventListener("visibilitychange", visibleRefresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", visibleRefresh);
      document.removeEventListener("visibilitychange", visibleRefresh);
    };
  }, [refresh]);
  const open = useCallback(
    async (id: string) => {
      const version = ++detailVersion.current;
      selectedRef.current = id;
      setSelected(id);
      setDetailReady(false);
      setDetailError("");
      try {
        const note = await api.note(id);
        if (api.active() && version === detailVersion.current) {
          remember([note]);
          setDetailReady(true);
        }
      } catch (e) {
        if (api.active() && version === detailVersion.current)
          setDetailError(teamError(e));
      }
    },
    [api, remember],
  );
  const close = useCallback(() => {
    detailVersion.current++;
    selectedRef.current = null;
    setSelected(null);
    setDetailReady(false);
  }, []);
  const markRead = useCallback(
    async (noteId?: string) => {
      const id = noteId || selectedRef.current;
      if (
        !id ||
        role !== "staff" ||
        readPending.current.has(id) ||
        !api.active()
      )
        return;
      readPending.current.add(id);
      setReadStates((old) => ({ ...old, [id]: { loading: true, error: "" } }));
      try {
        const note = await api.readNote(id);
        if (api.active()) {
          remember([note]);
          await refreshCount();
        }
      } catch (e) {
        if (api.active())
          setReadStates((old) => ({
            ...old,
            [id]: { loading: true, error: teamError(e) },
          }));
      } finally {
        readPending.current.delete(id);
        if (api.active())
          setReadStates((old) => ({
            ...old,
            [id]: { ...old[id], loading: false },
          }));
      }
    },
    [api, role, remember, refreshCount],
  );
  const create = useCallback(
    async (input: NoteInput) => {
      const note = await api.createNote(input);
      if (!api.active()) return;
      remember([note]);
      await refresh();
    },
    [api, remember, refresh],
  );
  return (
    <StaffNotesContext.Provider
      value={{
        api,
        role,
        entities,
        header,
        history,
        count,
        countError,
        countLoading,
        selected,
        detailReady,
        detailError,
        readError: selected ? readStates[selected]?.error || "" : "",
        reading: selected ? readStates[selected]?.loading || false : false,
        readStates,
        refresh,
        loadHistory,
        open,
        close,
        markRead,
        create,
      }}
    >
      {children}
      <NoteDialog />
    </StaffNotesContext.Provider>
  );
}
function NoteDialog() {
  const state = useStaffNotes()!;
  const note =
    state.selected && state.detailReady ? state.entities[state.selected] : null;
  return (
    <Dialog
      open={!!state.selected}
      onOpenChange={(open) => {
        if (!open) state.close();
      }}
    >
      <DialogContent className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="[overflow-wrap:anywhere]">
            {note?.title || "Catatan untuk Staff"}
          </DialogTitle>
          <DialogDescription>
            {note
              ? `Dari ${note.sender_name} · ${teamTime(note.sent_at)}`
              : "Memuat isi catatan."}
          </DialogDescription>
        </DialogHeader>
        {state.detailError ? (
          <TeamError
            message={state.detailError}
            retry={() => void state.open(state.selected!)}
          />
        ) : note ? (
          <DisplayedNote key={note.id} note={note} />
        ) : (
          <p role="status">Memuat catatan…</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
function DisplayedNote({ note }: { note: StaffNote }) {
  const { role, markRead, readError, reading } = useStaffNotes()!;
  // Only a successfully mounted detail body may trigger read; dropdown/list never does.
  useEffect(() => {
    if (role !== "staff" || note.read_at) return;
    const frame = requestAnimationFrame(() => void markRead());
    return () => cancelAnimationFrame(frame);
  }, [note.id, note.read_at, role, markRead]);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
        Untuk {note.recipient_name}
      </p>
      <p className="whitespace-pre-wrap text-sm leading-7 [overflow-wrap:anywhere]">
        {note.body}
      </p>
      <p role="status" className="text-sm text-muted-foreground">
        {note.read_at
          ? "Sudah dibaca"
          : reading
            ? "Menyimpan status dibaca…"
            : "Belum dibaca"}
      </p>
      {!note.read_at && readError && (
        <TeamError
          message={readError}
          retry={() => void markRead()}
          label="Coba tandai dibaca lagi"
        />
      )}
    </div>
  );
}
