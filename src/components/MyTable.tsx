import { useState } from "react";
import type { DynamicTableProps } from "../types/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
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
import { Pencil, Trash2 } from "lucide-react";
export function MyTable<T extends { id: string | number }>({
  columns,
  data,
  onEdit,
  onDelete,
  bulkActions, // Prop baru
  isLoading,
}: DynamicTableProps<T>) {
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);

  const selectedItems = data.filter((item) => selectedIds.includes(item.id));

  // Fungsi pembantu setelah aksi sukses
  const clearSelection = () => setSelectedIds([]);

  // Logika Checkbox
  const toggleSelectAll = () => {
    if (selectedIds.length === data.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(data.map((item) => item.id));
    }
  };

  const toggleSelectOne = (id: string | number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  return (
    <div className="w-full space-y-4">
      {/* Dynamic Bulk Action Bar */}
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

          <div className="flex gap-2">
            {bulkActions ? (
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
            ) : null}
          </div>
        </div>
      )}
      <div className="rounded-md border bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {/* Header Checkbox */}
              <TableHead className="w-12.5">
                <Checkbox
                  checked={
                    selectedIds.length === data.length && data.length > 0
                  }
                  onCheckedChange={toggleSelectAll}
                />
              </TableHead>

              {columns.map((col) => (
                <TableHead
                  key={col.key as string}
                  className="whitespace-nowrap text-white"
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
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + 1}
                  className="text-center py-10 text-muted-foreground"
                >
                  Tidak ada data.
                </TableCell>
              </TableRow>
            ) : (
              data.map((item) => (
                <TableRow
                  key={item.id}
                  className={selectedIds.includes(item.id) ? "bg-muted/30" : ""}
                >
                  <TableCell>
                    <Checkbox
                      checked={
                        selectedIds.length === data.length ||
                        selectedIds.includes(item.id)
                      }
                      onCheckedChange={() => toggleSelectOne(item.id)}
                    />
                  </TableCell>

                  {columns.map((col) => (
                    <TableCell key={col.key as string}>
                      {col.key === "actions" ? (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onEdit?.(item)}
                            className="bg-white border border-slate-200 shadow-lg"
                          >
                            <Pencil className="w-4 h-4 text-blue-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onDelete?.(item)}
                            className="bg-white border border-slate-200 shadow-lg"
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      ) : // Gunakan render kustom jika ada, jika tidak tampilkan string biasa
                      col.render ? (
                        col.render(item)
                      ) : (
                        (item[col.key as keyof T] as React.ReactNode)
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
