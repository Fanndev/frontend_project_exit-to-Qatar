import { useState } from "react";
import { Button } from "../../../components/ui/button";
import { EditorInput, EditorSelect } from "../report-editor/EditorFields";
import {
  attentionLabels,
  conditionLabels,
  hotelFilterKeys,
  type HotelFilters,
} from "./hotelWorkspaceData";

export function HotelWorkspaceFilters({
  filters,
  hotels,
  apply,
  reset,
}: {
  filters: HotelFilters;
  hotels: string[];
  apply: (patch: Partial<HotelFilters>) => void;
  reset: () => void;
}) {
  const [search, setSearch] = useState(filters.search || "");
  const labels = {
    search: "Pencarian",
    hotel: "Hotel",
    rental_from: "Sewa dari",
    rental_to: "Sewa sampai",
    rental_condition: "Kondisi kamar",
    stay_condition: "Kondisi stay",
    rental_attention: "Perhatian kamar",
    stay_attention: "Perhatian penghuni",
  };
  const selection = (key: (typeof hotelFilterKeys)[number]) => {
    const value = filters[key] || "";
    if (key.endsWith("condition"))
      return conditionLabels[value as keyof typeof conditionLabels] || value;
    if (key.endsWith("attention"))
      return attentionLabels[value as keyof typeof attentionLabels] || value;
    return value;
  };
  const choices = [
    ["hotel", "Hotel filter"],
    ["rental_condition", "Kondisi sewa kamar"],
    ["stay_condition", "Kondisi stay penghuni"],
    ["rental_attention", "Perhatian kamar"],
    ["stay_attention", "Perhatian penghuni"],
  ] as const;
  return (
    <section
      aria-label="Filter Data Hotel"
      className="rounded-2xl border border-slate-200/70 bg-white/95 min-w-0 space-y-4 p-5 shadow-xs"
    >
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          apply({ search: search.trim() });
        }}
      >
        <div className="min-w-0 flex-1">
          <EditorInput
            path="hotel-search"
            label="Cari nama penghuni / kamar"
            value={search}
            change={setSearch}
            errors={{}}
            maxLength={150}
          />
        </div>
        <Button type="submit" variant="outline" className="min-h-[42px] px-5 rounded-xl border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold shadow-2xs">
          Cari
        </Button>
      </form>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {choices.map(([key, label]) => (
          <EditorSelect
            key={key}
            path={`hotel-filter-${key}`}
            label={label}
            value={filters[key] || ""}
            change={(value) => apply({ [key]: value })}
            errors={{}}
          >
            <option value="">Semua</option>
            {key === "hotel"
              ? Array.from(
                  new Set([
                    ...hotels,
                    ...(filters.hotel ? [filters.hotel] : []),
                  ]),
                ).map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))
              : Object.entries(
                  key.endsWith("condition") ? conditionLabels : attentionLabels,
                ).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
          </EditorSelect>
        ))}
        <EditorInput
          path="hotel-rental-from"
          label="Periode sewa dari"
          value={filters.rental_from || ""}
          type="date"
          change={(value) => apply({ rental_from: value })}
          errors={{}}
        />
        <EditorInput
          path="hotel-rental-to"
          label="Periode sewa sampai"
          value={filters.rental_to || ""}
          type="date"
          change={(value) => apply({ rental_to: value })}
          errors={{}}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Periode mencari sewa yang beririsan. Peringatan mengikuti tanggal Saudi
        dari server, bukan tanggal perangkat.
      </p>
      {hotelFilterKeys.some((key) => filters[key]) && (
        <div className="flex flex-wrap gap-2" aria-label="Filter Hotel aktif">
          {hotelFilterKeys
            .filter((key) => filters[key])
            .map((key) => (
              <Button
                key={key}
                variant="outline"
                className="min-h-11 h-auto max-w-full whitespace-normal text-left text-xs"
                onClick={() => apply({ [key]: "" })}
                aria-label={`Hapus filter ${labels[key]}`}
              >
                {labels[key]}: {selection(key)} ×
              </Button>
            ))}
          <Button
            type="button"
            variant="ghost"
            className="min-h-[42px] px-5 rounded-xl border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold shadow-2xs"
            onClick={() => {
              setSearch("");
              reset();
            }}
          >
            Reset filter Hotel
          </Button>
        </div>
      )}
    </section>
  );
}
