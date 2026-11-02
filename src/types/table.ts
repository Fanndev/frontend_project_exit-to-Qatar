import React from "react";
export interface ColumnConfig<T> {
  key: keyof T | "actions" | "checkbox" | string;
  label: string | React.ReactNode;
  render?: (item: T, index?: number) => React.ReactNode; // Untuk kustomisasi UI di dalam cell
}

export interface DynamicTableProps<T> {
  columns: ColumnConfig<T>[];
  data: T[];
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
  onBulkDelete?: (selectedItems: T[]) => void;
  isLoading?: boolean;
  formURL?: string;
  bulkActions?: BulkAction<T>[];
  searchKeys?: (keyof T)[];
  searchPlaceholder?: string;
  detailURL?: string;
  showAddButton?: boolean;
  rowClassName?: (item: T) => string;
  onRowClick?: (item: T) => void;
  selectedIds?: (string | number)[];
  onSelectionChange?: (selectedIds: (string | number)[]) => void;
  disableBulkActionBar?: boolean;
  showSelection?: boolean;
}
export interface BulkAction<T> {
  label: string;
  onAction: (selectedItems: T[], clearSelection?: () => void) => boolean | void | Promise<boolean | void>;
  variant?: "default" | "outline" | "secondary";
  icon?: React.ReactNode;
}
