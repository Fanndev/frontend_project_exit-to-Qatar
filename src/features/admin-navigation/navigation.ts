export type AdminRole = "super_admin" | "staff";

export type NavigationLocation = {
  pathname: string;
  search: string;
};

export type NavigationItem = {
  label: string;
  icon: IconName;
  roles: readonly AdminRole[];
  href?: string;
  children?: readonly NavigationItem[];
};

export type NavigationGroup = {
  label: "Utama" | "Operasional" | "Keuangan" | "Sistem";
  collapsibleRoles?: readonly AdminRole[];
  items: readonly NavigationItem[];
};

export type IconName =
  | "dashboard"
  | "report"
  | "feedback"
  | "package"
  | "news"
  | "jamaah"
  | "bus"
  | "departure"
  | "blacklist"
  | "payment"
  | "receipt"
  | "refund"
  | "staff"
  | "settings";

const allRoles: readonly AdminRole[] = ["super_admin", "staff"];

const navigationGroups: readonly NavigationGroup[] = [
  {
    label: "Utama",
    items: [
      { label: "Dashboard", icon: "dashboard", href: "/admin/dashboard", roles: allRoles },
      { label: "Tugas & Laporan Tim", icon: "report", href: "/admin/reports?view=team", roles: allRoles },
      { label: "Pesan dan Kesan", icon: "feedback", href: "/admin/feedback", roles: allRoles },
    ],
  },
  {
    label: "Operasional",
    items: [
      { label: "Paket", icon: "package", href: "/admin/services", roles: allRoles },
      { label: "Info Terkini", icon: "news", href: "/admin/infoterkini", roles: allRoles },
      { label: "Jamaah", icon: "jamaah", href: "/admin/customers", roles: allRoles },
      { label: "Bus", icon: "bus", href: "/admin/buses", roles: allRoles },
      { label: "Jadwal Keberangkatan", icon: "departure", href: "/admin/departures", roles: allRoles },
      { label: "Blacklist", icon: "blacklist", href: "/admin/blacklist", roles: allRoles },
    ],
  },
  {
    label: "Keuangan",
    collapsibleRoles: ["super_admin"],
    items: [
      {
        label: "Pembayaran",
        icon: "payment",
        href: "/admin/payments",
        roles: ["super_admin"],
      },
      { label: "Kwitansi", icon: "receipt", href: "/admin/invoices", roles: allRoles },
      { label: "Refund", icon: "refund", href: "/admin/refunds", roles: allRoles },
      { label: "Laporan Kwitansi", icon: "report", href: "/admin/reports?view=receipts", roles: ["super_admin"] },
    ],
  },
  {
    label: "Sistem",
    items: [
      { label: "Staff & Akses", icon: "staff", href: "/admin/staffs", roles: ["super_admin"] },
      { label: "Pengaturan", icon: "settings", href: "/admin/settings", roles: allRoles },
    ],
  },
];

export function resolveAdminRole(role: unknown): AdminRole {
  return role === "admin" ? "super_admin" : "staff";
}

function hasDeniedDestination(item: NavigationItem, role: AdminRole, location: NavigationLocation): boolean {
  return Boolean(
    (item.href && matchesHref(item.href, location) && !item.roles.includes(role)) ||
    item.children?.some((child) => hasDeniedDestination(child, role, location)),
  );
}

export function isAdminRouteAllowed(role: AdminRole, location: NavigationLocation): boolean {
  return !navigationGroups.some((group) => group.items.some((item) => hasDeniedDestination(item, role, location)));
}

function filterItem(item: NavigationItem, role: AdminRole): NavigationItem | null {
  if (!item.roles.includes(role)) return null;

  const children = item.children
    ?.map((child) => filterItem(child, role))
    .filter((child): child is NavigationItem => child !== null);

  return children ? { ...item, children } : item;
}

export function getNavigationGroups(role: AdminRole): NavigationGroup[] {
  return navigationGroups.map((group) => ({
    ...group,
    items: group.items
      .map((item) => filterItem(item, role))
      .filter((item): item is NavigationItem => item !== null),
  }));
}

function matchesHref(href: string, location: NavigationLocation) {
  const [pathname, expectedSearch = ""] = href.split("?");
  let currentPath = location.pathname.toLowerCase();
  try {
    currentPath = decodeURIComponent(location.pathname).toLowerCase();
  } catch {
    // Keep the original path for malformed escapes, as the router does.
  }
  const matchesPath = currentPath === pathname || currentPath.startsWith(`${pathname}/`);
  if (!matchesPath) return false;

  const expectedParams = new URLSearchParams(expectedSearch);
  const actualParams = new URLSearchParams(location.search);
  // The existing reports route defaults to the team menu when no view is supplied.
  if (pathname === "/admin/reports" && !actualParams.has("view")) {
    actualParams.set("view", "team");
  }

  return [...expectedParams].every(([key, value]) => actualParams.get(key) === value);
}

export function isNavigationItemActive(
  item: NavigationItem | undefined,
  location: NavigationLocation,
): boolean {
  if (!item) return false;
  return Boolean(
    (item.href && matchesHref(item.href, location)) ||
      item.children?.some((child) => isNavigationItemActive(child, location)),
  );
}
