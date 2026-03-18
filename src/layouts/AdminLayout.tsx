import { SidebarProvider, SidebarTrigger } from "../components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <AdminSidebar />
      <main className="w-screen">
        <SidebarTrigger />
        <div className="p-3">{children}</div>
      </main>
    </SidebarProvider>
  );
}
