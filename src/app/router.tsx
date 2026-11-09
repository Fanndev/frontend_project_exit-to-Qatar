import { Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import {
  HomePage,
  AdminLoginPage,
  AdminDashboard,
  AdminStaff,
  AdminStaffForm,
  AdminService,
  AdminServiceForm,
  AdminServiceDetail,
  AdminDestinasi,
  AdminDestinasiForm,
  AdminDestinasiDetail,
  AdminCustomer,
  AdminCustomerForm,
  AdminAddJamaah,
  AdminStaffDetail,
  AdminCustomerDetail,
  AdminBus,
  AdminBusDetail,
  AdminBusForm,
  AdminPayment,
  AdminDeparture,
  AdminDepartureDetail,
  AdminRefund,
  AdminReports,
  JadwalBusPage,
  InfoTerkiniPage,
  InfoTerkiniDetailPage,
  CalculatorPage,
  KontakPage,
  RegisterPage,
  InvoiceDetailPage,
  PaymentStatusPage,
  CheckInPage,
  TentangKamiPage,
  RefundPage,
  AdminBankAccount,
  AdminBankAccountForm,
  AdminBlacklist,
  VisaRegistrationPage,
  VisaPaymentPage,
  AdminVisa,
  AdminVisaDetail,
  AdminWavesPage,
  PackagePaymentPage,
  AdminThirdParty,
  AdminFeedback,
  GuestFeedback,
  prefetchAllGuestRoutes,
} from "./pages";
import { MyPage } from "../pages/TestComponent";
import NotFoundPage from "../pages/error/404";
import AdminSettings from "../pages/admin/sections/settings/page";
import { AdminRouteGuard } from "../features/admin-navigation/AdminRouteGuard";
import { LegacyInvoiceRedirect } from "../features/admin-finance/LegacyInvoiceRedirect";
import ScrollToTop from "../components/ScrollToTop";
import RouteLoadingIndicator from "../components/RouteLoadingIndicator";
import PolicyPage from "../pages/guest/PolicyPage";

export default function Router() {
  useEffect(() => {
    prefetchAllGuestRoutes();
  }, []);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<RouteLoadingIndicator />}>
        <Routes>
          <>
            <Route path="/" element={<HomePage />} />
            <Route path="/pesan-dan-kesan" element={<GuestFeedback />} />
            <Route path="/jadwal-bus" element={<JadwalBusPage />} />
            <Route path="/infoterkini" element={<InfoTerkiniPage />} />
            <Route path="/infoterkini/:id" element={<InfoTerkiniDetailPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/lacak-visa" element={<CalculatorPage />} />
            <Route path="/kontak" element={<KontakPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/invoice-detail" element={<InvoiceDetailPage />} />
            <Route path="/payment-status" element={<PaymentStatusPage />} />
            <Route path="/check-in" element={<CheckInPage />} />
            <Route path="/tentang-kami" element={<TentangKamiPage />} />
            <Route path="/syarat-ketentuan" element={<PolicyPage kind="terms" />} />
            <Route path="/kebijakan-privasi" element={<PolicyPage kind="privacy" />} />
            <Route path="/kebijakan-pembatalan" element={<PolicyPage kind="cancellation" />} />
            <Route path="/refund" element={<RefundPage />} />
            <Route path="/daftar-visa" element={<VisaRegistrationPage />} />
            <Route path="/visa-payment/:id" element={<VisaPaymentPage />} />
            <Route path="/package-payment/:invoice" element={<PackagePaymentPage />} />
            {import.meta.env.DEV && <Route path="/testc" element={<MyPage />} />}
            <Route path="/admin">
              <Route path="login" element={<AdminLoginPage />} />
              <Route element={<AdminRouteGuard />}>
              <Route path="dashboard" element={<AdminDashboard />} />
              {/* STAFF ROUTES */}
              <Route path="staffs" element={<AdminStaff />} />
              <Route path="staffs/form" element={<AdminStaffForm />} />
              <Route path="staffs/:id" element={<AdminStaffDetail />} />
              {/* SERVICE ROUTES */}
              <Route path="services" element={<AdminService />} />
              <Route path="services/form" element={<AdminServiceForm />} />
              <Route path="services/:id" element={<AdminServiceDetail />} />
              {/* INFORMASI TERKINI ROUTES */}
              <Route path="infoterkini" element={<AdminDestinasi />} />
              <Route path="infoterkini/form" element={<AdminDestinasiForm />} />
              <Route path="infoterkini/:id" element={<AdminDestinasiDetail />} />
              {/* INVOICE ROUTES */}
              <Route path="invoices" element={<LegacyInvoiceRedirect />} />
              <Route path="invoices/form" element={<LegacyInvoiceRedirect />} />
              <Route path="invoices/:id" element={<LegacyInvoiceRedirect />} />
              {/* CUSTOMER ROUTES */}
              <Route path="customers" element={<AdminCustomer />} />
              <Route path="customers/add" element={<AdminAddJamaah />} />
              <Route path="customers/form" element={<AdminCustomerForm />} />
              <Route path="customers/:id" element={<AdminCustomerDetail />} />
              {/* PAYMENT ROUTES */}
              <Route path="payments" element={<AdminPayment />} />
              {/* DEPARTURE ROUTES */}
              <Route path="departures" element={<AdminDeparture />} />
              <Route path="departures/:id" element={<AdminDepartureDetail />} />
              {/* REFUND ROUTES */}
              <Route path="refunds" element={<AdminRefund />} />
              {/* REPORT ROUTES */}
              <Route path="reports" element={<AdminReports />} />
              <Route path="feedback" element={<AdminFeedback />} />
              {/* BUS ROUTES */}
              <Route path="buses" element={<AdminBus />} />
              <Route path="buses/form" element={<AdminBusForm />} />
              <Route path="buses/:id" element={<AdminBusDetail />} />
              {/* BANK ACCOUNT ROUTES */}
              <Route path="bank-accounts" element={<AdminBankAccount />} />
              <Route path="bank-accounts/form" element={<AdminBankAccountForm />} />
              {/* BLACKLIST ROUTES */}
              <Route path="blacklist" element={<AdminBlacklist />} />
              {/* VISA ROUTES */}
              <Route path="visas" element={<AdminVisa />} />
              <Route path="visas/:id" element={<AdminVisaDetail />} />
              {/* WAVES ROUTES */}
              <Route path="waves" element={<AdminWavesPage />} />
              {/* THIRD PARTY CONFIG ROUTES */}
              <Route path="third-party" element={<AdminThirdParty />} />
              <Route path="settings" element={<AdminSettings />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
