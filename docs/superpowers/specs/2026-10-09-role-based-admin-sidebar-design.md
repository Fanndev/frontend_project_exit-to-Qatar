# Role-Based Admin Sidebar Design

## Goal

Replace the hard-coded admin sidebar with a role-filtered, responsive navigation foundation that is shared by Super Admin and Staff.

## Scope

- Desktop expanded and icon-collapsed sidebar, plus the existing mobile Sheet drawer.
- Four groups: Utama, Operasional, Keuangan, and Sistem.
- Clear active state for list, form, and detail routes.
- Role filtering in the frontend: login response `role=admin` selects Super Admin;
  `role=staff` selects Staff. The role is persisted bound to its access token, not inferred
  from Django JWT flags. A route guard reuses menu visibility before mounting destinations.
- A blank `/admin/feedback` placeholder for Pesan dan Kesan.

## Navigation matrix

| Group | Super Admin | Staff | Existing destination |
| --- | --- | --- | --- |
| Utama | Dashboard, Laporan Tim, Pesan dan Kesan | Dashboard, Laporan Tim, Pesan dan Kesan | `/admin/dashboard`, `/admin/reports?view=team`, `/admin/feedback` |
| Operasional | Paket, Info Terkini, Jamaah, Bus, Jadwal Keberangkatan, Blacklist | Same | Existing matching `/admin/*` routes |
| Keuangan | Pembayaran, Kwitansi, Refund, Laporan Kwitansi | Kwitansi, Refund | Kwitansi: `/admin/invoices`; Pembayaran: `/admin/payments`; Laporan Kwitansi: `/admin/reports?view=receipts` |
| Sistem | Staff & Akses, Pengaturan | Pengaturan | `/admin/staffs`, `/admin/settings` |

`Pembayaran` and `Kwitansi` remain separate direct links. Only the Super Admin Keuangan
group is collapsible; Kwitansi has no submenu. `Laporan Tim` and `Laporan Kwitansi` use
distinct query states on the existing reports screen; report business content is unchanged.

## Architecture

Create a focused `src/features/admin-navigation/` feature:

- `navigation.ts`: role, icon-key, group/item types; immutable menu configuration; filtering and route matching helpers. This file has no React or icon imports and is covered by a Node assertion test.
- `navigation-icons.tsx`: the one Lucide icon map, isolated from the menu data.
- `AdminSidebar.tsx`: rendering, group expansion, active links, desktop tooltips, mobile closing behaviour, and logout action.

`AdminLayout` imports this feature. The legacy `src/layouts/AdminSidebar.tsx` is removed. Existing sidebar primitives remain the responsive foundation: `collapsible="icon"` on desktop and the existing `Sheet` drawer below 768px.

## Interaction and accessibility

- Use `Link`, explicit `aria-current`, and `useLocation` so query-based reports never
  produce duplicate active links; nested form/detail routes activate their owning menu.
- Navigation items retain text labels, vector Lucide icons, keyboard focus rings, and an accessible label on icon-only collapsed controls.
- Mobile navigation closes its drawer after selecting a route.
- Group expansion follows the current route and is independently toggleable on desktop/mobile.
- No new dependencies, APIs, or backend permissions are introduced.

## Out of scope

- Backend role/permission changes.
- New backend/API calls.
- Contents for Pesan dan Kesan or any target page.
