import { useEffect } from "react";
import { SidebarProvider, SidebarTrigger } from "../components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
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
    <SidebarProvider>
      <AdminSidebar />
      <main className="flex-1 min-w-0">
        <SidebarTrigger />
        <div className="p-3">{children}</div>
      </main>
    </SidebarProvider>
  );
}
