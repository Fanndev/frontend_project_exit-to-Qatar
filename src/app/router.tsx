import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import LoadingPage from "../components/LoadingPage";

// Guest Pages
const HomePage = lazy(() => import("./../pages/guest/Home"));

// Admin Pages
const AdminLoginPage = lazy(() => import("./../pages/admin/auth/LoginPage"));

// AdminSections
const AdminDashboard = lazy(() => import("../pages/admin/sections/Dashboard"));
const AdminCustomer = lazy(
  () => import("../pages/admin/sections/customer/page"),
);

export default function Router() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingPage />}>
        <Routes>
          <>
            <Route path="/" element={<HomePage />} />
            <Route path="/admin">
              <Route path="login" element={<AdminLoginPage />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="customers" element={<AdminCustomer />} />
            </Route>
          </>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
