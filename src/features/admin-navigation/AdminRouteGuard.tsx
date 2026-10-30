import { useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import AdminLayout from "../../layouts/AdminLayout";
import { useAuthStore } from "../../stores/authStore";
import { isAdminRouteAllowed, resolveAdminRole } from "./navigation";

export function AdminRouteGuard() {
  const location = useLocation();
  // A new pathname gets a fresh verification; query changes retain the page's filter/form state.
  return <VerifiedAdminRoute key={location.pathname} />;
}

function VerifiedAdminRoute() {
  const location = useLocation();
  const accessToken = useAuthStore((state) => state.accessToken);
  const role = useAuthStore((state) => state.role);
  const userId = useAuthStore(state => state.userId);
  const checkCredential = useAuthStore(state => state.checkCredential);
  const [verified, setVerified] = useState<{ token: string; role: string | null; userId: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (accessToken && role) void checkCredential().then(valid => {
      if (cancelled || !valid) return;
      const current = useAuthStore.getState();
      setVerified({ token: current.accessToken, role: current.role, userId: current.userId });
    });
    return () => { cancelled = true; };
  }, [accessToken, role, userId, checkCredential]);

  if (!accessToken || !role) return <Navigate to="/admin/login" replace />;
  if (verified?.token !== accessToken || verified.role !== role || verified.userId !== userId) return <p role="status" className="p-6">Memeriksa akses akun…</p>;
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
