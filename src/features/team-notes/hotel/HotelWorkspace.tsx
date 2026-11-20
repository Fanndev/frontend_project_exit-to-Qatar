import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MoreHorizontal, RefreshCw } from "lucide-react";
import { Button } from "../../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../components/ui/dropdown-menu";
import { useStaffNotes } from "../staffNotesContext";
import { useReportIdentity } from "../report-editor/useReportIdentity";
import { reportDate, teamError } from "../teamData";
import { TeamError, TeamPagination } from "../teamUi";
import type { TeamApi } from "../teamApi";
import { HotelAlerts, HotelStatus, RentalStayAttention } from "./HotelAlerts";
import { HotelWorkspaceFilters } from "./HotelWorkspaceFilters";
import { HotelTransferDialog } from "./HotelTransferDialog";
import {
  changeHotelFilters,
  hotelFilters,
  type HotelFilters,
  type HotelMeta,
  type MonitorRental,
  type MonitorStay,
} from "./hotelWorkspaceData";

type Read<T> = { key: string; owner: TeamApi; data?: T; error?: string };
type HotelList = HotelMeta & {
  items: (MonitorRental | MonitorStay)[];
  count: number;
  pages: number;
};
type Data = {
  list: HotelList;
  summary: Awaited<ReturnType<TeamApi["hotel"]["monitor"]["summary"]>>;
  hotels: string[];
};

