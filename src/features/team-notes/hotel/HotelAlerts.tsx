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
      className={`inline-flex max-w-full items-start gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium ${status.tone === "danger" ? "border-red-200 bg-red-50 text-red-800" : status.tone === "warning" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-border bg-muted/30 text-foreground"}`}
    >
      <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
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
            className="admin-panel min-w-0 space-y-3 p-4"
          >
            <p className="text-sm font-medium">{title}</p>
            <p className="text-3xl font-semibold tabular-nums">{count}</p>
            <p className="text-xs text-muted-foreground">
              Dari {room ? data.rooms_total : data.stays_total}{" "}
              {room ? "kamar unik" : "penghuni"} sesuai filter; tidak
              dijumlahkan dengan jenis perhatian lain.
            </p>
            <div className="flex flex-wrap gap-2">
              {attentionFilters.map((level) => (
                <Button
                  key={level}
                  variant="outline"
                  className="min-h-11 h-auto whitespace-normal px-2 py-2 text-xs"
                  aria-label={`${room ? "Kamar" : "Penghuni"}: ${attentionLabels[level]}`}
                  onClick={() =>
                    apply(
                      { [room ? "rental_attention" : "stay_attention"]: level },
                      room ? "rentals" : "stays",
                    )
                  }
                >
                  {attentionLabels[level]}{" "}
                  <span className="tabular-nums">{buckets[level]}</span>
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
