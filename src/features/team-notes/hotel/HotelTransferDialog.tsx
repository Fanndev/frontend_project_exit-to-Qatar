import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { useStaffNotes } from "../staffNotesContext";
import { reportDate, teamError } from "../teamData";
import { TeamError, TeamPagination } from "../teamUi";
import { EditorInput } from "../report-editor/EditorFields";
import { HotelStatus } from "./HotelAlerts";
import type { TeamApi } from "../teamApi";
import type { MonitorRental, MonitorStay } from "./hotelWorkspaceData";

export function HotelTransferDialog({
  person,
  close,
  saved,
  restoreFocus,
}: {
  person: MonitorStay;
  close: () => void;
  saved: () => void;
  restoreFocus: () => void;
}) {
  const { api } = useStaffNotes()!;
  const [source, setSource] = useState<MonitorStay>();
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1),
    [retry, setRetry] = useState(0);
  const [target, setTarget] = useState<MonitorRental>(),
    [targetReady, setTargetReady] = useState(false),
    [mustReload, setMustReload] = useState(false),
    [review, setReview] = useState(false),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  const busy = useRef(false),
    targetCheck = useRef(0),
    alive = useRef(false),
    attempt = useRef<{ key: string; id: string } | undefined>(undefined),
    summary = useRef<HTMLDivElement>(null);
  const [options, setOptions] = useState<{
    key: string;
    data?: Awaited<ReturnType<TeamApi["hotel"]["monitor"]["targets"]>>;
    error?: string;
  }>();
  const key = JSON.stringify([query, page, retry]);
  const current = options?.key === key ? options : undefined;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    let live = true;
    void api.hotel.monitor
      .stay(person.id)
      .then((value) => {
        if (live && api.active()) {
          setSource(value.data);
          setMustReload(false);
          setLoadError("");
        }
      })
      .catch((e) => {
        if (live && api.active()) setLoadError(teamError(e));
      });
    return () => {
      live = false;
    };
  }, [api, person.id, retry]);
  useEffect(() => {
    if (!source) return;
    let live = true;
    void api.hotel.monitor
      .targets(source.id, { page, search: query })
      .then((data) => {
        if (live && api.active()) setOptions({ key, data });
      })
      .catch((e) => {
        if (live && api.active()) setOptions({ key, error: teamError(e) });
      });
    return () => {
      live = false;
    };
  }, [api, source, key, page, query]);
  useEffect(() => {
    if (error) summary.current?.focus();
  }, [error]);
  const reload = () => {
    const request = ++targetCheck.current;
    setReview(false);
    setMustReload(true);
    setTargetReady(false);
    setSource(undefined);
    setRetry((n) => n + 1);
    if (target)
      void api.hotel.monitor
        .rental(target.id)
        .then(({ data }) => {
          if (
            !alive.current ||
            !api.active() ||
            request !== targetCheck.current
          )
            return;
          setTarget(data);
          const available =
            (data.condition === "ongoing" || data.condition === "ends_today") &&
            data.available_places !== null &&
            data.available_places > 0;
          setTargetReady(available);
          setError(
            available
              ? ""
              : "Tujuan tidak lagi tersedia. Pilihan tetap ditampilkan; pilih kamar lain yang tersedia.",
          );
        })
        .catch((e) => {
          if (alive.current && api.active() && request === targetCheck.current)
            setError(teamError(e));
        });
  };
  const sourceChanged =
    source &&
    (source.rental_id !== person.rental_id ||
      source.placement_version !== person.placement_version);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy.current) close();
      }}
    >
      <DialogContent
        showCloseButton={!saving}
        className="admin-theme max-h-[90dvh] min-w-0 overflow-y-auto sm:max-w-2xl"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          restoreFocus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Pindah kamar · {person.name}</DialogTitle>
          <DialogDescription>
            Periksa asal dan tujuan. Masa stay tetap; server memeriksa ulang
            versi penempatan dan kapasitas saat konfirmasi.
          </DialogDescription>
        </DialogHeader>
        {loadError ? (
          <TeamError message={loadError} retry={reload} />
        ) : !source ? (
          <p role="status">Memuat penempatan terkini…</p>
        ) : (
          <>
            <section
              aria-label="Asal perpindahan"
              className="min-w-0 space-y-2 rounded-xl border p-3"
            >
              <p className="font-semibold [overflow-wrap:anywhere]">
                {source.name} · {source.hotel} / {source.number}
              </p>
              <p>
                Stay {reportDate(source.start_date)} –{" "}
                {reportDate(source.end_date)}
              </p>
              <HotelStatus value={source} />
              <p className="text-xs">
                Sewa asal: {reportDate(source.rental_start_date)} –{" "}
                {reportDate(source.rental_end_date)}
              </p>
              {sourceChanged && (
                <p role="status" className="text-sm text-amber-900">
                  Penempatan diperbarui dari server. Periksa asal terbaru
                  sebelum konfirmasi.
                </p>
              )}
            </section>
            {!review ? (
              <>
                <form
                  className="flex flex-wrap items-end gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setQuery(search.trim());
                    setPage(1);
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <EditorInput
                      path="hotel-transfer-search"
                      label="Cari Hotel / kamar tujuan"
                      value={search}
                      change={setSearch}
                      errors={{}}
                      maxLength={150}
                    />
                  </div>
                  <Button variant="outline" type="submit" className="min-h-11">
                    Cari Tujuan
                  </Button>
                </form>
                {!current ? (
                  <p role="status">Memeriksa tujuan tersedia…</p>
                ) : current.error ? (
                  <TeamError
                    message={current.error}
                    retry={() => setRetry((n) => n + 1)}
                  />
                ) : (
                  current.data && (
                    <>
                      {!current.data.items.length && (
                        <p>
                          Tidak ada kamar tujuan tersedia. Ubah pencarian atau
                          periksa periode/kapasitas kamar.
                        </p>
                      )}
                      <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                        {current.data.items.map((room) => (
                          <Button
                            key={room.id}
                            variant="outline"
                            className="h-auto min-h-20 min-w-0 flex-col items-start whitespace-normal p-3 text-left aria-pressed:border-primary aria-pressed:bg-accent"
                            aria-pressed={target?.id === room.id}
                            disabled={saving}
                            onClick={() => {
                              targetCheck.current++;
                              setTarget(room);
                              setTargetReady(true);
                              setError("");
                            }}
                          >
                            <span className="[overflow-wrap:anywhere]">
                              {room.hotel} · {room.number}
                            </span>
                            <span className="text-xs">
                              {reportDate(room.start_date)} –{" "}
                              {reportDate(room.end_date)}
                            </span>
                            <span className="text-xs">
                              {room.available_places === null
                                ? "Kapasitas belum tersedia"
                                : `${room.available_places} tempat tersedia`}
                            </span>
                          </Button>
                        ))}
                      </div>
                      <TeamPagination
                        page={page}
                        pages={current.data.pages}
                        count={current.data.count}
                        loading={saving}
                        onChange={setPage}
                      />
                    </>
                  )
                )}
              </>
            ) : null}
            {target && (
              <section
                aria-label="Ringkasan tujuan"
                className="min-w-0 space-y-2 rounded-xl border border-primary/30 p-3"
              >
                <p className="font-semibold [overflow-wrap:anywhere]">
                  Tujuan: {target.hotel} / {target.number}
                </p>
                <p>
                  Sewa tujuan: {reportDate(target.start_date)} –{" "}
                  {reportDate(target.end_date)}
                </p>
                <p>
                  Hak stay tetap sampai {reportDate(source.end_date)} ·{" "}
                  {source.days_remaining} hari pada tanggal acuan server.
                </p>
                {source.end_date > target.end_date && (
                  <p className="text-sm text-amber-900">
                    Akhir stay melewati akhir sewa tujuan. Kedua tanggal tetap
                    berlaku; tidak ada pemotongan atau perpanjangan otomatis.
                  </p>
                )}
              </section>
            )}
            {error && (
              <div
                ref={summary}
                tabIndex={-1}
                role="alert"
                className="space-y-2 rounded-xl border border-destructive p-3 outline-offset-2"
              >
                <p>{error}</p>
                <p className="text-xs">
                  Pilihan tidak dihapus. Jika asal/tujuan berubah, muat ulang
                  dan periksa sebelum konfirmasi lagi.
                </p>
                <Button variant="outline" disabled={saving} onClick={reload}>
                  Muat ulang asal & tujuan
                </Button>
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                disabled={saving}
                onClick={review ? () => setReview(false) : close}
              >
                {review ? "Ubah Tujuan" : "Batal"}
              </Button>
              {!review ? (
                <Button
                  className="min-h-11"
                  disabled={
                    !target ||
                    !targetReady ||
                    mustReload ||
                    target.room_id === source.room_id ||
                    !source ||
                    saving ||
                    source.days_remaining <= 0 ||
                    source.condition !== "ongoing"
                  }
                  onClick={() => setReview(true)}
                >
                  Tinjau Perpindahan
                </Button>
              ) : (
                <Button
                  className="min-h-11"
                  disabled={saving || !target || !targetReady || mustReload}
                  aria-busy={saving}
                  onClick={async () => {
                    if (busy.current || !target) return;
                    busy.current = true;
                    setSaving(true);
                    setError("");
                    const intent = JSON.stringify([
                      source.id,
                      source.rental_id,
                      source.placement_version,
                      target.id,
                    ]);
                    if (attempt.current?.key !== intent)
                      attempt.current = {
                        key: intent,
                        id: crypto.randomUUID(),
                      };
                    try {
                      await api.hotel.monitor.transfer(
                        source,
                        target,
                        attempt.current.id,
                      );
                      if (alive.current && api.active()) saved();
                    } catch (e) {
                      if (alive.current && api.active()) {
                        if (
                          isAxiosError(e) &&
                          (e.response?.status === 400 ||
                            e.response?.status === 409)
                        )
                          setMustReload(true);
                        setError(teamError(e));
                      }
                    } finally {
                      busy.current = false;
                      if (alive.current && api.active()) setSaving(false);
                    }
                  }}
                >
                  {saving ? "Memindahkan…" : "Konfirmasi Pindah"}
                </Button>
              )}
            </div>
          </>
        )}
        {(!source || loadError) && (
          <Button variant="outline" disabled={saving} onClick={close}>
            Batal
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
