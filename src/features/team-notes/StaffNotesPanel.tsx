import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { useStaffNotes } from "./staffNotesContext";
import { AccountPicker } from "./AccountPicker";
import { teamError, type AccountChoice } from "./teamData";
import { TeamError, TeamPagination } from "./teamUi";
import { teamTime } from "./teamData";

export function StaffNotesPanel() {
  const state = useStaffNotes()!;
  const { loadHistory, open, history, entities, role, api } = state;
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(1),
    [compose, setCompose] = useState(false),
    [notice, setNotice] = useState("");
  const deepLink = params.get("task");
  useEffect(() => {
    void loadHistory(page);
  }, [page, loadHistory]);
  useEffect(() => {
    if (deepLink) void open(deepLink);
  }, [deepLink, open]);
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl">Catatan untuk Staff</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {role === "admin"
              ? "Riwayat catatan pribadi yang Anda kirim kepada Staff."
              : "Catatan pribadi dari Super Admin untuk Anda."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            className="min-h-11"
            type="button"
            variant="outline"
            onClick={() => void state.refresh()}
          >
            Segarkan Catatan
          </Button>
          {role === "admin" && (
            <Button
              className="min-h-11"
              type="button"
              onClick={() => setCompose(true)}
            >
              Kirim Catatan
            </Button>
          )}
        </div>
      </header>
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}
      {history.loading && <p role="status">Memuat catatan…</p>}
      {history.error && (
        <TeamError
          message={history.error}
          retry={() => {
            setPage(1);
            void loadHistory(1);
          }}
        />
      )}
      {!history.loading && !history.error && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {history.ids.map((id) => {
              const note = entities[id];
              return (
                <article
                  key={id}
                  data-testid="staff-note-card"
                  className="admin-panel min-w-0 space-y-3 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-0 text-base font-semibold [overflow-wrap:anywhere]">
                      {note.title}
                    </h3>
                    <span className="rounded-full bg-accent px-2 py-1 text-xs font-medium text-primary">
                      {note.read_at ? "Sudah dibaca" : "Belum dibaca"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
                    Dari {note.sender_name}
                    {role === "admin" ? ` → ${note.recipient_name}` : ""} ·{" "}
                    {teamTime(note.sent_at)}
                  </p>
                  <p className="line-clamp-3 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">
                    {note.body}
                  </p>
                  <Button
                    className="min-h-11"
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.delete("task");
                      setParams(next, { replace: true });
                      void open(id);
                    }}
                  >
                    Buka catatan
                  </Button>
                </article>
              );
            })}
          </div>
          {!history.ids.length && (
            <p className="admin-panel p-6 text-sm text-muted-foreground">
              {role === "admin"
                ? "Anda belum mengirim catatan."
                : "Belum ada catatan untuk Anda."}
            </p>
          )}
          <TeamPagination
            page={page}
            pages={history.pages}
            count={history.count}
            loading={history.loading}
            onChange={setPage}
          />
        </>
      )}
      {compose && role === "admin" && (
        <NoteForm
          onClose={() => setCompose(false)}
          onSave={async (input) => {
            await state.create(input);
            if (api.active()) {
              setPage(1);
              void loadHistory(1);
              setNotice("Catatan berhasil dikirim.");
            }
          }}
        />
      )}
    </div>
  );
}
function NoteForm({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (input: {
    title: string;
    body: string;
    recipient: number;
  }) => Promise<void>;
}) {
  const { api } = useStaffNotes()!;
  const [recipient, setRecipient] = useState<AccountChoice | null>(null),
    [title, setTitle] = useState(""),
    [body, setBody] = useState("");
  const [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const submitting = useRef(false);
  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value && !saving) onClose();
      }}
    >
      <DialogContent className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Kirim Catatan untuk Staff</DialogTitle>
          <DialogDescription>
            Catatan pribadi untuk satu akun Staff aktif.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (submitting.current) return;
            setError("");
            if (!recipient) {
              setError("Pilih satu penerima Staff aktif.");
              return;
            }
            submitting.current = true;
            setSaving(true);
            try {
              await onSave({ title, body, recipient: recipient.id });
              if (api.active()) onClose();
            } catch (e) {
              if (api.active()) setError(teamError(e));
            } finally {
              submitting.current = false;
              if (api.active()) setSaving(false);
            }
          }}
        >
          <AccountPicker
            recipients
            value={recipient}
            onChange={setRecipient}
            disabled={saving}
          />
          <div>
            <label htmlFor="staff-note-title">Judul catatan *</label>
            <input
              id="staff-note-title"
              required
              maxLength={120}
              value={title}
              disabled={saving}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="staff-note-body">Isi catatan *</label>
            <textarea
              id="staff-note-body"
              required
              maxLength={1000}
              value={body}
              disabled={saving}
              onChange={(e) => setBody(e.target.value)}
              className="min-h-32"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Maksimal 1.000 karakter.
            </p>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              className="min-h-11"
              type="button"
              variant="outline"
              disabled={saving}
              onClick={onClose}
            >
              Batal
            </Button>
            <Button className="min-h-11" type="submit" disabled={saving}>
              {saving ? "Mengirim…" : "Kirim Catatan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
