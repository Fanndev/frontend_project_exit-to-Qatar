import "react-toastify/dist/ReactToastify.css";

import { Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import LoadingPage from "../components/LoadingPage";
import {
  HomePage,
  AdminLoginPage,
  AdminDashboard,
  AdminStaff,
  AdminStaffForm,
  AdminService,
  AdminServiceForm,
  AdminInvoice,
  AdminInvoiceForm,
  AdminCustomer,
  AdminCustomerForm,
} from "./pages";
import { MyPage } from "../pages/TestComponent";

export default function Router() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingPage />}>
        <Routes>
          <>
            <Route path="/" element={<HomePage />} />
            <Route path="/testc" element={<MyPage />} />
            <Route path="/admin">
              <Route path="login" element={<AdminLoginPage />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              {/* STAFF ROUTES */}
              <Route path="staffs" element={<AdminStaff />} />
              <Route path="staffs/form" element={<AdminStaffForm />} />
              {/* SERVICE ROUTES */}
              <Route path="services" element={<AdminService />} />
              <Route path="services/form" element={<AdminServiceForm />} />
              {/* INVOICE ROUTES */}
              <Route path="invoices" element={<AdminInvoice />} />
              {/* <Route path="invoices/form" element={<AdminInvoiceForm />} /> */}
              {/* CUSTOMER ROUTES */}
              <Route path="customers" element={<AdminCustomer />} />
              <Route path="customers/form" element={<AdminCustomerForm />} />
            </Route>
            <Route path="*" element={<HomePage />} />
          </>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
