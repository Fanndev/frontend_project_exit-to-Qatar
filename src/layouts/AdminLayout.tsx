import { SidebarProvider } from "../components/ui/sidebar";
import { TooltipProvider } from "../components/ui/tooltip";
import { AdminSidebar } from "../features/admin-navigation/AdminSidebar";
import { AdminTopbar } from "../features/admin-navigation/AdminTopbar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AdminSidebar />
        <main className="flex-1 min-w-0">
          <AdminTopbar />
          <div className="p-3 sm:p-6">{children}</div>
        </main>
      </SidebarProvider>
    </TooltipProvider>
  );
}
