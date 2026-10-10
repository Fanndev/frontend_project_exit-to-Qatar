import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import AdminLayout from "../../layouts/AdminLayout";
import { useAuthStore } from "../../stores/authStore";
import { isAdminRouteAllowed, resolveAdminRole } from "./navigation";

export function AdminRouteGuard() {
  const location = useLocation();
  const accessToken = useAuthStore((state) => state.accessToken);
  const role = useAuthStore((state) => state.role);

  if (!accessToken || !role) return <Navigate to="/admin/login" replace />;
  if (!isAdminRouteAllowed(resolveAdminRole(role), location)) {
    return (
      <AdminLayout>
        <section role="alert" className="rounded-xl border border-border bg-background p-6">
          <h1 className="text-xl font-semibold text-foreground">Akses halaman dibatasi</h1>
          <p className="text-sm text-muted-foreground">Halaman ini tidak tersedia untuk role akun Anda.</p>
          <Link to="/admin/dashboard" className="text-sm font-semibold text-primary underline">Kembali ke Dashboard</Link>
        </section>
      </AdminLayout>
    );
  }
  return <Outlet />;
}
