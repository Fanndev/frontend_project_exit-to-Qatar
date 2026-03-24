import "react-toastify/dist/ReactToastify.css";

import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import LoadingPage from "../components/LoadingPage";

// Guest Pages
const HomePage = lazy(() => import("./../pages/guest/Home"));

// Admin Pages
const AdminLoginPage = lazy(() => import("./../pages/admin/auth/LoginPage"));

// AdminSections
const AdminDashboard = lazy(() => import("../pages/admin/sections/Dashboard"));
const AdminStaff = lazy(() => import("../pages/admin/sections/staff/page"));
const StaffForm = lazy(() => import("../pages/admin/sections/staff/form"));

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
              <Route path="staff" element={<AdminStaff />} />
              <Route path="staff/form" element={<StaffForm />} />
            </Route>
          </>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
