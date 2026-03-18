import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import LoadingPage from "../components/LoadingPage";

// Guest Pages
const HomePage = lazy(() => import("./../pages/guest/Home"));

// Admin Pages
const AdminLoginPage = lazy(() => import("./../pages/admin/auth/LoginPage"));

// AdminSections

export default function Router() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingPage />}>
        <Routes>
          <>
            <Route path="/" element={<HomePage />} />
            <Route path="/admin">
              <Route path="login" element={<AdminLoginPage />} />
              <Route path="loading" element={<LoadingPage />} />
            </Route>
          </>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
