import { useEffect, useRef, useState } from "react";
import { MessageSquareText, History } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../../components/ui/dropdown-menu";
import { useAuthStore } from "../../stores/authStore";
import { useDemoTasks } from "../admin-dashboard/demoTaskContext";
import { useStaffNotes } from "./staffNotesContext";
import { teamTime } from "./teamData";

/** Both entry points consume the layout's one notes store and detail dialog. */
export function StaffNotesMenu({ hero = false }: { hero?: boolean }) {
  const navigate = useNavigate();
  const role = useAuthStore(s => s.role);
  const live = useStaffNotes();
  const demo = useDemoTasks();
  const [selectedDemo, setSelectedDemo] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const previousCount = useRef<number | null>(null);
  const count = role === "staff"
    ? live ? live.count : demo ? demo.tasks.filter(note => !note.readAt && !note.completedAt).length : null
    : null;
  const hasUnread = count !== null && count > 0;
  useEffect(() => {
    const increased = count !== null && count > 0 && (previousCount.current === null || count > previousCount.current);
    if (count !== null) previousCount.current = count;
    if (!hero || !increased || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = trigger.current?.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.025)" }, { transform: "scale(1)" }],
      { duration: 600, iterations: 2, easing: "ease-in-out" },
    );
    return () => animation?.cancel();
  }, [count, hero]);
  if ((!live && !demo) || (hero && role !== "staff")) return null;
  const countError = live?.countError;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} type="button" variant="ghost" aria-label="Catatan Admin" title="Catatan Admin"
          data-testid={hero ? "staff-task-notice" : "staff-notes-navbar"}
          className={hero
            ? `admin-staff-note-trigger relative min-h-11 w-fit gap-2 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm ${hasUnread ? "is-unread" : ""}`
            : "relative size-11 min-h-11 rounded-lg !border-0 !bg-transparent !p-0 !text-foreground !shadow-none !transform-none hover:!text-primary data-[state=open]:!text-primary focus-visible:ring-2 focus-visible:ring-primary/30"}>
          <MessageSquareText aria-hidden="true" className="size-[1.15rem] shrink-0" />
          {hero ? <span>{countError ? "Catatan belum tersedia" : count === null && role === "staff" ? "Memuat catatan…" : hasUnread ? `${count} catatan baru` : "Catatan Admin"}</span>
            : hasUnread ? <span className="absolute right-0 top-0 min-w-4 rounded-full bg-primary px-1 text-xs font-bold text-white" aria-label={`${count} catatan belum dibaca`}>{count > 99 ? "99+" : count}</span>
            : countError ? <span className="absolute right-0 top-0 rounded-full bg-amber-100 px-1 text-xs text-amber-900" aria-label="Jumlah catatan belum tersedia">!</span> : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="admin-theme w-80 max-w-[calc(100vw-2rem)] border border-border p-0 shadow-lg" sideOffset={8}>
        <DropdownMenuLabel className="px-3 py-3 text-sm font-semibold">Catatan Admin</DropdownMenuLabel>
        <DropdownMenuSeparator className="m-0" />
        <div className="max-h-80 overflow-y-auto px-2 py-2">
          {live ? <>
            {live.header.loading && <p role="status" className="p-3 text-xs text-muted-foreground">Memuat catatan…</p>}
            {live.role === "staff" && <p role="status" aria-atomic="true" className="px-3 py-2 text-xs text-muted-foreground">{countError ? "Jumlah belum dibaca belum tersedia. Coba muat ulang." : count === null ? "Memuat jumlah belum dibaca…" : hasUnread ? `${count} catatan belum dibaca.` : "Tidak ada catatan belum dibaca."}</p>}
            {live.header.error && <p role="alert" className="p-3 text-xs text-destructive">{live.header.error}</p>}
            {(live.header.error || countError) && <DropdownMenuItem onSelect={event => { event.preventDefault(); void live.refresh(); }} asChild><button type="button" className="min-h-11 w-full cursor-pointer">Coba lagi catatan</button></DropdownMenuItem>}
            {!live.header.loading && !live.header.error && live.header.ids.length === 0 && <p className="p-3 text-sm text-muted-foreground">Belum ada catatan.</p>}
            {live.header.ids.map(id => { const note = live.entities[id]; return <DropdownMenuItem key={id} className="my-1 min-h-11 cursor-pointer items-start rounded-lg p-3" onSelect={() => void live.open(id)}>
              <div className="min-w-0 whitespace-normal [overflow-wrap:anywhere]"><p className="text-sm font-semibold">{note.title}</p><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{note.body}</p><p className="mt-2 text-xs text-muted-foreground">Dari {note.sender_name} · {teamTime(note.sent_at)}</p><p className="mt-1 text-xs font-medium text-primary">{note.read_at ? "Sudah dibaca" : "Belum dibaca"}</p></div>
            </DropdownMenuItem>; })}
          </> : <>
            {demo?.loading && <p role="status" className="p-3 text-xs text-muted-foreground">Memuat catatan…</p>}
            {demo?.error && <p role="alert" className="p-3 text-xs text-destructive">{demo.error}</p>}
            {demo?.tasks.map(note => <DropdownMenuItem key={note.id} className="my-1 min-h-11 cursor-pointer items-start rounded-lg p-3" onSelect={event => { event.preventDefault(); if (role === "staff") void demo.markRead(note.id).then(() => setSelectedDemo(note.id)).catch(() => {}); else setSelectedDemo(note.id); }}>
              <div className="min-w-0 whitespace-normal [overflow-wrap:anywhere]"><p className="text-sm font-semibold">{note.title}</p><p className="mt-1 text-xs text-muted-foreground">{note.message}</p><p className="mt-2 text-xs text-muted-foreground">Dari {note.assignedBy}{note.readAt ? " · Dibaca (demo tersimpan)" : " · Belum dibaca"}{selectedDemo === note.id && role === "admin" ? " · Preview instruksi" : ""}</p></div>
            </DropdownMenuItem>)}
          </>}
        </div>
        <DropdownMenuSeparator className="m-0" />
        <DropdownMenuItem className="min-h-11 cursor-pointer px-3 text-sm font-semibold text-primary" onSelect={() => navigate("/admin/reports?view=team&tab=tasks")}><History aria-hidden="true" />Lihat riwayat catatan</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
