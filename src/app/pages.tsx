import { lazy } from "react";

//
export const NotFoundPage = lazy(() => import("./../pages/error/404"));

// Guest Pages
export const HomePage = lazy(() => import("./../pages/guest/Home"));
export const JadwalBusPage = lazy(() => import("./../pages/guest/JadwalBus"));
export const InfoTerkiniPage = lazy(() => import("./../pages/guest/InfoTerkini"));
export const InfoTerkiniDetailPage = lazy(() => import("./../pages/guest/InfoTerkiniDetail"));
export const CalculatorPage = lazy(() => import("./../pages/guest/CalculatorPage"));
export const KontakPage = lazy(() => import("./../pages/guest/Kontak"));
export const RegisterPage = lazy(() => import("./../pages/guest/RegisterPage"));
export const InvoiceDetailPage = lazy(() => import("./../pages/guest/InvoiceDetailPage"));
export const PaymentStatusPage = lazy(() => import("./../pages/guest/PaymentStatusPage"));
export const CheckInPage = lazy(() => import("./../pages/guest/CheckInPage"));
export const TentangKamiPage = lazy(() => import("./../pages/guest/TentangKami"));
export const RefundPage = lazy(() => import("./../pages/guest/RefundPage"));
export const VisaRegistrationPage = lazy(() => import("./../pages/guest/VisaRegistrationPage"));
export const VisaPaymentPage = lazy(() => import("./../pages/guest/VisaPaymentPage"));
export const PackagePaymentPage = lazy(
  () => import("../pages/guest/PackagePaymentPage"),
);

export const AdminBlacklist = lazy(
  () => import("../pages/admin/sections/blacklist/page"),
);

// Admin Pages
export const AdminLoginPage = lazy(
  () => import("./../pages/admin/auth/LoginPage"),
);

// AdminSections
export const AdminDashboard = lazy(
  () => import("../pages/admin/sections/Dashboard"),
);

// Admin/Staffs
export const AdminStaff = lazy(
  () => import("../pages/admin/sections/staff/page"),
);
export const AdminStaffForm = lazy(
  () => import("../pages/admin/sections/staff/form"),
);
export const AdminStaffDetail = lazy(
  () => import("../pages/admin/sections/staff/detail"),
);

// Admin/Services
export const AdminService = lazy(
  () => import("../pages/admin/sections/services/page"),
);
export const AdminServiceForm = lazy(
  () => import("../pages/admin/sections/services/form"),
);
export const AdminServiceDetail = lazy(
  () => import("../pages/admin/sections/services/detail"),
);

// Admin/Destinasi
export const AdminDestinasi = lazy(
  () => import("../pages/admin/sections/destinasi/page"),
);
export const AdminDestinasiForm = lazy(
  () => import("../pages/admin/sections/destinasi/form"),
);
export const AdminDestinasiDetail = lazy(
  () => import("../pages/admin/sections/destinasi/detail"),
);

// Admin/Invoices
export const AdminInvoice = lazy(
  () => import("../pages/admin/sections/invoices/page"),
);
export const AdminInvoiceForm = lazy(
  () => import("../pages/admin/sections/invoices/form"),
);
export const AdminInvoiceDetail = lazy(
  () => import("../pages/admin/sections/invoices/detail"),
);

// Admin/Customers
export const AdminCustomer = lazy(
  () => import("../pages/admin/sections/customers/page"),
);
export const AdminCustomerForm = lazy(
  () => import("../pages/admin/sections/customers/form"),
);
export const AdminAddJamaah = lazy(
  () => import("../pages/admin/sections/customers/AddJamaahPage"),
);
export const AdminCustomerDetail = lazy(
  () => import("../pages/admin/sections/customers/detail"),
);

// Admin/Payments
export const AdminPayment = lazy(
  () => import("../pages/admin/sections/payments/page"),
);

// Admin/Departures
export const AdminDeparture = lazy(
  () => import("../pages/admin/sections/departures/page"),
);
export const AdminDepartureDetail = lazy(
  () => import("../pages/admin/sections/departures/detail"),
);

// Admin/Refunds
export const AdminRefund = lazy(
  () => import("../pages/admin/sections/refunds/page"),
);

// Admin/Reports
export const AdminReports = lazy(
  () => import("../pages/admin/sections/reports/page"),
);

export const AdminFeedback = lazy(
  () => import("../pages/admin/sections/feedback/page"),
);
export const GuestFeedback = lazy(() => import('../pages/guest/FeedbackPage'));

// Admin/Buses
export const AdminBus = lazy(() => import("../pages/admin/sections/bus/page"));
export const AdminBusForm = lazy(
  () => import("../pages/admin/sections/bus/form"),
);
export const AdminBusDetail = lazy(
  () => import("../pages/admin/sections/bus/detail"),
);

// Admin/BankAccounts
export const AdminBankAccount = lazy(
  () => import("../pages/admin/sections/bank-accounts/page"),
);
export const AdminBankAccountForm = lazy(
  () => import("../pages/admin/sections/bank-accounts/form"),
);

// Admin/Visas
export const AdminVisa = lazy(
  () => import("../pages/admin/sections/visa/page"),
);
export const AdminVisaDetail = lazy(
  () => import("../pages/admin/sections/visa/detail"),
);

// Admin/Waves
export const AdminWavesPage = lazy(
  () => import("../pages/admin/sections/waves/page"),
);

// Admin/ThirdParty Settings
export const AdminThirdParty = lazy(
  () => import("../pages/admin/sections/third-party/page"),
);
