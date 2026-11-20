import { SidebarProvider } from "../components/ui/sidebar";
import { TooltipProvider } from "../components/ui/tooltip";
import { AdminSidebar } from "../features/admin-navigation/AdminSidebar";
import { AdminTopbar } from "../features/admin-navigation/AdminTopbar";
import "../features/admin-ui/admin-theme.css";
import { StaffNotesProvider } from "../features/team-notes/StaffNotesProvider";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <StaffNotesProvider>
      <TooltipProvider>
        <SidebarProvider className="admin-theme bg-background" style={{ "--sidebar-width": "16.5rem", "--sidebar-width-icon": "4.5rem" } as React.CSSProperties}>
          <AdminSidebar />
          <main className="flex-1 min-w-0">
            <AdminTopbar />
            <div className="admin-content">
              {children}
            </div>
          </main>
        </SidebarProvider>
      </TooltipProvider>
    </StaffNotesProvider>
  );
}
