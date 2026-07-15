import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ArrowRight, Plus } from "lucide-react";

import type { DynamicTableProps } from "../types/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { Checkbox } from "./ui/checkbox";
import { Button } from "./ui/button";

// ─── Component ────────────────────────────────────────────────────────────────

export function MyTable<T extends { id: string | number }>({
  columns,
  data,
  bulkActions,
  isLoading,
  formURL,
  detailURL,
  showAddButton = true,
  rowClassName,
  onRowClick,
}: DynamicTableProps<T>) {
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);

  const selectedItems = data.filter((item) => selectedIds.includes(item.id));
  const clearSelection = () => setSelectedIds([]);

  const toggleSelectAll = () => {
    setSelectedIds(
      selectedIds.length === data.length ? [] : data.map((item) => item.id),
    );
  };

  const toggleSelectOne = (id: string | number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const actionCol = columns.find((c) => c.key === "actions");
  const dataCols = columns.filter((c) => c.key !== "actions");

  return (
    <div className="w-full space-y-3">
      {/* ── Top Bar ──────────────────────────────────────────────────────── */}
      {showAddButton ? (
        <div className="flex justify-end">
          {formURL && (
            <Button
              onClick={() => navigate(formURL)}
              className="w-full sm:w-auto shrink-0"
            >
              <Plus /> Tambah Data
            </Button>
          )}
        </div>
      ) : (
        ""
      )}

      {/* ── Bulk Action Bar ───────────────────────────────────────────────── */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between p-3.5 bg-rose-50/60 border border-[#7a1f1f]/20 rounded-2xl shadow-sm backdrop-blur-sm animate-in slide-in-from-top-4 duration-200">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-[#7a1f1f]">
              {selectedIds.length} jamaah terpilih
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={clearSelection}
              className="text-xs h-7 px-3 border-[#7a1f1f]/20 text-gray-600 hover:bg-[#7a1f1f]/5 hover:text-[#7a1f1f] rounded-lg"
            >
              Batal
            </Button>
          </div>

          {bulkActions && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="gap-1.5 h-8.5 bg-[#7a1f1f] hover:bg-[#631818] text-white shadow-sm font-bold rounded-lg px-4 transition-all">
                  Aksi Massal <ChevronDown className="w-3.5 h-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-xl border-slate-100 p-1 bg-white">
                {bulkActions.map((action, idx) => (
                  <DropdownMenuItem
                    key={idx}
                    className="cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-slate-50 hover:text-slate-900 transition-colors flex items-center gap-2"
                    onClick={async () => {
                      const res = await action.onAction(selectedItems, clearSelection);
                      if (res !== false) {
                        clearSelection();
                      }
                    }}
                  >
                    {action.icon && <span className="w-4 h-4 shrink-0 text-slate-500">{action.icon}</span>}
                    {action.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}

      {/* ── Desktop: Table ────────────────────────────────────────────────── */}
      <div className="hidden md:block rounded-xl border bg-white overflow-x-auto shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="w-[48px] text-center">
                <Checkbox
                  checked={
                    selectedIds.length === data.length && data.length > 0
                  }
                  onCheckedChange={toggleSelectAll}
                />
              </TableHead>
              {columns.map((col) => (
                <TableHead
                  key={String(col.key)}
                  className="whitespace-nowrap font-semibold text-slate-600 text-xs uppercase tracking-wide"
                >
                  {col.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>

          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + 1}
                  className="text-center py-12 text-muted-foreground text-sm"
                >
                  Memuat data...
                </TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + 1}
                  className="text-center py-12 text-muted-foreground text-sm"
                >
                  Tidak ada data.
                </TableCell>
              </TableRow>
            ) : (
              data.map((item) => (
                <TableRow
                  key={item.id}
                  onClick={() => onRowClick?.(item)}
                  className={`cursor-pointer transition-colors ${
                    selectedIds.includes(item.id)
                      ? "bg-primary/5"
                      : rowClassName
                        ? rowClassName(item)
                        : "hover:bg-slate-50/80"
                  }`}
                >
                  <TableCell
                    className="text-center"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelectOne(item.id);
                    }}
                  >
                    <Checkbox checked={selectedIds.includes(item.id)} />
                  </TableCell>
                  {columns.map((col) => (
                    <TableCell key={String(col.key)} className="text-sm font-medium text-slate-700">
                      {col.render
                        ? col.render(item)
                        : (item[col.key as keyof T] as React.ReactNode)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* ── Mobile: Cards ─────────────────────────────────────────────────── */}
      <div className="md:hidden flex flex-col gap-3">
        {isLoading ? (
          <MobileEmpty>Memuat data...</MobileEmpty>
        ) : data.length === 0 ? (
          <MobileEmpty>Tidak ada data.</MobileEmpty>
        ) : (
          data.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            const titleCol = dataCols[0];
            const subtitleCol = dataCols[1];
            const gridCols = dataCols.slice(2);
            const customRowClass = rowClassName ? rowClassName(item) : "";

            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border transition-all ${
                  isSelected
                    ? "border-primary/40 bg-primary/[0.03] shadow-sm shadow-primary/10"
                    : customRowClass || "border-slate-200 shadow-sm"
                }`}
              >
                {/* Header */}
                <div
                  className="flex items-start gap-3 p-4 cursor-pointer"
                  onClick={() => {
                    if (onRowClick) onRowClick(item);
                    else if (detailURL) navigate(`${detailURL}/${item.id}`);
                  }}
                >
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelectOne(item.id);
                    }}
                    className="mt-0.5 shrink-0"
                  >
                    <Checkbox checked={isSelected} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-[15px] text-slate-800 leading-snug line-clamp-2">
                      {titleCol?.render
                        ? titleCol.render(item)
                        : (item[titleCol?.key as keyof T] as React.ReactNode)}
                    </div>
                    {subtitleCol && (
                      <div className="text-sm text-muted-foreground mt-0.5 line-clamp-1">
                        {subtitleCol.render
                          ? subtitleCol.render(item)
                          : (item[
                              subtitleCol.key as keyof T
                            ] as React.ReactNode)}
                      </div>
                    )}
                  </div>

                  <ArrowRight className="w-4 h-4 text-slate-300 shrink-0 mt-1" />
                </div>

                {/* Grid detail */}
                {gridCols.length > 0 && (
                  <div className="mx-4 mb-3 grid grid-cols-2 gap-x-3 gap-y-3 bg-slate-50 rounded-xl px-3 py-3">
                    {gridCols.map((col) => (
                      <div key={String(col.key)}>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                          {col.label}
                        </p>
                        <div className="text-[13px] font-medium text-slate-700">
                          {col.render
                            ? col.render(item)
                            : (item[col.key as keyof T] as React.ReactNode)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Footer */}
                {actionCol && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
                    <span className="text-[11px] text-slate-400 font-mono">
                      #{String(item.id).padStart(4, "0")}
                    </span>
                    <div onClick={(e) => e.stopPropagation()}>
                      {actionCol.render?.(item)}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function MobileEmpty({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-14 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

export default MyTable;
