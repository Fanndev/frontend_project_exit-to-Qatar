import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Search } from "lucide-react";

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
import { Input } from "./ui/input";

export function MyTable<T extends { id: string | number }>({
  columns,
  data,
  bulkActions,
  isLoading,
  formURL,
  searchKeys,
  searchPlaceholder = "Cari data...",
}: DynamicTableProps<T>) {
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredData = useMemo(() => {
    if (!searchQuery || !searchKeys || searchKeys.length === 0) return data;
    const lowerQuery = searchQuery.toLowerCase();
    return data.filter((item) =>
      searchKeys.some((key) => {
        const val = item[key];
        return val != null && String(val).toLowerCase().includes(lowerQuery);
      })
    );
  }, [data, searchQuery, searchKeys]);

  const selectedItems = data.filter((item) => selectedIds.includes(item.id));
  const clearSelection = () => setSelectedIds([]);

  const toggleSelectAll = () => {
    setSelectedIds(
      selectedIds.length === filteredData.length
        ? []
        : filteredData.map((item) => item.id),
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
    <div className="w-full space-y-4">
      {/* Top Bar: Search & Tambah */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="w-full sm:w-72 relative">
          {searchKeys && searchKeys.length > 0 && (
            <>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={searchPlaceholder}
                className="pl-9 bg-white"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </>
          )}
        </div>
        {formURL && (
          <Button onClick={() => navigate(formURL)} className="w-full sm:w-auto">
            Tambah
          </Button>
        )}
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between p-3 bg-primary/5 border border-primary/20 rounded-lg animate-in slide-in-from-top-2">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-primary">
              {selectedIds.length} Item Terpilih
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              className="text-xs h-7"
            >
              Batal
            </Button>
          </div>

          {bulkActions && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="gap-2">
                  Aksi Masal <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {bulkActions.map((action, idx) => (
                  <DropdownMenuItem
                    key={idx}
                    onClick={() => {
                      action.onAction(selectedItems);
                      clearSelection();
                    }}
                  >
                    {action.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}

      {/* Desktop View: Tabel */}
      <div className="hidden md:block rounded-md border bg-white overflow-x-auto shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px] text-center">
                <Checkbox
                  checked={
                    selectedIds.length === filteredData.length &&
                    filteredData.length > 0
                  }
                  onCheckedChange={toggleSelectAll}
                />
              </TableHead>
              {columns.map((col) => (
                <TableHead
                  key={String(col.key)}
                  className="whitespace-nowrap font-semibold text-white"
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
                  className="text-center py-10"
                >
                  Memuat data...
                </TableCell>
              </TableRow>
            ) : filteredData.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + 1}
                  className="text-center py-10 text-muted-foreground"
                >
                  Tidak ada data.
                </TableCell>
              </TableRow>
            ) : (
              filteredData.map((item) => (
                <TableRow
                  key={item.id}
                  className={selectedIds.includes(item.id) ? "bg-muted/30" : ""}
                >
                  <TableCell className="text-center">
                    <Checkbox
                      checked={selectedIds.includes(item.id)}
                      onCheckedChange={() => toggleSelectOne(item.id)}
                    />
                  </TableCell>
                  {columns.map((col) => (
                    <TableCell key={String(col.key)}>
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

      {/* Mobile View: Cards */}
      <div className="md:hidden flex flex-col gap-4">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground bg-white rounded-lg border shadow-sm">
            Memuat data...
          </div>
        ) : filteredData.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground bg-white rounded-lg border shadow-sm">
            Tidak ada data.
          </div>
        ) : (
          filteredData.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-xl shadow-sm border p-4 flex flex-col gap-4 relative transition-colors ${selectedIds.includes(item.id) ? "border-primary bg-primary/5" : "border-slate-200"
                }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-1">
                  <Checkbox
                    checked={selectedIds.includes(item.id)}
                    onCheckedChange={() => toggleSelectOne(item.id)}
                  />
                </div>
                <div className="flex flex-col w-full">
                  {/* Menggunakan kolom pertama sebagai Title jika memungkinkan */}
                  <span className="font-semibold text-lg text-slate-800 line-clamp-2">
                    {dataCols[0]?.render ? dataCols[0].render(item) : (item[dataCols[0]?.key as keyof T] as React.ReactNode)}
                  </span>
                  {dataCols[1] && (
                    <span className="text-sm text-muted-foreground">
                      {dataCols[1].label}: {dataCols[1].render ? dataCols[1].render(item) : (item[dataCols[1].key as keyof T] as React.ReactNode)}
                    </span>
                  )}
                </div>
              </div>

              {/* Sisa detail dirender sebagai list 2 kolom */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-3 bg-slate-50/50 p-3 rounded-lg">
                {dataCols.slice(2).map((col) => (
                  <div key={String(col.key)} className="flex flex-col">
                    <span className="text-xs font-medium text-slate-400 capitalize">{col.label}</span>
                    <div className="text-sm font-medium text-slate-700">
                      {col.render ? col.render(item) : (item[col.key as keyof T] as React.ReactNode)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer Action */}
              {actionCol && (
                <div className="border-t border-slate-100 pt-3 mt-1 flex justify-end">
                  {actionCol.render?.(item)}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
