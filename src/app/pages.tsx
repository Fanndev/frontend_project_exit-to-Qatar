import { lazy } from "react";

// Guest Pages
export const HomePage = lazy(() => import("./../pages/guest/Home"));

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

// Admin/Services
export const AdminService = lazy(
  () => import("../pages/admin/sections/services/page"),
);
export const AdminServiceForm = lazy(
  () => import("../pages/admin/sections/services/form"),
);

// Admin/Invoices
export const AdminInvoice = lazy(
  () => import("../pages/admin/sections/invoices/page"),
);
export const AdminInvoiceForm = lazy(
  () => import("../pages/admin/sections/invoices/form"),
);

// Admin/Customers
export const AdminCustomer = lazy(
  () => import("../pages/admin/sections/customers/page"),
);
export const AdminCustomerForm = lazy(
  () => import("../pages/admin/sections/customers/form"),
);
