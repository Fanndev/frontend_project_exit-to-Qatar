import { lazy } from "react";

//
export const NotFoundPage = lazy(() => import("./../pages/error/404"));

// Guest Page Loaders (Prefetchable)
const loadHome = () => import("./../pages/guest/Home");
const loadJadwalBus = () => import("./../pages/guest/JadwalBus");
const loadInfoTerkini = () => import("./../pages/guest/InfoTerkini");
const loadInfoTerkiniDetail = () => import("./../pages/guest/InfoTerkiniDetail");
const loadCalculator = () => import("./../pages/guest/CalculatorPage");
const loadKontak = () => import("./../pages/guest/Kontak");
const loadRegister = () => import("./../pages/guest/RegisterPage");
const loadInvoiceDetail = () => import("./../pages/guest/InvoiceDetailPage");
const loadPaymentStatus = () => import("./../pages/guest/PaymentStatusPage");
const loadCheckIn = () => import("./../pages/guest/CheckInPage");
const loadTentangKami = () => import("./../pages/guest/TentangKami");
const loadRefund = () => import("./../pages/guest/RefundPage");
const loadVisaRegistration = () => import("./../pages/guest/VisaRegistrationPage");
const loadVisaPayment = () => import("./../pages/guest/VisaPaymentPage");
const loadPackagePayment = () => import("../pages/guest/PackagePaymentPage");

export const HomePage = lazy(loadHome);
export const JadwalBusPage = lazy(loadJadwalBus);
export const InfoTerkiniPage = lazy(loadInfoTerkini);
export const InfoTerkiniDetailPage = lazy(loadInfoTerkiniDetail);
export const CalculatorPage = lazy(loadCalculator);
export const KontakPage = lazy(loadKontak);
export const RegisterPage = lazy(loadRegister);
export const InvoiceDetailPage = lazy(loadInvoiceDetail);
export const PaymentStatusPage = lazy(loadPaymentStatus);
export const CheckInPage = lazy(loadCheckIn);
export const TentangKamiPage = lazy(loadTentangKami);
export const RefundPage = lazy(loadRefund);
export const VisaRegistrationPage = lazy(loadVisaRegistration);
export const VisaPaymentPage = lazy(loadVisaPayment);
export const PackagePaymentPage = lazy(loadPackagePayment);

/**
 * Prefetch target route code chunk before user clicks
 */
export const prefetchRoute = (path: string) => {
  const cleanPath = path.toLowerCase().split("?")[0];
  switch (cleanPath) {
    case "/":
    case "beranda":
      loadHome();
      break;
    case "/jadwal-bus":
    case "jadwal-bus":
      loadJadwalBus();
      loadRegister();
      break;
    case "/calculator":
    case "/lacak-visa":
    case "calculator":
      loadCalculator();
      break;
    case "/infoterkini":
    case "info terkini":
      loadInfoTerkini();
      break;
    case "/kontak":
    case "kontak":
      loadKontak();
      break;
    case "/register":
      loadRegister();
      break;
    case "/tentang-kami":
      loadTentangKami();
      break;
    default:
      break;
  }
};

/**
 * Prefetch all primary guest routes during idle time
 */
export const prefetchAllGuestRoutes = () => {
  if (typeof window === "undefined") return;

  const prefetch = () => {
    loadHome();
    loadJadwalBus();
    loadCalculator();
    loadInfoTerkini();
    loadKontak();
    loadRegister();
  };

  if ("requestIdleCallback" in window) {
    (window as any).requestIdleCallback(prefetch, { timeout: 3000 });
  } else {
    setTimeout(prefetch, 1200);
  }
};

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
