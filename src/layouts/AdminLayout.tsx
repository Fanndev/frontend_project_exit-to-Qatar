import { useEffect } from "react";
import { SidebarProvider } from "../components/ui/sidebar";
import { TooltipProvider } from "../components/ui/tooltip";
import { AdminSidebar } from "../features/admin-navigation/AdminSidebar";
import { AdminTopbar } from "../features/admin-navigation/AdminTopbar";
import { useAuthStore } from "../stores/authStore";
import { useShallow } from "zustand/shallow";
import { useNavigate } from "react-router-dom";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { checkCredential } = useAuthStore(
    useShallow((state) => ({
      checkCredential: state.checkCredential,
    })),
  );

  const navigate = useNavigate();

  useEffect(() => {
    checkCredential().then((isValid) => {
      if (!isValid) navigate("/admin/login");
    });
  }, [checkCredential, navigate]);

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