export function HotelWorkspace() {
  const account = useReportIdentity();
  const { role } = useStaffNotes()!;
  return (
    <div className="min-w-0 space-y-4" data-testid="hotel-workspace">
      <header>
        <h2
          id="hotel-heading"
          tabIndex={-1}
          className="text-2xl outline-offset-4"
        >
          Data Hotel
        </h2>
        <p className="mt-1 text-xs text-slate-500 font-medium">
          Monitoring operasional kamar bersama dan status masa stay penghuni secara real-time.
        </p>
      </header>
      {account.error ? (
        <TeamError
          message={account.error}
          retry={() => void account.refresh().catch(() => {})}
        />
      ) : !account.identity ? (
        <p role="status">Memeriksa akses Hotel…</p>
      ) : role !== "admin" && account.identity.report_format !== "hotel" ? (
        <p role="alert" className="admin-panel p-4">
          Akses Data Hotel hanya untuk Super Admin dan Staff dengan format
          Hotel. Penetapan akun tidak diubah dari halaman ini.
        </p>
      ) : (
        <HotelWorkspaceBody
          key={`${account.identity.id}:${account.identity.report_format}`}
        />
      )}
    </div>
  );
}
function HotelWorkspaceBody() {
  const { api } = useStaffNotes()!;
  const [params, setParams] = useSearchParams();
  const filters = hotelFilters(params),
    filterKey = JSON.stringify(filters),
    mode =
      params.get("hotel_mode") === "stays" ||
      (!params.has("hotel_mode") && !!filters.search)
        ? "stays"
        : "rentals";
  const detail = params.get("hotel_detail");
  const [version, setVersion] = useState(0),
    [notice, setNotice] = useState("");
  const [response, setResponse] = useState<Read<Data>>();
  const key = JSON.stringify([filterKey, mode, version]);
  const current =
    response?.owner === api && response.key === key ? response : undefined;
  const [moving, setMoving] = useState<MonitorStay>();
  const trigger = useRef<HTMLElement | null>(null);
  const listFocus = useRef<string | null>(null);
  const returning = useRef(false);
  useEffect(() => {
    if (!detail && returning.current && current?.data) {
      (
        document.getElementById(listFocus.current || "") ||
        document.getElementById("hotel-heading")
      )?.focus();
      returning.current = false;
    }
  }, [detail, current]);
  // Mount one responsive branch: hidden duplicate rows must not repeat summary requests.
  const [desktop, setDesktop] = useState(
    () => window.matchMedia("(min-width: 1024px)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    let live = true;
    const value = JSON.parse(filterKey) as HotelFilters;
    void Promise.all([
      mode === "rentals"
        ? api.hotel.monitor.rentals(value)
        : api.hotel.monitor.stays(value),
      api.hotel.monitor.summary(value),
      api.hotel.monitor.options(),
    ])
      .then(([list, summary, hotels]) => {
        if (live && api.active())
          setResponse({ key, owner: api, data: { list, summary, hotels } });
      })
      .catch((e) => {
        if (live && api.active())
          setResponse({ key, owner: api, error: teamError(e) });
      });
    return () => {
      live = false;
    };
  }, [api, filterKey, mode, key]);
  const apply = (patch: Partial<HotelFilters>, view?: "rentals" | "stays") => {
    // Router transitions may lag the URL: preserve preceding rapid filter edits.
    const next = changeHotelFilters(
      new URLSearchParams(window.location.search),
      patch,
    );
    if (view) next.set("hotel_mode", view);
    else if (patch.search) next.set("hotel_mode", "stays");
    setNotice("");
    setParams(next);
  };
  const open = (id: number) => {
    listFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement.id
        : null;
    const next = new URLSearchParams(window.location.search);
    next.set("hotel_detail", String(id));
    next.delete("hotel_people_page");
    setParams(next);
  };
  const back = () => {
    returning.current = true;
    const next = new URLSearchParams(window.location.search);
    next.delete("hotel_detail");
    next.delete("hotel_people_page");
    setParams(next);
  };
  const move = (stay: MonitorStay, element: HTMLElement) => {
    trigger.current = element;
    setMoving(stay);
  };
  const focusBack = () => {
    const element = trigger.current?.isConnected
      ? trigger.current
      : document.getElementById("hotel-heading");
    element?.focus();
  };
  const refresh = () => {
    setNotice("");
    setVersion((n) => n + 1);
  };
  const action = (row: MonitorRental | MonitorStay) => {
    const stay = "name" in row;
    const label = stay ? row.name : `${row.hotel} ${row.number}`;
    return (
      <div className="flex items-center gap-1">
        <Button
          id={`hotel-open-${mode}-${row.id}`}
          variant="outline"
          className="min-h-11"
          aria-label={stay ? `Buka kamar ${label}` : `Buka ${label}`}
          onClick={() => open(stay ? row.rental_id : row.id)}
        >
          Buka
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              id={`hotel-more-${mode}-${row.id}`}
              variant="ghost"
              className="size-11 shrink-0"
              aria-label={`Lainnya ${label}`}
            >
              <MoreHorizontal aria-hidden="true" className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="admin-theme"
            align="end"
            onCloseAutoFocus={(event) => {
              if (moving) event.preventDefault();
            }}
          >
            <DropdownMenuItem
              className="min-h-11"
              onSelect={() => open(stay ? row.rental_id : row.id)}
            >
              Lihat penghuni kamar
            </DropdownMenuItem>
            {stay && (
              <DropdownMenuItem
                className="min-h-11"
                disabled={
                  row.days_remaining <= 0 || row.condition !== "ongoing"
                }
                onSelect={() => {
                  move(
                    row,
                    document.getElementById(`hotel-more-${mode}-${row.id}`)!,
                  );
                }}
              >
                Pindah penghuni
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  };
  const rowContent = (row: MonitorRental | MonitorStay) => {
    const stay = "name" in row;
    return {
      identity: (
        <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
          {stay && <p className="font-semibold">{row.name}</p>}
          <p className={stay ? "text-sm" : "font-semibold"}>
            {row.hotel} / {row.number}
          </p>
          <p className="text-xs text-muted-foreground">
            Periode #{stay ? row.rental_id : row.id} ·{" "}
            {reportDate(stay ? row.rental_start_date : row.start_date)} –{" "}
            {reportDate(stay ? row.rental_end_date : row.end_date)}
          </p>
        </div>
      ),
      occupancy: stay ? (
        <div>
          <p>
            {reportDate(row.start_date)} – {reportDate(row.end_date)}
          </p>
          <p className="mt-1 text-xs">Tanggal stay penghuni</p>
        </div>
      ) : (
        <p>{row.occupant_count} penghuni tercatat</p>
      ),
      rental: (
        <div className="space-y-2">
          <p>{reportDate(stay ? row.rental_end_date : row.end_date)}</p>
          {!stay && <HotelStatus value={row} />}
        </div>
      ),
      attention: stay ? (
        <HotelStatus value={row} />
      ) : (
        <RentalStayAttention
          key={`${key}:${row.id}`}
          id={row.id}
          filters={filters}
        />
      ),
    };
  };
  return (
    <div className="min-w-0 space-y-4">
      {!!notice && (
        <p
          role="status"
          className="rounded-xl border bg-background p-3 text-sm"
        >
          {notice}
        </p>
      )}
      {detail ? (
        <HotelRentalDetail
          key={`${detail}:${version}`}
          id={Number(detail)}
          version={version}
          back={back}
          move={move}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex flex-wrap gap-2"
              aria-label="Jenis daftar Hotel"
            >
              {(["rentals", "stays"] as const).map((view) => (
                <Button
                  key={view}
                  variant={mode === view ? "default" : "outline"}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer ${
                    mode === view
                      ? "bg-[#7a1f1f] text-white hover:bg-[#631818]"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                  aria-pressed={mode === view}
                  onClick={() => apply({}, view)}
                >
                  {view === "rentals" ? "Periode Kamar" : "Penghuni"}
                </Button>
              ))}
            </div>
            <Button variant="outline" className="min-h-[40px] px-4 rounded-xl border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-2xs" onClick={refresh}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Segarkan Hotel
            </Button>
          </div>
          <HotelWorkspaceFilters
            key={filters.search || ""}
            filters={filters}
            hotels={current?.data?.hotels || []}
            apply={(patch) => apply(patch)}
            reset={() =>
              setParams(
                changeHotelFilters(
                  new URLSearchParams(window.location.search),
                  {},
                  true,
                ),
              )
            }
          />
          {!current ? (
            <p role="status">Memuat Data Hotel dan ringkasan…</p>
          ) : current.error ? (
            <TeamError message={current.error} retry={refresh} />
          ) : (
            current.data && (
              <>
                <p className="text-xs text-muted-foreground">
                  Acuan: {reportDate(current.data.list.reference_date)} ·{" "}
                  {current.data.list.timezone}. Jumlah kamar dan penghuni adalah
                  total server sesuai filter.
                </p>
                <HotelAlerts data={current.data.summary.data} apply={apply} />
                {!!current.data.summary.data
                  .expired_rentals_with_recorded_stays && (
                  <div
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-sm text-rose-800 shadow-2xs"
                    role="note"
                  >
                    <div>
                      <p className="font-bold text-rose-900">
                        {current.data.summary.data.expired_rentals_with_recorded_stays} kamar sewa berakhir masih tercatat berpenghuni.
                      </p>
                      <p className="text-xs text-rose-700/90 mt-0.5">
                        Tinjau penempatan kamar untuk memastikan kepulangan atau pemindahan penghuni.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      className="min-h-[36px] rounded-xl border-rose-300 bg-white hover:bg-rose-100 text-rose-800 font-semibold text-xs shadow-2xs self-start sm:self-auto cursor-pointer"
                      onClick={() =>
                        apply({ rental_condition: "expired" }, "rentals")
                      }
                    >
                      Lihat Semua Sewa Berakhir
                    </Button>
                  </div>
                )}
                <p className="text-sm">
                  {current.data.list.count}{" "}
                  {mode === "rentals" ? "periode kamar" : "penghuni"} sesuai
                  filter.{" "}
                  {mode === "rentals"
                    ? "Satu kamar dapat mempunyai beberapa periode; jumlah kamar unik ada di ringkasan."
                    : ""}
                </p>
                {!current.data.list.items.length ? (
                  <div className="admin-panel p-5">
                    <p>
                      {filters.search
                        ? "Tidak ada penghuni/kamar yang cocok dengan pencarian."
                        : "Tidak ada data Hotel sesuai filter."}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Ubah filter atau tambahkan data melalui form Hotel.
                      Laporan lama tanpa tanggal tetap tersedia di Laporan Tim.
                    </p>
                  </div>
                ) : (
                  <>
                    {desktop ? (
                      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs min-w-0">
                        <table className="w-full table-fixed text-left text-sm">
                          <thead>
                            <tr>
                              {[
                                "Hotel / kamar",
                                "Penghuni / masa stay",
                                "Akhir sewa kamar",
                                "Perhatian stay",
                                "Aksi",
                              ].map((label, i) => (
                                <th
                                  key={label}
                                  className={`p-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50/80 border-b border-slate-200/70 ${i === 0 ? "w-[27%]" : i === 4 ? "w-32" : ""}`}
                                >
                                  {label}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {current.data.list.items.map((row) => {
                              const content = rowContent(row);
                              return (
                                <tr key={row.id} className="border-b border-slate-100/80 align-top hover:bg-slate-50/60 transition-colors">
                                  <td className="p-3">{content.identity}</td>
                                  <td className="p-3">{content.occupancy}</td>
                                  <td className="p-3">{content.rental}</td>
                                  <td className="p-3">{content.attention}</td>
                                  <td className="p-3">{action(row)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="grid min-w-0 gap-3">
                        {current.data.list.items.map((row) => {
                          const content = rowContent(row);
                          return (
                            <article
                              key={row.id}
                              className="rounded-2xl border border-slate-200/80 bg-white min-w-0 space-y-3 p-4 shadow-xs hover:shadow-sm transition-all"
                            >
                              {content.identity}
                              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                                <div className="space-y-1 text-sm">
                                  {content.occupancy}
                                  {content.attention}
                                </div>
                                <div className="space-y-1 text-sm">
                                  <p className="text-xs text-muted-foreground">
                                    Akhir sewa kamar
                                  </p>
                                  {content.rental}
                                </div>
                              </div>
                              {action(row)}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
                <TeamPagination
                  page={filters.page}
                  pages={current.data.list.pages}
                  count={current.data.list.count}
                  loading={false}
                  onChange={(page) => apply({ page })}
                />
              </>
            )
          )}
        </>
      )}
      {moving && (
        <HotelTransferDialog
          key={moving.id}
          person={moving}
          close={() => setMoving(undefined)}
          restoreFocus={focusBack}
          saved={() => {
            if (!api.active()) return;
            setMoving(undefined);
            setVersion((n) => n + 1);
            setNotice(
              "Perpindahan tercatat. Penempatan, kamar asal/tujuan, dan ringkasan dimuat ulang dari server; hak stay tidak diubah.",
            );
          }}
        />
      )}
    </div>
  );
}
function HotelRentalDetail({
  id,
  version,
  back,
  move,
}: {
  id: number;
  version: number;
  back: () => void;
  move: (stay: MonitorStay, element: HTMLElement) => void;
}) {
  const { api } = useStaffNotes()!;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const [page, setPage] = useState(1),
    [retry, setRetry] = useState(0);
  const key = JSON.stringify([id, page, retry, version]);
  const [response, setResponse] = useState<
    Read<{
      rental: Awaited<ReturnType<TeamApi["hotel"]["monitor"]["rental"]>>;
      stays: Awaited<ReturnType<TeamApi["hotel"]["monitor"]["stays"]>>;
    }>
  >();
  const current =
    response?.key === key && response.owner === api ? response : undefined;
  useEffect(() => {
    let live = true;
    void Promise.all([
      api.hotel.monitor.rental(id),
      api.hotel.monitor.stays({ page }, id),
    ])
      .then(([rental, stays]) => {
        if (live && api.active())
          setResponse({ key, owner: api, data: { rental, stays } });
      })
      .catch((e) => {
        if (live && api.active())
          setResponse({ key, owner: api, error: teamError(e) });
      });
    return () => {
      live = false;
    };
  }, [api, key, id, page]);
  const rental = current?.data?.rental.data;
  return (
    <section className="min-w-0 space-y-4">
      <h3
        ref={heading}
        tabIndex={-1}
        className="text-xl outline-offset-4 [overflow-wrap:anywhere]"
      >
        {rental ? `${rental.hotel} / ${rental.number}` : "Detail kamar"}
      </h3>
      <Button variant="outline" className="min-h-11" onClick={back}>
        Kembali ke Data Hotel
      </Button>
      {!current ? (
        <p role="status">Memuat kamar dan penghuni…</p>
      ) : current.error ? (
        <TeamError
          message={current.error}
          retry={() => setRetry((n) => n + 1)}
        />
      ) : (
        rental &&
        current.data && (
          <>
            <header className="rounded-2xl border border-slate-200/80 bg-white min-w-0 space-y-3 p-4 shadow-xs hover:shadow-sm transition-all">
              <p className="text-xl [overflow-wrap:anywhere]">
                {rental.hotel} / {rental.number}
              </p>
              <p className="text-sm">
                Sewa: {reportDate(rental.start_date)} –{" "}
                {reportDate(rental.end_date)} · {rental.occupant_count} penghuni
                tercatat
              </p>
              <HotelStatus value={rental} />
              <p className="text-xs text-muted-foreground">
                Acuan {reportDate(current.data.rental.reference_date)} ·{" "}
                {current.data.rental.timezone}. Detail menampilkan penghuni
                periode ini, terpisah dari filter daftar.
              </p>
            </header>
            {!current.data.stays.items.length ? (
              <p>Tidak ada penghuni pada periode ini.</p>
            ) : (
              <div className="grid min-w-0 gap-3">
                {current.data.stays.items.map((stay) => (
                  <article
                    key={stay.id}
                    className="rounded-2xl border border-slate-200/80 bg-white min-w-0 space-y-3 p-4 shadow-xs hover:shadow-sm transition-all"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-2">
                        <h4 className="!font-sans text-base font-semibold [overflow-wrap:anywhere]">
                          {stay.name}
                        </h4>
                        <p className="text-sm">
                          Mulai stay: {reportDate(stay.start_date)} · Akhir
                          stay: {reportDate(stay.end_date)}
                        </p>
                        <HotelStatus value={stay} />
                      </div>
                      <Button
                        variant="outline"
                        className="min-h-11"
                        disabled={
                          stay.days_remaining <= 0 ||
                          stay.condition !== "ongoing"
                        }
                        aria-label={`Pindah ${stay.name}`}
                        onClick={(e) => move(stay, e.currentTarget)}
                      >
                        Pindah Kamar
                      </Button>
                    </div>
                    {stay.ends_after_rental && (
                      <p className="text-sm text-amber-900">
                        Hak stay melewati akhir sewa kamar. Tanggal stay tidak
                        dipotong otomatis.
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
            <TeamPagination
              page={page}
              pages={current.data.stays.pages}
              count={current.data.stays.count}
              loading={false}
              onChange={setPage}
            />
          </>
        )
      )}
    </section>
  );
}
