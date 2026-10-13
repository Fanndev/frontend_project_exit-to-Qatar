import { SidebarProvider } from "../components/ui/sidebar";
import { TooltipProvider } from "../components/ui/tooltip";
import { AdminSidebar } from "../features/admin-navigation/AdminSidebar";
import { AdminTopbar } from "../features/admin-navigation/AdminTopbar";
import "../features/admin-ui/admin-theme.css";
import { getDashboardPreview } from "../features/admin-dashboard/dashboardPreview";
import { DemoTaskProvider } from "../features/admin-dashboard/DemoTaskProvider";
import { StaffNotesProvider } from "../features/team-notes/StaffNotesProvider";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DemoTaskProvider><StaffNotesProvider><TooltipProvider>
      <SidebarProvider className="admin-theme bg-background" style={{ "--sidebar-width": "16.5rem", "--sidebar-width-icon": "4.5rem" } as React.CSSProperties}>
        <AdminSidebar />
        <main className="flex-1 min-w-0">
          <AdminTopbar />
          <div className="admin-content">
            {getDashboardPreview() && <p role="note" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">DATA DEMO — preview frontend terpisah. Seluruh angka, jamaah, dan tugas adalah contoh; database tidak diubah.</p>}
            {children}
          </div>
        </main>
      </SidebarProvider>
    </TooltipProvider></StaffNotesProvider></DemoTaskProvider>
  );
}
