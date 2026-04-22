import { useEffect } from "react";
import { SidebarProvider, SidebarTrigger } from "../components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import { useAuthStore } from "../stores/authStore";
import { useShallow } from "zustand/shallow";
import { useNavigate } from "react-router-dom";
import LoadingOverlay from "../components/LoadingOverlay";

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
    checkCredential().then(() => {
      if (useAuthStore.getState().isError) navigate("/admin/login");
    });
  }, []);
  return (
    <SidebarProvider>
      <LoadingOverlay />
      <AdminSidebar />
      <main className="w-screen">
        <SidebarTrigger />
        <div className="p-3">{children}</div>
      </main>
    </SidebarProvider>
  );
}
