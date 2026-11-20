import { useRef, useState } from "react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import type { TeamApi } from "../teamApi";
import { teamError } from "../teamData";
import type { VisaJamaah } from "./visaApi";

export function VisaIssueDialog({
  api,
  packageId,
  rows,
  close,
  changed,
}: {
  api: TeamApi;
  packageId: number;
  rows: VisaJamaah[];
  close: () => void;
  changed: (ids: number[], complete: boolean) => void;
}) {
  const [remaining, setRemaining] = useState(rows);
  const [date, setDate] = useState("");
  const [days, setDays] = useState("90");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false),
    errorRef = useRef<HTMLParagraphElement>(null);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !locked.current) close();
      }}
    >
      <DialogContent
        className="admin-theme max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        onEscapeKeyDown={(e) => {
          if (locked.current) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Konfirmasi Visa Terbit</DialogTitle>
          <DialogDescription>
            {remaining.length} jamaah akan dipindahkan ke Visa Sudah Terbit
            setelah disetujui server.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (locked.current) return;
            locked.current = true;
            setBusy(true);
            setError("");
            void (async () => {
              const completed: number[] = [];
              const failures: { row: VisaJamaah; message: string }[] = [];
              for (const row of remaining) {
                if (!api.active()) break;
                try {
                  await api.visa.issue(packageId, row.id, date, days);
                  completed.push(row.id);
                } catch (e) {
                  failures.push({ row, message: teamError(e) });
                }
              }
              if (api.active()) {
                if (failures.length) {
                  setRemaining(failures.map((f) => f.row));
                  setError(
                    `${completed.length ? completed.length + " jamaah berhasil. " : ""}${failures.map((f) => f.row.full_name + ": " + f.message).join("; ")}`,
                  );
                  requestAnimationFrame(() => errorRef.current?.focus());
                }
                changed(completed, !failures.length);
                setBusy(false);
              }
              locked.current = false;
            })();
          }}
        >
          <ul className="max-h-48 space-y-1 overflow-y-auto rounded-xl border bg-muted/30 p-3 text-sm">
            {remaining.map((row) => (
              <li key={row.id} className="[overflow-wrap:anywhere]">
                {row.full_name}
              </li>
            ))}
          </ul>
          {error && (
            <p
              ref={errorRef}
              tabIndex={-1}
              role="alert"
              className="text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="visa-confirm-date"
                className="text-sm font-medium"
              >
                Tanggal mulai visa *
              </label>
              <Input
                id="visa-confirm-date"
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="visa-confirm-days"
                className="text-sm font-medium"
              >
                Durasi visa (hari) *
              </label>
              <Input
                id="visa-confirm-days"
                required
                type="number"
                min="1"
                step="1"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="min-h-11"
              />
            </div>
          </fieldset>
          <p className="text-xs text-muted-foreground">
            Setiap jamaah diproses terpisah. Jika sebagian gagal, hanya yang
            gagal yang perlu dicoba lagi.
          </p>
          <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={close}
              className="min-h-11"
            >
              Batal
            </Button>
            <Button type="submit" disabled={busy} className="min-h-11">
              {busy ? "Memproses…" : "Ya, Visa Terbit"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
