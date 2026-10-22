import { useEffect, useState } from "react";
import { Button } from "../../../components/ui/button";
import { useStaffNotes } from "../staffNotesContext";
import { reportDate, teamError, type Page } from "../teamData";
import { TeamError, TeamPagination } from "../teamUi";
import type { HotelRental, HotelStay } from "./hotelData";

export function HotelRentalPicker({
  value,
  change,
}: {
  value: string;
  change: (id: string) => void;
}) {
  const { api } = useStaffNotes()!;
  const [input, setInput] = useState(""),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    [retry, setRetry] = useState(0);
  const key = JSON.stringify([search, page, retry]);
  const [response, setResponse] = useState<{
    key: string;
    data?: Page<HotelRental>;
    error?: string;
  }>();
  useEffect(() => {
    let live = true;
    void api.hotel
      .rentals(search, page)
      .then((data) => {
        if (live && api.active()) setResponse({ key, data });
      })
      .catch((error) => {
        if (live && api.active()) setResponse({ key, error: teamError(error) });
      });
    return () => {
      live = false;
    };
  }, [api, search, page, key]);
  const current = response?.key === key ? response : undefined;
  return (
    <section
      aria-label="Pilih periode kamar existing"
      className="min-w-0 space-y-3 rounded-xl border p-4"
    >
      <p className="text-sm text-muted-foreground">
        Pilih periode dari workspace Hotel bersama. Data lama tidak perlu
        diketik ulang.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1 text-sm">
          Cari Hotel / kamar
          <input
            className="mt-1 min-h-11 w-full"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={150}
          />
        </label>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={() => {
            setSearch(input.trim());
            setPage(1);
          }}
        >
          Cari Kamar
        </Button>
      </div>
      {!current ? (
        <p role="status">Memuat periode kamar…</p>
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
                Tidak ada periode kamar yang cocok. Ubah pencarian atau
                tambahkan kamar baru.
              </p>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              {current.data.items.map((r) => (
                <Button
                  key={r.id}
                  type="button"
                  variant="outline"
                  aria-pressed={String(r.id) === value}
                  className="h-auto min-h-16 min-w-0 flex-col items-start whitespace-normal text-left aria-pressed:border-primary aria-pressed:bg-accent"
                  onClick={() => change(String(r.id))}
                >
                  <span className="[overflow-wrap:anywhere]">
                    {r.hotel} · {r.number}
                  </span>
                  <span className="text-xs font-normal">
                    {reportDate(r.start_date)} – {reportDate(r.end_date)}
                  </span>
                  <span className="text-xs font-normal">
                    {r.available_places === null
                      ? "Kapasitas belum ditetapkan"
                      : `${r.available_places} tempat tersedia`}
                  </span>
                </Button>
              ))}
            </div>
            <TeamPagination
              page={page}
              pages={current.data.pages}
              count={current.data.count}
              loading={false}
              onChange={setPage}
            />
          </>
        )
      )}
      {value && <HotelRentalDetail key={value} id={Number(value)} />}
    </section>
  );
}

function HotelRentalDetail({ id }: { id: number }) {
  const { api } = useStaffNotes()!;
  const [page, setPage] = useState(1),
    [retry, setRetry] = useState(0);
  const key = `${id}:${page}:${retry}`;
  const [response, setResponse] = useState<{
    key: string;
    rental?: HotelRental;
    stays?: Page<HotelStay>;
    error?: string;
  }>();
  useEffect(() => {
    let live = true;
    void Promise.all([api.hotel.rental(id), api.hotel.stays(id, page)])
      .then(([rental, stays]) => {
        if (live && api.active()) setResponse({ key, rental, stays });
      })
      .catch((error) => {
        if (live && api.active()) setResponse({ key, error: teamError(error) });
      });
    return () => {
      live = false;
    };
  }, [api, id, page, key]);
  const current = response?.key === key ? response : undefined;
  if (!current) return <p role="status">Memuat detail kamar…</p>;
  if (current.error)
    return (
      <TeamError message={current.error} retry={() => setRetry((n) => n + 1)} />
    );
  const r = current.rental!,
    stays = current.stays!;
  return (
    <div className="space-y-3 border-t pt-3 text-sm">
      <h4 className="font-semibold">
        Detail kamar · {r.hotel} / {r.number}
      </h4>
      <p>
        Sewa: {reportDate(r.start_date)} – {reportDate(r.end_date)}. Kapasitas
        penghuni: {r.occupant_capacity ?? "belum ditetapkan"}.
      </p>
      {r.days_remaining <= 7 && (
        <p
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-950"
        >
          {r.days_remaining < 0
            ? "Sewa kamar sudah berakhir."
            : r.days_remaining === 0
              ? "Sewa kamar berakhir hari ini."
              : `Sewa kamar berakhir ${r.days_remaining} hari lagi.`}{" "}
          Masa stay penghuni tidak dipotong atau diperpanjang otomatis.
        </p>
      )}
      {r.available_places === null && (
        <p role="alert">
          Kapasitas orang belum diatur di data kamar. Hubungi pengelola sebelum
          menambah penghuni; jumlah kasur bukan kapasitas orang.
        </p>
      )}
      <h4 className="font-semibold">
        Penghuni lama · read-only ({stays.count})
      </h4>
      <ul className="space-y-2">
        {stays.items.map((s) => (
          <li
            key={s.id}
            className="rounded-lg bg-muted/40 p-3 [overflow-wrap:anywhere]"
          >
            <p className="font-medium">{s.name}</p>
            <p>
              {reportDate(s.start_date)} – {reportDate(s.end_date)} · sisa{" "}
              {s.days_remaining} hari
            </p>
          </li>
        ))}
      </ul>
      {!stays.items.length && (
        <p>Belum ada penghuni tercatat pada periode ini.</p>
      )}
      <TeamPagination
        page={page}
        pages={stays.pages}
        count={stays.count}
        loading={false}
        onChange={setPage}
      />
    </div>
  );
}
