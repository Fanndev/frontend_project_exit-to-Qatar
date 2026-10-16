import { useState } from "react";
import { Button } from "../../../components/ui/button";
import type { Format, ReportContext, SourceRow } from "./editorData";
function Names({ rows }: { rows: SourceRow[] }) {
  const [limit, setLimit] = useState(50);
  return (
    <>
      <ol className="mt-2 space-y-2 text-sm">
        {rows.slice(0, limit).map((row) => (
          <li
            key={row.id}
            className="rounded-lg border border-border p-2 [overflow-wrap:anywhere]"
          >
            {row.full_name}
            <span className="block text-xs text-muted-foreground">
              #{row.id} · {row.variant__name || "Varian belum ditentukan"} ·{" "}
              {row.visa_status || row.status}
            </span>
          </li>
        ))}
      </ol>
      {rows.length > limit && (
        <Button
          type="button"
          variant="outline"
          className="mt-2 min-h-11"
          onClick={() => setLimit((n) => n + 50)}
        >
          Lihat nama lainnya ({Math.min(limit, rows.length)}/{rows.length})
        </Button>
      )}
    </>
  );
}
export function SourcePanel({
  context,
  kind,
}: {
  context: ReportContext;
  kind: Format;
}) {
  const source = context.source_snapshot;
  return (
    <div className="min-w-0 space-y-3 text-sm [overflow-wrap:anywhere]">
      <p className="font-semibold">
        {context.package.name} · {context.package.group}
      </p>
      {kind === "visa" ? (
        <>
          <p className="font-semibold tabular-nums">
            {context.result.pending_count} jamaah belum terbit
          </p>
          <p>
            Status visa belum tersedia: {context.result.unknown_count} jamaah
          </p>
          <details>
            <summary className="min-h-11 cursor-pointer py-3">
              Daftar jamaah belum terbit · lengkap dari backend
            </summary>
            <Names rows={source.pending || []} />
          </details>
          {!!source.unknown?.length && (
            <details>
              <summary className="min-h-11 cursor-pointer py-3">
                Periksa status yang belum diketahui
              </summary>
              <Names rows={source.unknown} />
            </details>
          )}
        </>
      ) : (
        <>
          <p className="font-semibold tabular-nums">
            {context.result.jamaah_count} jamaah dalam sumber
          </p>
          <p>
            {context.quantity_basis.bus_count} bus tercatat pada cakupan laporan
          </p>
          <p className="text-xs text-muted-foreground">
            {context.quantity_basis.bus_definition}
          </p>
        </>
      )}
      {source.groups?.map((group, index) => (
        <details
          key={`${group.variant_id}:${index}`}
          className="rounded-lg border border-border p-3"
        >
          <summary className="min-h-11 cursor-pointer py-2">
            <span>{group.variant_name}</span>
            <span className="ml-2 font-semibold tabular-nums">
              {group.count} jamaah
            </span>
            {group.is_unknown && (
              <span className="block text-xs text-muted-foreground">
                Varian belum ditentukan / perlu pemeriksaan
              </span>
            )}
          </summary>
          <Names rows={group.jamaah} />
        </details>
      ))}
      {source.jamaah && (
        <details>
          <summary className="min-h-11 cursor-pointer py-3">
            Lihat dasar jumlah jamaah
          </summary>
          <Names rows={source.jamaah} />
        </details>
      )}
      <p className="text-xs text-muted-foreground">
        Sumber tidak dipotong pagination. Nama, status, dan dasar kuantitas
        read-only; data diperiksa ulang server saat simpan.
      </p>
    </div>
  );
}
