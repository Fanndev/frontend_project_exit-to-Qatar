import type { ReactNode } from "react";

export interface NavItem {
  key: string;
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  badge?: string | number;
  children?: NavItem[];
}

export interface NavGroup {
  group?: string;
  items: NavItem[];
}
