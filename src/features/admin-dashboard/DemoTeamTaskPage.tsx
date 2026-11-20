import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "../../layouts/AdminLayout";
import { useDemoTasks } from "./demoTaskContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { TeamNotesDashboard } from "../team-notes/TeamNotesDashboard";
import { useStaffNotes } from "../team-notes/staffNotesContext";
import { TeamReportsPanel } from "../team-notes/TeamReportsPanel";
import { StaffNotesPanel } from "../team-notes/StaffNotesPanel";
import { HotelWorkspace } from "../team-notes/hotel/HotelWorkspace";
import type { TeamApi } from "../team-notes/teamApi";
import "../team-notes/team-workspace.css";

export function DemoTeamTaskPage() {
  return (
    <AdminLayout>
      <TeamWorkspace />
    </AdminLayout>
  );
}

function TeamWorkspace() {
  const live = useStaffNotes();
  const [params, setParams] = useSearchParams();
  const [hotelAccess, setHotelAccess] = useState<{
    owner: TeamApi;
    allowed: boolean;
  }>();
  const hotelApi = live?.api;
  useEffect(() => {
    if (!hotelApi) return;
    let active = true;
    let sequence = 0;
    const check = () => {
      const request = ++sequence;
      void hotelApi.editor
        .identity()
        .then((identity) => {
          if (active && request === sequence && hotelApi.active())
            setHotelAccess({
              owner: hotelApi,
              allowed:
                identity.role === "admin" || identity.report_format === "hotel",
            });
        })
        .catch(() => {
          if (active && request === sequence && hotelApi.active())
            setHotelAccess({ owner: hotelApi, allowed: false });
        });
    };
    check();
    window.addEventListener("focus", check);
    return () => {
      active = false;
      window.removeEventListener("focus", check);
    };
  }, [hotelApi]);
  const tab =
    params.get("tab") === "tasks" || params.has("task")
      ? "tasks"
      : live && params.get("tab") === "hotel"
        ? "hotel"
        : "notes";
  const tabs = [
    ["notes", live ? "Laporan Tim" : "Catatan Lapangan"],
    ...(live &&
    (tab === "hotel" ||
      (hotelAccess?.owner === hotelApi && hotelAccess?.allowed))
      ? [["hotel", "Data Hotel"]]
      : []),
    ["tasks", live ? "Catatan untuk Staff" : "Tugas"],
  ];
  const editing =
    !!live &&
    tab === "notes" &&
    params.get("compose") === "1" &&
    !params.get("report");
  const selectTab = (value: string) => {
    const next = new URLSearchParams(params);
    next.set("tab", value);
    next.delete("task");
    setParams(next);
  };
  // Keep the report workspace mounted across editor -> saved detail transitions.
  return (
    <div className="team-workspace min-w-0 space-y-6">
      <header className={editing ? "hidden" : "team-workspace-hero"}>
        <p className="text-xs text-muted-foreground">Sistem / Tim</p>
        <h1 className="mt-1">Tugas & Laporan Tim</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {live
            ? "Laporan kegiatan dan catatan pribadi untuk koordinasi tim."
            : "Catatan lapangan, rincian operasional, dan tugas tim dalam satu ruang kerja."}
        </p>
      </header>
      <div
        role="tablist"
        aria-label="Bagian tim"
        className={
          editing ? "hidden" : "team-workspace-tabs flex flex-wrap gap-2"
        }
      >
        {tabs.map(([value, label], index) => (
          <button
            key={value}
            role="tab"
            type="button"
            tabIndex={tab === value ? 0 : -1}
            onKeyDown={(event) => {
              if (
                ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
              ) {
                event.preventDefault();
                const next =
                  tabs[
                    event.key === "Home"
                      ? 0
                      : event.key === "End"
                        ? tabs.length - 1
                        : (index +
                            (event.key === "ArrowRight" ? 1 : -1) +
                            tabs.length) %
                          tabs.length
                  ][0];
                selectTab(next);
                document.getElementById(`team-tab-${next}`)?.focus();
              }
            }}
            aria-selected={tab === value}
            aria-controls={`team-${value}`}
            id={`team-tab-${value}`}
            className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${tab === value ? "bg-primary text-white" : "bg-muted text-foreground hover:bg-accent"}`}
            onClick={() => selectTab(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <section
        role={editing ? undefined : "tabpanel"}
        id={`team-${tab}`}
        aria-labelledby={editing ? undefined : `team-tab-${tab}`}
      >
        {live ? (
          tab === "notes" ? (
            <TeamReportsPanel />
          ) : tab === "hotel" ? (
            <HotelWorkspace />
          ) : (
            <StaffNotesPanel />
          )
        ) : tab === "notes" ? (
          <TeamNotesDashboard />
        ) : (
          <DemoTeamTaskContent />
        )}
      </section>
    </div>
  );
}

function DemoTeamTaskContent() {
  const demo = useDemoTasks();
  const [params] = useSearchParams();
  const [open, setOpen] = useState(false),
    [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    message: "",
    assignedTo: 900002,
    deadline: "",
  });
  const [selected, setSelected] = useState<string | null>(params.get("task"));
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [pendingTask, setPendingTask] = useState<string | null>(null);
  if (!demo)
    return (
      <div className="admin-panel p-5">
        <p className="text-sm font-semibold">
          Layanan tugas belum terhubung ke backend.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Form pemberian tugas dan notifikasi interaktif tersedia di preview
          demo. Tidak ada tugas atau perubahan data nyata yang dikirim dari
          halaman ini.
        </p>
      </div>
    );
  const view = async (id: string) => {
    setPendingTask(id);
    try {
      if (demo.role === "staff") await demo.markRead(id);
      setSelected(id);
    } catch {
      /* Shared task error stays visible; do not mark read locally. */
    } finally {
      setPendingTask(null);
    }
  };
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Tugas Tim</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Membaca tugas tidak berarti tugas sudah selesai.
          </p>
        </div>
        {demo.role === "admin" && (
          <button
            type="button"
            className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-white"
            onClick={() => {
              setForm({
                title: "",
                message: "",
                assignedTo: 900002,
                deadline: "",
              });
              setFormError("");
              setOpen(true);
            }}
          >
            Beri Tugas
          </button>
        )}
      </header>
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}
      {demo.error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-white p-4 text-sm"
        >
          <p>{demo.error}</p>
          <button
            type="button"
            className="mt-3 min-h-11 rounded-lg bg-muted px-3"
            onClick={() => void demo.refresh()}
          >
            Coba Lagi
          </button>
        </div>
      )}
      {demo.loading && (
        <p role="status" className="text-sm text-muted-foreground">
          Memuat tugas demo…
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {demo.tasks.map((task) => (
          <article
            key={task.id}
            data-testid="team-task-card"
            className="admin-panel min-w-0 p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="!font-sans text-base font-semibold [overflow-wrap:anywhere]">
                {task.title}
              </h2>
              <span
                className={`shrink-0 rounded-full px-2 py-1 text-[0.65rem] font-semibold ${task.completedAt ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}
              >
                {task.completedAt ? "Selesai" : "Belum selesai"}
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Dari {task.assignedBy} → Staff Demo
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {task.readAt ? "Sudah dibaca" : "Belum dibaca"}
              {task.deadline
                ? ` · Tenggat ${new Date(task.deadline + "T12:00:00").toLocaleDateString("id-ID")}`
                : ""}
            </p>
            {selected === task.id && (
              <p className="mt-4 whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm [overflow-wrap:anywhere]">
                {task.message}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pendingTask === task.id}
                className="min-h-11 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-primary disabled:opacity-50"
                onClick={() => void view(task.id)}
              >
                {pendingTask === task.id ? "Memuat…" : "Buka tugas"}
              </button>
              {demo.role === "staff" && !task.completedAt && (
                <button
                  type="button"
                  disabled={!task.readAt || pendingTask === task.id}
                  className="min-h-11 rounded-lg bg-primary px-3 text-xs font-semibold text-white disabled:opacity-40"
                  onClick={async () => {
                    setPendingTask(task.id);
                    try {
                      await demo.complete(task.id);
                    } catch {
                      /* Preserve failure state. */
                    } finally {
                      setPendingTask(null);
                    }
                  }}
                >
                  Tandai selesai
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      {!demo.loading && !demo.error && !demo.tasks.length && (
        <p className="admin-panel p-6 text-sm text-muted-foreground">
          Belum ada tugas demo.
        </p>
      )}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!saving) setOpen(next);
        }}
      >
        <DialogContent className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Beri Tugas Staff</DialogTitle>
            <DialogDescription>
              Simulasi lokal bersama. Tidak mengubah harga paket, akun, atau
              database.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              if (saving) return;
              setSaving(true);
              setFormError("");
              try {
                await demo.create(form);
                setOpen(false);
                setNotice("Tugas demo berhasil dikirim.");
              } catch (failure) {
                setFormError(
                  failure instanceof Error
                    ? failure.message
                    : "Tugas gagal dikirim.",
                );
              } finally {
                setSaving(false);
              }
            }}
          >
            <div>
              <label htmlFor="task-recipient">Penerima</label>
              <select
                id="task-recipient"
                value={form.assignedTo}
                onChange={(event) =>
                  setForm({ ...form, assignedTo: Number(event.target.value) })
                }
                disabled={saving}
                className="min-h-11 rounded-lg border border-input"
              >
                <option value="900002">Staff Demo</option>
              </select>
            </div>
            <div>
              <label htmlFor="task-title">Judul tugas</label>
              <input
                id="task-title"
                required
                maxLength={120}
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                disabled={saving}
                className="min-h-11 rounded-lg border border-input"
              />
            </div>
            <div>
              <label htmlFor="task-message">Instruksi</label>
              <textarea
                id="task-message"
                required
                maxLength={1000}
                value={form.message}
                onChange={(event) =>
                  setForm({ ...form, message: event.target.value })
                }
                disabled={saving}
                className="min-h-28 rounded-lg border border-input"
              />
            </div>
            <div>
              <label htmlFor="task-deadline">Tenggat (opsional)</label>
              <input
                id="task-deadline"
                type="date"
                value={form.deadline}
                onChange={(event) =>
                  setForm({ ...form, deadline: event.target.value })
                }
                disabled={saving}
                className="min-h-11 rounded-lg border border-input"
              />
            </div>
            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                className="min-h-11 rounded-lg border border-border bg-white px-4"
                onClick={() => setOpen(false)}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Mengirim…" : "Kirim Tugas Demo"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
