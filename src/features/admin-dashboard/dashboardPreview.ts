import type { AccountRole } from "../../types/auth";

export interface DashboardMonitoringData {
  stayCounts: number[];
  services: { name: string; jamaahCount: number; packages: { name: string; jamaahCount: number; status: string }[] }[];
  visaCountdown: { id: number; name: string; packageName: string; expiresOn: string; remainingDays: number }[];
}
export interface DashboardPreviewData {
  actorRole: AccountRole;
  cancelledCount: number;
  monitoring: DashboardMonitoringData;
  departed: { buses: number; packages: number };
  residents: { id: number; name: string; stayDays: number; departureDate: string; packageName: string }[];
  tasks: { id: string; title: string; message: string; assignedBy: string; createdAt: string; unread: boolean }[];
}

// Only the dedicated local preview server defines this flag and payload.
// Production builds and the normal dev server ignore query strings/window injection.
export function getDashboardPreview(role?: AccountRole | null): DashboardPreviewData | null {
  if (!import.meta.env.DEV || import.meta.env.VITE_DASHBOARD_PREVIEW !== "true" || typeof window === "undefined") return null;
  const data = (window as Window & { __DASHBOARD_PREVIEW__?: DashboardPreviewData }).__DASHBOARD_PREVIEW__;
  return data && (!role || data.actorRole === role) ? data : null;
}
