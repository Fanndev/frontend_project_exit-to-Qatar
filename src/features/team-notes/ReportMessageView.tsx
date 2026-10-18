import { useEffect, useRef, useState } from "react";
import { ClipboardCopy } from "lucide-react";
import { Button } from "../../components/ui/button";
import { useStaffNotes } from "./staffNotesContext";
import type { ReportMessage } from "./reportMessage";
import { copyReportText } from "./reportClipboard";

export function ReportMessageView({
  message,
  saved = false,
  initialCopy,
  wholeLabel = "Salin Pesan",
}: {
  message: ReportMessage;
  saved?: boolean;
  initialCopy?: Promise<boolean>;
  wholeLabel?: string;
}) {
  const live = useStaffNotes();
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [selected, setSelected] = useState({
    label: "Seluruh laporan",
    text: message.text,
  });
  const [busy, setBusy] = useState(!!initialCopy),
    [attempted, setAttempted] = useState(!!initialCopy);
  const locked = useRef(!!initialCopy);
  const [feedback, setFeedback] = useState(
    initialCopy ? "Laporan tersimpan. Menyalin pesan…" : "",
  );
  const [failed, setFailed] = useState(false);
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (!initialCopy) return;
    let current = true;
    void initialCopy.then((ok) => {
      if (!current || !live?.api.active()) return;
      setFeedback(
        ok
          ? "Laporan tersimpan. Pesan tersalin."
          : "Laporan tersimpan, pesan belum tersalin. Gunakan Salin Lagi atau salin manual.",
      );
      setFailed(!ok);
      setBusy(false);
      locked.current = false;
    });
    return () => {
      current = false;
    };
  }, [initialCopy, live?.api]);
  const copy = async (part: typeof selected) => {
    if (!saved || locked.current || !live?.api.active()) return;
    locked.current = true;
    setBusy(true);
    setAttempted(true);
    setSelected(part);
    const ok = await copyReportText(part.text);
    if (alive.current && live.api.active()) {
      setFeedback(
        ok
          ? `Pesan tersalin · ${part.label}.`
          : `Laporan tersimpan, pesan belum tersalin · ${part.label}. Gunakan Salin Lagi atau salin manual.`,
      );
      setFailed(!ok);
      setBusy(false);
      locked.current = false;
    }
  };
  const shown = saved ? selected.text : message.text;
  return (
    <section
      aria-label="Pratinjau teks laporan"
      className="admin-panel min-w-0 space-y-4 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="!font-sans text-base font-semibold">Pratinjau pesan</h3>
        <span className="rounded-full border px-2 py-1 text-xs">
          {saved ? "Tersimpan · snapshot server" : "Belum disimpan"}
        </span>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        {saved
          ? "Salin dan unduh tidak menyimpan ulang laporan. Tidak ada pengiriman otomatis ke WhatsApp."
          : "Isi sementara; angka dan judul final ditetapkan server. Salin dan unduh tersedia setelah simpan."}
      </p>
      {saved && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            className="min-h-11 aria-disabled:opacity-50"
            aria-disabled={busy}
            aria-busy={busy}
            onClick={() => void copy(selected)}
          >
            <ClipboardCopy aria-hidden="true" className="size-4" />
            {busy ? "Menyalin…" : attempted ? "Salin Lagi" : wholeLabel}
          </Button>
          {selected.label !== "Seluruh laporan" && (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              aria-disabled={busy}
              onClick={() => {
                if (locked.current) return;
                setSelected({ label: "Seluruh laporan", text: message.text });
                setAttempted(false);
                setFeedback("");
                setFailed(false);
              }}
            >
              Seluruh laporan
            </Button>
          )}
        </div>
      )}
      <p
        role="status"
        aria-atomic="true"
        className={`text-sm ${failed ? "text-destructive" : "text-muted-foreground"}`}
      >
        {feedback}
      </p>
      <div className="min-w-0 space-y-2">
        <label
          className="block text-sm font-medium"
          htmlFor={saved ? "saved-report-message" : "draft-report-message"}
        >
          Teks pesan laporan
        </label>
        <textarea
          ref={textarea}
          id={saved ? "saved-report-message" : "draft-report-message"}
          readOnly
          value={shown}
          rows={16}
          spellCheck={false}
          className="w-full min-w-0 resize-y rounded-lg border border-input bg-background p-3 font-sans text-base leading-6 sm:text-sm"
        />
        {saved && (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 whitespace-normal"
            onClick={() => {
              textarea.current?.focus();
              textarea.current?.select();
            }}
          >
            Pilih teks untuk salin manual
          </Button>
        )}
      </div>
      {saved && message.parts.length > 0 && (
        <details className="rounded-lg border p-3">
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">
            Salin per kamar / varian
          </summary>
          <p className="mb-3 text-xs text-muted-foreground">
            Setiap salinan menyertakan paket, tanggal laporan dan penulis.
          </p>
          <div className="flex flex-wrap gap-2">
            {message.parts.map((part) => (
              <Button
                key={part.key}
                type="button"
                variant="outline"
                className="min-h-11 h-auto whitespace-normal text-left"
                aria-disabled={busy}
                onClick={() => void copy(part)}
              >
                Salin {part.label}
              </Button>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
