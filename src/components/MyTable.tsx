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
  selectedIds: controlledSelectedIds,
  onSelectionChange,
  disableBulkActionBar = false,
  showSelection = true,
}: DynamicTableProps<T>) {
  const navigate = useNavigate();
  const [internalSelectedIds, setInternalSelectedIds] = useState<(string | number)[]>([]);

  const selectedIds = controlledSelectedIds !== undefined ? controlledSelectedIds : internalSelectedIds;

  const setSelectedIdsHelper = (newIds: (string | number)[] | ((prev: (string | number)[]) => (string | number)[])) => {
    if (typeof newIds === "function") {
      const next = newIds(selectedIds);
      if (onSelectionChange) onSelectionChange(next);
      else setInternalSelectedIds(next);
    } else {
      if (onSelectionChange) onSelectionChange(newIds);
      else setInternalSelectedIds(newIds);
    }
  };

  const selectedItems = data.filter((item) => selectedIds.includes(item.id));
  const clearSelection = () => setSelectedIdsHelper([]);

  const toggleSelectAll = () => {
    setSelectedIdsHelper(
      selectedIds.length === data.length ? [] : data.map((item) => item.id),
    );
  };

  const toggleSelectOne = (id: string | number) => {
    setSelectedIdsHelper((prev) =>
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
      {showSelection && !disableBulkActionBar && selectedIds.length > 0 && (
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
              {showSelection && <TableHead className="w-[48px] text-center">
                <Checkbox
                  checked={
                    selectedIds.length === data.length && data.length > 0
                  }
                  onCheckedChange={toggleSelectAll}
                />
              </TableHead>}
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
                  colSpan={columns.length + (showSelection ? 1 : 0)}
                  className="text-center py-12 text-muted-foreground text-sm"
                >
                  Memuat data...
                </TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (showSelection ? 1 : 0)}
                  className="text-center py-12 text-muted-foreground text-sm"
                >
                  Tidak ada data.
                </TableCell>
              </TableRow>
            ) : (
              data.map((item, index) => (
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
                  {showSelection && <TableCell
                    className="text-center"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelectOne(item.id);
                    }}
                  >
                    <Checkbox checked={selectedIds.includes(item.id)} />
                  </TableCell>}
                  {columns.map((col) => (
                    <TableCell key={String(col.key)} className="text-sm font-medium text-slate-700">
                      {col.render
                        ? col.render(item, index)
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
          data.map((item, index) => {
            const isSelected = selectedIds.includes(item.id);
            const titleCol = dataCols[0];
            const subtitleCol = dataCols[1];
            const gridCols = dataCols.slice(2);
            const customRowClass = rowClassName ? rowClassName(item) : "";

            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border transition-all duration-200 hover:shadow-md ${
                  isSelected
                    ? "border-[#7a1f1f]/30 bg-rose-50/[0.02] shadow-sm shadow-[#7a1f1f]/5"
                    : `border-slate-200 shadow-sm ${customRowClass}`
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
                  {showSelection && <div
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelectOne(item.id);
                    }}
                    className="mt-1 shrink-0"
                  >
                    <Checkbox checked={isSelected} />
                  </div>}

                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-[15px] text-slate-800 leading-snug line-clamp-2">
                      {titleCol?.render
                        ? titleCol.render(item, index)
                        : (item[titleCol?.key as keyof T] as React.ReactNode)}
                    </div>
                    {subtitleCol && (
                      <div className="text-xs font-semibold text-slate-500 mt-1 line-clamp-1">
                        {subtitleCol.render
                          ? subtitleCol.render(item, index)
                          : (item[
                              subtitleCol.key as keyof T
                            ] as React.ReactNode)}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-colors mt-0.5">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>

                {/* Grid detail */}
                {gridCols.length > 0 && (
                  <div className="mx-4 mb-4 grid grid-cols-2 gap-x-4 gap-y-3.5 bg-slate-50/70 border border-slate-100 rounded-xl px-4 py-3.5 overflow-hidden">
                    {gridCols.map((col) => {
                      const colKeyLower = String(col.key).toLowerCase();
                      const colLabelLower = String(col.label).toLowerCase();
                      const isFullWidth = ["dokumen", "status", "package", "paket", "actions", "tahapan", "tahapan paket", "package_stage"].some(
                        (k) => colKeyLower.includes(k) || colLabelLower.includes(k)
                      );
                      return (
                        <div key={String(col.key)} className={`min-w-0 ${isFullWidth ? "col-span-2" : "col-span-1"}`}>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                            {col.label}
                          </p>
                          <div className="text-xs font-semibold text-slate-700 min-w-0 overflow-hidden">
                            {col.render
                              ? col.render(item, index)
                              : (item[col.key as keyof T] as React.ReactNode)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Footer */}
                {actionCol && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100/60 bg-slate-50/30 rounded-b-2xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      ID: #{String(item.id).padStart(4, "0")}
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


