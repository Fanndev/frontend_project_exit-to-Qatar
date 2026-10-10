import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/admin-navigation/navigation.ts", import.meta.url),
  "utf8",
);
const feedbackPage = await readFile(
  new URL("../src/pages/admin/sections/feedback/page.tsx", import.meta.url),
  "utf8",
);
const adminPages = await readFile(new URL("../src/app/pages.tsx", import.meta.url), "utf8");
const router = await readFile(new URL("../src/app/router.tsx", import.meta.url), "utf8");
const sidebar = await readFile(
  new URL("../src/features/admin-navigation/AdminSidebar.tsx", import.meta.url),
  "utf8",
);
const topbar = await readFile(
  new URL("../src/features/admin-navigation/AdminTopbar.tsx", import.meta.url),
  "utf8",
);
const dashboard = await readFile(
  new URL("../src/pages/admin/sections/Dashboard.tsx", import.meta.url),
  "utf8",
);
const sidebarPrimitives = await readFile(
  new URL("../src/components/ui/sidebar.tsx", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const navigation = await import(
  `data:text/javascript;base64,${Buffer.from(compiled.outputText).toString("base64")}`,
);

const flatten = (groups) => groups.flatMap((group) => group.items.flatMap((item) => [item, ...(item.children ?? [])]));
const superAdminItems = flatten(navigation.getNavigationGroups("super_admin"));
const staffItems = flatten(navigation.getNavigationGroups("staff"));
const find = (items, label) => items.find((item) => item.label === label);

assert.ok(find(superAdminItems, "Blacklist"), "Super Admin must see Blacklist");
assert.ok(find(superAdminItems, "Staff & Akses"), "Super Admin must see staff access");
assert.equal(find(staffItems, "Staff & Akses"), undefined, "Only Super Admin may see account management");
assert.equal(find(staffItems, "Pembayaran"), undefined, "Staff must not see the payment parent");
assert.equal(find(staffItems, "Laporan Kwitansi"), undefined, "Staff must not see the Super Admin receipt report");
assert.deepEqual(
  navigation.getNavigationGroups("staff").map(group => [group.label, group.items.map(item => item.label)]),
  [
    ["Utama", ["Dashboard", "Laporan Tim", "Pesan dan Kesan"]],
    ["Operasional", ["Paket", "Info Terkini", "Jamaah", "Bus", "Jadwal Keberangkatan", "Blacklist"]],
    ["Keuangan", ["Kwitansi", "Refund"]],
    ["Sistem", ["Pengaturan"]],
  ],
  "Staff destinations remain in the approved groups without privileged menu entries",
);
assert.equal(navigation.resolveAdminRole("admin"), "super_admin");
assert.equal(navigation.resolveAdminRole("staff"), "staff");
for (const role of [null, undefined, "super_admin", { is_superuser: true }]) {
  assert.equal(navigation.resolveAdminRole(role), "staff", "Only the documented login role may grant Super Admin navigation");
}
for (const [pathname, search] of [
  ["/admin/payments", ""],
  ["/admin/staffs", ""], ["/admin/staffs/form", "?id=42"], ["/admin/staffs/42", ""], ["/admin/STAFFS", ""], ["/admin/%73taffs", ""],
  ["/admin/reports", "?page=2&view=receipts"],
]) {
  assert.equal(navigation.isAdminRouteAllowed("staff", { pathname, search }), false, `Staff must not open ${pathname}${search}`);
  assert.equal(navigation.isAdminRouteAllowed("super_admin", { pathname, search }), true);
}
for (const [pathname, search] of [["/admin/reports", ""], ["/admin/reports", "?view=team"], ["/admin/invoices/42", ""], ["/admin/blacklist", ""]]) {
  assert.equal(navigation.isAdminRouteAllowed("staff", { pathname, search }), true, "Shared destinations remain available to Staff");
}
assert.equal(find(superAdminItems, "Pesan dan Kesan")?.href, "/admin/feedback");
assert.equal(find(staffItems, "Pesan dan Kesan")?.href, "/admin/feedback");
assert.ok(
  navigation.isNavigationItemActive(find(superAdminItems, "Jamaah"), {
    pathname: "/admin/customers/42",
    search: "",
  }),
  "Customer detail must activate Jamaah",
);
assert.equal(
  navigation.isNavigationItemActive(find(superAdminItems, "Pembayaran"), {
    pathname: "/admin/invoices",
    search: "",
  }),
  false,
  "Invoice route must not activate the separate payment menu",
);
assert.equal(find(superAdminItems, "Kwitansi")?.href, "/admin/invoices");
assert.equal(find(superAdminItems, "Kwitansi")?.children, undefined);
assert.ok(navigation.getNavigationGroups("super_admin").flatMap(g => g.items).some(i => i.label === "Kwitansi"), "Kwitansi must remain directly accessible when collapsed");
for (const search of ["", "?view=team", "?page=2&view=team", "?view=team&page=2"]) {
  assert.equal(navigation.isNavigationItemActive(find(superAdminItems, "Laporan Tim"), {pathname: "/admin/reports", search}), true);
  assert.equal(navigation.isNavigationItemActive(find(superAdminItems, "Laporan Kwitansi"), {pathname: "/admin/reports", search}), false);
}
assert.equal(navigation.isNavigationItemActive(find(superAdminItems, "Laporan Kwitansi"), {pathname: "/admin/reports", search: "?page=2&view=receipts"}), true);
assert.equal(navigation.isNavigationItemActive(find(superAdminItems, "Jamaah"), {pathname: "/admin/customers-unknown", search: ""}), false);
assert.equal(find(staffItems, "Kwitansi")?.href, "/admin/invoices");
assert.match(feedbackPage, /Pesan dan Kesan/);
assert.match(feedbackPage, /AdminLayout/);
assert.match(adminPages, /AdminFeedback/);
assert.match(router, /path="feedback" element={<AdminFeedback\s*\/>}/);
assert.match(sidebar, /logo_exit_by_misykat\.png/, "Sidebar must use the official brand mark");
assert.match(sidebar, /Admin Workspace/, "Sidebar must identify the admin workspace");
assert.match(sidebar, /SidebarSeparator/, "Sidebar groups must be visibly separated");
assert.match(sidebar, /!text-sidebar-foreground/, "Sidebar links must override global link colours");
assert.match(sidebar, /Tutup sidebar/, "Desktop collapse control needs an accessible label");
assert.match(sidebar, /flex items-center justify-between gap-2/, "Footer profile and logout must share a compact row");
assert.match(sidebar, /!mb-0[^>]*>Exit By Misykat/, "Brand title must not inherit the global paragraph margin");
assert.match(sidebar, /mt-0\.5[^>]*>Admin Workspace/, "Brand subtitle needs the compact reference spacing");
assert.match(sidebar, /!min-h-9/, "Desktop menu items must use the compact height");
assert.match(sidebar, /m-0 !p-0 gap-0\.5/, "Sidebar menu lists must reset global list spacing");
const brandMarkStart = sidebar.indexOf('alt="Exit By Misykat"');
assert.notEqual(brandMarkStart, -1, "Sidebar must render the official brand mark");
assert.match(
  sidebar.slice(Math.max(0, brandMarkStart - 180), brandMarkStart),
  /group-data-\[collapsible=icon\]:hidden/,
  "Brand mark must hide when collapsed so the toggle stays visible",
);
assert.match(dashboard, /max-w-5xl mr-auto/, "Dashboard must align to the left when the sidebar collapses");
assert.match(sidebarPrimitives, /SIDEBAR_WIDTH_ICON = "3\.5rem"/, "Collapsed sidebar must reserve room for its toggle");
assert.match(topbar, /Cari jamaah, paket, atau nomor transaksi/, "Topbar must provide the requested search affordance");
assert.match(topbar, /aria-label="Notifikasi"/, "Topbar must expose a notification indicator");
assert.match(topbar, /handleSearchSubmit/, "Topbar search must submit a real navigation action");
assert.match(topbar, /\/admin\/customers\?search=/, "Topbar search must route to the existing jamaah filter");
assert.match(topbar, /DropdownMenuTrigger asChild/, "Notification trigger must be a keyboard-operable menu control");
assert.match(topbar, /Belum ada notifikasi baru/, "Notification menu needs an explicit empty state");
assert.match(topbar, /bg-\[#fffdf9\]/, "Topbar needs a distinct high-contrast surface");
assert.match(topbar, /Pengaturan akun/, "Topbar profile menu must link to account settings");

console.log("Admin navigation assertions passed.");
