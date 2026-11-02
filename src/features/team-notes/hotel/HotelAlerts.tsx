import { useEffect, useState } from "react";
import { AlertTriangle, Clock3 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { useStaffNotes } from "../staffNotesContext";
import { teamError } from "../teamData";
import {
  attentionFilters,
  attentionLabels,
  hotelStatus,
  type HotelSummary,
  type HotelFilters,
  type Period,
} from "./hotelWorkspaceData";

export function HotelStatus({
  value,
}: {
  value: Period & { expired_rental_with_recorded_stays?: boolean };
}) {
  const status = hotelStatus(value),
    Icon = status.tone === "neutral" ? Clock3 : AlertTriangle;
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
        status.tone === "danger"
          ? "border-rose-200/80 bg-rose-50/80 text-rose-700"
          : status.tone === "warning"
          ? "border-amber-200/80 bg-amber-50/80 text-amber-700"
          : "border-slate-200/80 bg-slate-50 text-slate-600"
      }`}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      <span>
        {status.label} ·{" "}
        {value.days_remaining < 0
          ? `${-value.days_remaining} hari lewat`
          : `${value.days_remaining} hari`}
      </span>
    </span>
  );
}
export function HotelAlerts({
  data,
  apply,
}: {
  data: HotelSummary;
  apply: (patch: Partial<HotelFilters>, mode: "rentals" | "stays") => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(["rooms", "stays"] as const).map((kind) => {
        const room = kind === "rooms",
          title = room ? "Kamar perlu perhatian" : "Penghuni perlu perhatian",
          count = room
            ? data.rooms_needing_attention
            : data.stays_needing_attention,
          buckets = room
            ? data.rooms_by_rental_attention
            : data.stays_by_attention;
        return (
          <section
            key={kind}
            aria-label={title}
            className="rounded-2xl border border-slate-200/70 bg-white/95 min-w-0 space-y-2.5 p-5 shadow-xs hover:shadow-sm transition-all"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{title}</p>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                Total {room ? data.rooms_total : data.stays_total} {room ? "kamar" : "orang"}
              </span>
            </div>
            <p className="text-2xl font-black text-slate-800 tabular-nums">{count}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {attentionFilters.map((level) => (
                <Button
                  key={level}
                  variant="outline"
                  className="min-h-[34px] h-auto rounded-xl border-slate-200/80 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 cursor-pointer shadow-2xs"
                  aria-label={`${room ? "Kamar" : "Penghuni"}: ${attentionLabels[level]}`}
                  onClick={() =>
                    apply(
                      { [room ? "rental_attention" : "stay_attention"]: level },
                      room ? "rentals" : "stays",
                    )
                  }
                >
                  <span>{attentionLabels[level]}</span>
                  <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-white text-[10px] font-bold text-slate-600 border border-slate-200 tabular-nums">
                    {buckets[level]}
                  </span>
                </Button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
export function RentalStayAttention({
  id,
  filters,
}: {
  id: number;
  filters: HotelFilters;
}) {
  const { api } = useStaffNotes()!;
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<{
    count?: number;
    error?: string;
  }>();
  const query = JSON.stringify(filters);
  useEffect(() => {
    let live = true;
    void api.hotel.monitor
      .summary(JSON.parse(query), id)
      .then((result) => {
        if (live && api.active())
          setResponse({ count: result.data.stays_needing_attention });
      })
      .catch((error) => {
        if (live && api.active()) setResponse({ error: teamError(error) });
      });
    return () => {
      live = false;
    };
  }, [api, query, id, retry]);
  return !response ? (
    <span className="text-xs text-muted-foreground">
      Memuat perhatian stay…
    </span>
  ) : response.error ? (
    <div className="text-xs">
      <span role="alert">Perhatian stay gagal dimuat.</span>
      <Button
        variant="ghost"
        className="min-h-11 text-xs"
        onClick={() => {
          setResponse(undefined);
          setRetry((n) => n + 1);
        }}
      >
        Coba lagi perhatian stay
      </Button>
    </div>
  ) : (
    <span className="text-xs">
      {response.count} penghuni cocok perlu perhatian
    </span>
  );
}
