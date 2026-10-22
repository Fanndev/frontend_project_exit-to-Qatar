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
import { teamError, type AccountChoice, type StaffNote } from "./teamData";
import { StaffNoteMessage } from "./StaffNoteMessage";
import { TeamError, TeamPagination } from "./teamUi";
import { teamTime } from "./teamData";

export function StaffNotesPanel() {
  const state = useStaffNotes()!;
  const { loadHistory, history, entities, role, api } = state;
  const [params, setParams] = useSearchParams();
  const [compose, setCompose] = useState(false),
    [notice, setNotice] = useState("");
  const rawPage = Number(params.get("notes_page") || 1);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const deepLink = params.get("task");
  const changePage = (nextPage: number) => {
    if (nextPage === page) {
      void loadHistory(nextPage);
      return;
    }
    const next = new URLSearchParams(params);
    next.set("notes_page", String(nextPage));
    setParams(next);
  };
  useEffect(() => {
    void loadHistory(page);
  }, [page, loadHistory]);
  const hasHistory = history.page !== undefined;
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
      {history.loading && (
        <p role="status">
          {hasHistory
            ? "Memperbarui catatan… Pesan terakhir tetap ditampilkan."
            : "Memuat catatan…"}
        </p>
      )}
      {history.error && (
        <TeamError
          message={history.error}
          retry={() => {
            void loadHistory(page);
          }}
        />
      )}
      {deepLink && (
        <LinkedNote
          key={deepLink}
          id={deepLink}
          onBack={() => {
            const next = new URLSearchParams(params);
            next.delete("task");
            setParams(next);
          }}
        />
      )}
      {!deepLink && (hasHistory || (!history.loading && !history.error)) && (
        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
          {history.ids.length > 0 && (
            <nav
              aria-label="Daftar catatan halaman ini"
              className="admin-panel hidden min-w-0 space-y-2 p-4 xl:block"
            >
              <h3 className="!font-sans text-sm font-semibold">
                {role === "admin" ? "Catatan terkirim" : "Catatan masuk"}
              </h3>
              <p className="text-xs leading-5 text-muted-foreground">
                Halaman {history.page || page} · terbaru dahulu. Bukan daftar
                percakapan lengkap.
              </p>
              <ul className="divide-y divide-border">
                {history.ids.map((id) => {
                  const note = entities[id];
                  return (
                    <li key={id}>
                      <a
                        href={`#note-${id}`}
                        className="block min-h-11 space-y-1 rounded-lg p-3 text-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-primary [overflow-wrap:anywhere]"
                        onClick={(event) => {
                          event.preventDefault();
                          const target = document.getElementById(`note-${id}`);
                          target?.focus({ preventScroll: true });
                          target?.scrollIntoView({ block: "start" });
                        }}
                      >
                        <span className="block font-semibold">
                          {note.title}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {role === "admin"
                            ? note.recipient_name
                            : note.sender_name}{" "}
                          · {teamTime(note.sent_at)}
                        </span>
                        <span className="block text-xs text-primary">
                          {note.read_at ? "Sudah dibaca" : "Belum dibaca"}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
          <section
            aria-label="Timeline catatan"
            className="min-w-0 space-y-4 xl:col-start-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="!font-sans text-sm font-semibold">
                {role === "admin"
                  ? "Catatan yang Anda kirim"
                  : "Catatan masuk untuk Anda"}
              </h3>
              <span className="text-xs text-muted-foreground">
                Terbaru dahulu · dibaca bukan berarti selesai
              </span>
            </div>
            {history.ids.map((id) => (
              <StaffNoteMessage key={id} note={entities[id]} />
            ))}
            {!history.ids.length && !history.loading && !history.error && (
              <p className="admin-panel p-6 text-sm text-muted-foreground">
                {role === "admin"
                  ? "Anda belum mengirim catatan."
                  : "Belum ada catatan untuk Anda."}
              </p>
            )}
            <TeamPagination
              page={history.page || page}
              pages={history.pages}
              count={history.count}
              loading={history.loading}
              onChange={changePage}
            />
          </section>
        </div>
      )}
      {compose && role === "admin" && (
        <NoteForm
          onClose={() => setCompose(false)}
          onSave={async (input) => {
            await state.create(input);
            if (api.active()) {
              changePage(1);
              setNotice("Catatan berhasil dikirim.");
            }
          }}
        />
      )}
    </div>
  );
}
function LinkedNote({ id, onBack }: { id: string; onBack: () => void }) {
  const { api, entities } = useStaffNotes()!;
  const [note, setNote] = useState<StaffNote>(),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    void api
      .note(id)
      .then((note) => {
        if (current && api.active()) setNote(note);
      })
      .catch((e) => {
        if (current && api.active()) setError(teamError(e));
      });
    return () => {
      current = false;
    };
  }, [api, id, retry]);
  return (
    <section aria-label="Catatan dari tautan" className="min-w-0 space-y-4">
      <Button
        type="button"
        variant="outline"
        className="min-h-11"
        onClick={onBack}
      >
        Kembali ke riwayat catatan
      </Button>
      {error ? (
        <TeamError
          message={error}
          retry={() => {
            setError("");
            setNote(undefined);
            setRetry((n) => n + 1);
          }}
        />
      ) : note ? (
        <StaffNoteMessage
          note={{ ...note, read_at: entities[id]?.read_at || note.read_at }}
        />
      ) : (
        <p role="status">Memuat catatan…</p>
      )}
    </section>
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
      <DialogContent className="admin-theme team-workspace-dialog max-h-[90dvh] overflow-y-auto sm:max-w-xl">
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
