# Sidebar foundation QA

> Update 2026-10-10: role login dan guard frontend sudah terintegrasi dengan backend `dev`.
> Bagian integration pending di bawah adalah riwayat validasi 2026-10-09, bukan status terkini.
> Lihat [laporan validasi terbaru](./admin-sidebar-validation.md).

Scope: frontend navigation only. Backend roles and API permissions are not changed.

## Accepted menu decisions

- Blacklist is visible to both Super Admin and Staff.
- Pesan dan Kesan remains a blank destination for both roles.
- Kwitansi is one direct menu item pointing to `/admin/invoices`, with no submenu.
- Pembayaran remains a separate Super Admin menu item.
- The existing reports route defaults to Laporan Tim when `view` is omitted.
- Query parameters such as pagination must not remove the active menu state.

## Automated checks

Run `npm run test:admin-navigation` for role filtering and route matching.

Run `npm run test:admin-sidebar:browser` against the running Vite server for browser QA.
The browser script requires Playwright and defaults to a headless Microsoft Edge browser.
An external Playwright installation can be supplied using `PLAYWRIGHT_MODULE_PATH`.
The optional `SIDEBAR_QA_BROWSER_PATH` specifies the browser executable;
`SIDEBAR_QA_BASE_URL` overrides `http://127.0.0.1:5173`.

Browser QA creates isolated contexts with Super Admin/Staff fixtures and intercepts API calls.
It does not change the user's session, create accounts, or bypass production permissions.

Checked for both roles at 1440x900, 1024x768, 768x600, 767x600, 375x667, and 667x375:

- Menu visibility follows the selected role.
- Sidebar content has no horizontal overflow and cannot scroll sideways.
- Desktop sidebar stays fixed while the page scrolls.
- Collapsed sidebar keeps Kwitansi and lower menu items reachable via vertical scrolling.
- Collapse control remains inside the sidebar bounds.
- Mobile drawer opens, closes via its control and Escape, and closes when a menu is chosen.
- Exactly one menu is active, including reports URLs with extra query parameters.

## Integration pending

The current frontend resolver reads `is_superuser` from JWT claims and defaults to Staff
when it is absent. The current backend login does not include that claim. End-to-end
validation with real accounts remains pending the agreed backend role contract.

Frontend completion and backend integration should be tracked separately.

## Task 2: Super Admin configuration (2026-10-09)

Frontend configuration is complete against the supplied task and the previously accepted
menu decisions. No backend, API, route, or destination-page changes were made for this task.

- Utama: Dashboard, Laporan Tim, Pesan dan Kesan.
- Operasional: Paket, Info Terkini, Jamaah, Bus, Jadwal Keberangkatan, Blacklist.
  Blacklist stays visible by the user's earlier correction; this does not implement its module.
- Keuangan: Pembayaran, Kwitansi, Refund, Laporan Kwitansi.
- Sistem: Staff & Akses, Pengaturan.

Keuangan is a collapsible group for Super Admin only. Its four destinations remain direct
links; Kwitansi has no nested submenu. The disclosure uses a native button, `aria-expanded`,
`aria-controls`, a visible focus indicator, and a reduced-motion-aware chevron. It supports
click, Enter, and Space. The group heading indicates when it contains the active route.

In the collapsed icon rail, all financial links remain available even if the group was closed.
Expanding the sidebar restores that group preference. Staff keeps its existing direct menu;
Super Admin-specific links are not leaked to Staff.

Verification passed:

- Browser QA for both roles at the six viewports above, including financial disclosure,
  keyboard interaction, collapse/expand preference, mobile drawer, and no horizontal overflow.
- Exact menu label/href assertions and active-route checks for every visible menu on both roles.
- Active Kwitansi and Laporan Kwitansi states survive closing and reopening Keuangan.
- `npm run test:admin-navigation`, `npm run build`, and ESLint on the changed files.

Build succeeded with non-blocking Vite warnings for the mixed static/dynamic import of
the existing 404 page and chunks larger than 500 kB. These are outside the sidebar change.
The required AST-only Graphify update completed. Its parser reported partial extraction of
legacy `create_dialog.tsx`, `detail_backup.tsx`, and `test_api.ts`; this is a graph extraction
warning, not a TypeScript build failure. Community labels also need a separate future refresh.

Laporan Tim and Laporan Kwitansi reuse `/admin/reports` with `view=team` and `view=receipts`.
These parameters distinguish navigation state, not separate report content; business-page
implementation is outside this sidebar task. Real-account role integration remains pending
the backend contract described above. Test fixtures do not grant production permissions.
