import { useEffect, useRef } from "react";
import { CheckCheck, Mail } from "lucide-react";
import { Button } from "../../components/ui/button";
import { useStaffNotes } from "./staffNotesContext";
import { teamTime, type StaffNote } from "./teamData";

export function StaffNoteMessage({ note }: { note: StaffNote }) {
  const { role, markRead, readStates, api, selected } = useStaffNotes()!;
  const body = useRef<HTMLParagraphElement>(null);
  const read = readStates[note.id];
  useEffect(() => {
    if (role !== "staff" || note.read_at || !body.current || selected) return;
    const element = body.current;
    let attempted = false;
    // Merely loading a page or selecting a compact navigation item is not a read.
    const observe = new IntersectionObserver(
      ([entry]) => {
        if (
          entry.isIntersecting &&
          document.visibilityState === "visible" &&
          !attempted &&
          api.active()
        ) {
          attempted = true;
          observe.disconnect();
          void markRead(note.id);
        }
      },
      { rootMargin: "-100px 0px 0px 0px", threshold: 0.01 },
    );
    const reconnect = () => {
      if (!attempted && document.visibilityState === "visible") {
        observe.unobserve(element);
        observe.observe(element);
      }
    };
    observe.observe(element);
    document.addEventListener("visibilitychange", reconnect);
    return () => {
      observe.disconnect();
      document.removeEventListener("visibilitychange", reconnect);
    };
  }, [note.id, note.read_at, role, api, markRead, selected]);
  return (
    <article
      id={`note-${note.id}`}
      tabIndex={-1}
      data-testid="staff-note-card"
      className="admin-panel min-w-0 scroll-mt-28 space-y-4 p-4 focus-visible:ring-2 focus-visible:ring-primary sm:p-5"
    >
      <header className="flex min-w-0 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
          <Mail className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 space-y-1 [overflow-wrap:anywhere]">
          <p className="text-sm font-medium">
            {note.sender_name}{" "}
            <span className="text-muted-foreground">
              → {note.recipient_name}
            </span>
          </p>
          <time
            dateTime={note.sent_at}
            className="block text-xs text-muted-foreground"
          >
            {teamTime(note.sent_at)}
          </time>
          <h3 className="!font-sans text-base font-semibold leading-6">
            {note.title}
          </h3>
        </div>
      </header>
      <p
        ref={body}
        className="max-w-prose whitespace-pre-wrap text-base leading-7 [overflow-wrap:anywhere]"
      >
        {note.body}
      </p>
      <div className="border-t border-border pt-3">
        <p
          role="status"
          aria-atomic="true"
          className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
        >
          {note.read_at && (
            <CheckCheck className="size-4 text-primary" aria-hidden="true" />
          )}
          <span>
            {note.read_at
              ? "Sudah dibaca"
              : read?.loading
                ? "Menyimpan status dibaca…"
                : "Belum dibaca"}
          </span>
          {note.read_at && (
            <time dateTime={note.read_at}>{teamTime(note.read_at)}</time>
          )}
        </p>
        {!note.read_at && read?.error && (
          <div role="alert" className="mt-3 space-y-2 text-sm text-destructive">
            <p>{read.error} · Status dibaca belum tersimpan.</p>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              aria-disabled={read.loading}
              onClick={() => void markRead(note.id)}
            >
              Coba tandai dibaca lagi
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
