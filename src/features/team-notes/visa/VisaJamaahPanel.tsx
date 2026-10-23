import { useEffect, useId, useState } from "react";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { useStaffNotes } from "../staffNotesContext";
import type { TeamApi } from "../teamApi";
import { teamError } from "../teamData";
import { classifyVisaJamaah, visaStages, type VisaJamaah } from "./visaApi";
import { VisaJamaahDialog } from "./VisaJamaahDialog";
import { VisaIssueDialog } from "./VisaIssueDialog";

export function VisaJamaahPanel({
  packageId,
  onChanged,
}: {
  packageId?: number;
  onChanged?: () => void;
}) {
  const { api } = useStaffNotes()!;
  const panelId = useId();
  const [page, setPage] = useState(1);
  const [checked, setChecked] = useState<{
    owner: TeamApi;
    packageId?: number;
    ids: number[];
  }>();
  const [issuing, setIssuing] = useState<{
    owner: TeamApi;
    packageId: number;
    rows: VisaJamaah[];
  }>();
  const [version, setVersion] = useState(0),
    [tab, setTab] = useState<"pending" | "issued" | "unknown">("pending"),
    [search, setSearch] = useState("");
  const [response, setResponse] = useState<{
    owner: TeamApi;
    key: string;
    data?: VisaJamaah[];
    error?: string;
  }>();
  const [selected, setSelected] = useState<{
    owner: TeamApi;
    packageId: number;
    row: VisaJamaah;
  }>();
  const [notice, setNotice] = useState("");
  const key = packageId + ":" + version;
  const current =
    response?.owner === api && response.key === key ? response : undefined;
  useEffect(() => {
    if (!packageId) return;
    let live = true;
    void api.visa
      .list(packageId)
      .then((data) => {
        if (live && api.active()) setResponse({ owner: api, key, data });
      })
      .catch((error) => {
        if (live && api.active())
          setResponse({ owner: api, key, error: teamError(error) });
      });
    return () => {
      live = false;
    };
  }, [api, packageId, key]);
  useEffect(() => {
    const refresh = () => setVersion((n) => n + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  const groups = current?.data ? classifyVisaJamaah(current.data) : undefined;
  const visible = (groups?.[tab] || []).filter((row) =>
    [row.full_name, row.passport_number, row.visa_number].some((value) =>
      value?.toLowerCase().includes(search.trim().toLowerCase()),
    ),
  );
  const pages = Math.max(1, Math.ceil(visible.length / 10));
  const activePage = Math.min(page, pages);
  const pageRows = visible.slice((activePage - 1) * 10, activePage * 10);
  const selectedIds =
    checked?.owner === api && checked.packageId === packageId
      ? checked.ids
      : [];
  const eligible =
    groups?.pending.filter((row) => row.visa_status === "visa_processing") ||
    [];
  const selection = eligible.filter((row) => selectedIds.includes(row.id));
  const toggle = (id: number) =>
    setChecked({
      owner: api,
      packageId,
      ids: selectedIds.includes(id)
        ? selectedIds.filter((n) => n !== id)
        : [...selectedIds, id],
    });
  return (
    <section
      aria-label="Jamaah Visa Only terbaru"
      className="min-w-0 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Jamaah Visa Only</h3>
        <Button
          type="button"
          variant="outline"
          disabled={!packageId}
          onClick={() => setVersion((n) => n + 1)}
          className="min-h-11"
        >
          <RefreshCw aria-hidden="true" className="size-4" /> Segarkan Jamaah
        </Button>
      </div>
      <p role="status" aria-atomic="true" className="text-sm text-primary">
        {notice}
      </p>
      {!packageId ? (
        <p className="text-sm text-muted-foreground">
          Pilih paket untuk melihat jamaah.
        </p>
      ) : !current ? (
        <p role="status">Memuat jamaah…</p>
      ) : current.error ? (
        <div role="alert" className="space-y-2">
          <p>{current.error}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => setVersion((n) => n + 1)}
          >
            Coba Lagi
          </Button>
        </div>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Status visa jamaah"
            className="flex flex-wrap gap-2"
            onKeyDown={(event) => {
              if (
                !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
              )
                return;
              event.preventDefault();
              const buttons = Array.from(
                event.currentTarget.querySelectorAll<HTMLButtonElement>(
                  '[role="tab"]',
                ),
              );
              const at = buttons.indexOf(
                document.activeElement as HTMLButtonElement,
              );
              const next =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? 2
                    : (at + (event.key === "ArrowRight" ? 1 : 2)) % 3;
              buttons[next]?.click();
              buttons[next]?.focus();
            }}
          >
            {(["pending", "issued", "unknown"] as const).map((value) => (
              <Button
                key={value}
                type="button"
                role="tab"
                id={panelId + value}
                aria-controls={panelId + "rows"}
                aria-selected={tab === value}
                tabIndex={tab === value ? 0 : -1}
                variant={tab === value ? "default" : "outline"}
                className="min-h-11 whitespace-normal"
                onClick={() => {
                  setTab(value);
                  setPage(1);
                }}
              >
                {value === "pending"
                  ? "Visa Belum Terbit"
                  : value === "issued"
                    ? "Visa Sudah Terbit"
                    : "Periksa Status"}{" "}
                {groups?.[value].length}
              </Button>
            ))}
          </div>
          <div>
            <label htmlFor={panelId + "search"} className="sr-only">
              Cari jamaah visa
            </label>
            <Input
              id={panelId + "search"}
              type="search"
              placeholder="Cari nama, paspor, nomor visa…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="min-h-11"
            />
          </div>
          {!!selection.length && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2">
              <span className="text-sm font-medium text-primary">
                {selection.length} jamaah dipilih
              </span>
              <Button
                type="button"
                className="min-h-11"
                onClick={() => {
                  if (packageId)
                    setIssuing({ owner: api, packageId, rows: selection });
                }}
              >
                <CheckCircle2 aria-hidden="true" className="size-4" />
                Tandai Visa Terbit
              </Button>
            </div>
          )}
          <div
            id={panelId + "rows"}
            role="tabpanel"
            aria-labelledby={panelId + tab}
            className="overflow-hidden rounded-xl border bg-card"
          >
            <table
              aria-label="Jamaah Visa Only"
              className="w-full table-fixed text-left text-sm"
            >
              <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="w-11">
                    <span className="sr-only">Pilih</span>
                  </th>
                  <th scope="col" className="px-2 py-3 font-medium">
                    Jamaah
                  </th>
                  <th
                    scope="col"
                    className="hidden px-3 py-3 font-medium sm:table-cell"
                  >
                    Nomor paspor
                  </th>
                  <th
                    scope="col"
                    className="hidden px-3 py-3 font-medium md:table-cell"
                  >
                    Status visa
                  </th>
                  <th scope="col" className="w-20 px-2 py-3 font-medium">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {!visible.length && (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-6 text-center text-muted-foreground"
                    >
                      {search
                        ? "Tidak ada jamaah yang cocok."
                        : "Tidak ada jamaah pada status ini."}
                    </td>
                  </tr>
                )}
                {pageRows.map((row) => (
                  <tr
                    key={row.id}
                    className={
                      selectedIds.includes(row.id)
                        ? "bg-primary/5"
                        : "hover:bg-muted/20"
                    }
                  >
                    <td className="p-0 text-center">
                      {tab === "pending" && (
                        <label className="flex min-h-11 w-11 cursor-pointer items-center justify-center">
                          <input
                            type="checkbox"
                            className="size-4 accent-primary focus-visible:outline-2 focus-visible:outline-ring"
                            aria-label={"Pilih " + row.full_name}
                            checked={selectedIds.includes(row.id)}
                            disabled={row.visa_status !== "visa_processing"}
                            title={
                              row.visa_status !== "visa_processing"
                                ? "Visa harus dalam tahap diproses terlebih dahulu"
                                : undefined
                            }
                            onChange={() => toggle(row.id)}
                          />
                        </label>
                      )}
                    </td>
                    <td className="px-2 py-2 [overflow-wrap:anywhere]">
                      <span className="font-medium">{row.full_name}</span>
                      <span className="mt-1 block text-xs text-muted-foreground sm:hidden">
                        {row.passport_number || "Paspor belum diisi"}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground md:hidden">
                        {visaStages[row.visa_status || ""] || "Periksa status"}
                      </span>
                    </td>
                    <td className="hidden px-3 py-2 [overflow-wrap:anywhere] sm:table-cell">
                      {row.passport_number || "—"}
                    </td>
                    <td className="hidden px-3 py-2 md:table-cell">
                      <span className="inline-block rounded-full bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary">
                        {visaStages[row.visa_status || ""] || "Periksa status"}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <Button
                        type="button"
                        variant="ghost"
                        className="min-h-11 px-2"
                        aria-label={"Buka " + row.full_name}
                        onClick={() => {
                          setNotice("");
                          setSelected({ owner: api, packageId, row });
                        }}
                      >
                        Buka
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
              <span>
                {visible.length} jamaah · {activePage}/{pages}
              </span>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 px-2"
                  disabled={activePage <= 1}
                  onClick={() => setPage(activePage - 1)}
                >
                  Sebelumnya
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 px-2"
                  disabled={activePage >= pages}
                  onClick={() => setPage(activePage + 1)}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
      {selected &&
        selected.owner === api &&
        selected.packageId === packageId && (
          <VisaJamaahDialog
            api={api}
            row={selected.row}
            packageId={packageId}
            close={() => setSelected(undefined)}
            changed={(message, issued) => {
              if (!api.active()) return;
              setSelected(undefined);
              setNotice(message);
              setSearch("");
              if (issued) setTab("issued");
              setVersion((n) => n + 1);
              onChanged?.();
            }}
          />
        )}
      {issuing?.owner === api && issuing.packageId === packageId && (
        <VisaIssueDialog
          api={api}
          packageId={packageId}
          rows={issuing.rows}
          close={() => setIssuing(undefined)}
          changed={(ids, complete) => {
            setChecked({
              owner: api,
              packageId,
              ids: selectedIds.filter((id) => !ids.includes(id)),
            });
            if (ids.length) {
              setNotice(
                `${ids.length} jamaah berhasil dipindahkan ke Visa Sudah Terbit.`,
              );
              setVersion((n) => n + 1);
              onChanged?.();
            }
            if (complete) {
              setIssuing(undefined);
              setTab("issued");
              setSearch("");
              setPage(1);
            }
          }}
        />
      )}
    </section>
  );
}
