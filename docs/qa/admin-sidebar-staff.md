# Staff sidebar configuration QA

> Update 2026-10-10: kontrak role tersedia dan guard route frontend telah ditambahkan.
> Catatan pending dan direct URL di bawah merekam kondisi sebelum integrasi tersebut.
> Status terkini ada di [laporan validasi terbaru](./admin-sidebar-validation.md).

Date: 2026-10-09. Scope: frontend sidebar configuration and navigation only.

The existing shared configuration already supplies the approved Staff menu. This task
adds focused regression coverage and records the integration boundary, rather than
duplicating the sidebar or inventing backend role values.

## Approved menus

| Group | Staff destinations |
| --- | --- |
| Utama | Dashboard, Laporan Tim, Pesan dan Kesan |
| Operasional | Paket, Info Terkini, Jamaah, Bus, Jadwal Keberangkatan, Blacklist |
| Keuangan | Kwitansi, Refund |
| Sistem | Pengaturan |

Pesan dan Kesan remains a blank page for Staff, explicitly reconfirmed by the user in
this task. Kwitansi remains one direct link to `/admin/invoices`, without a submenu.
Pembayaran, Laporan Kwitansi, and Staff & Akses are not shown to Staff.

Staff Umum, Hotel, Visa, and Exit to Qatar have the same requested menu set. The frontend
currently represents them through the normalized `staff` role. It reads `is_superuser`
from JWT claims; false or missing uses the Staff configuration. Department-specific JWT
values have not been supplied by the backend, so no speculative aliases or permissions
were added. Real-account validation of the four staff categories remains pending.

## Verification

Run `npm run test:admin-navigation` and `npm run test:admin-sidebar:browser`.
Browser setup and external Playwright options are documented in
[the foundation QA report](./admin-sidebar-foundation.md).

The browser tests use isolated role fixtures and intercept API requests. They do not
change the user's session or call the real backend with invented credentials.

Checks include:

- Exact Staff groups and destination labels, including absence of privileged menus.
- All twelve Staff links navigate correctly from the mobile drawer and close it.
- The selected destination is active after the drawer is reopened.
- Lower groups remain reachable by vertical scrolling; no horizontal menu movement.
- Both roles at 1440x900, 1024x768, 768x600, 767x600, 375x667, and 667x375.
- Blacklist, Kwitansi, Refund, and Pengaturan remain reachable in desktop icon mode.
- Every visible destination has accurate active state on desktop.
- Without a login token, a direct visit to `/admin/staffs` returns to `/admin/login`.

Final result: both navigation test commands passed, including all twelve mobile Staff
destinations and the unauthenticated redirect. ESLint on the changed test scripts and
`npx tsc -b --pretty false` also passed. No production code change was necessary for the
menu set: it was already implemented in the shared foundation.

| Acceptance criterion | Status |
| --- | --- |
| Staff menu matches diagram | Passed, with the reconfirmed Pesan dan Kesan item |
| Super Admin-only menus hidden | Passed |
| Blacklist available to Staff | Passed |
| All Staff links accessible on desktop/mobile | Passed in isolated frontend QA |
| Direct unauthorized route access | Existing session guard preserved; role authorization integration pending |

Navigation QA waits for rendered controls, rather than the page's unrelated external
font loading. The Google Fonts resources were observed remaining pending during a
browser run; no production font or loading behavior was changed.

## Direct URL access: integration caveat

Menu filtering is not route authorization. `AdminLayout` currently checks login/token
expiry, not a route-to-role permission map. The Axios interceptor handles API 401 by
clearing the session and redirecting to login. API 403 is rejected to existing page/store
error handling; it does not automatically redirect to a forbidden page.

In an isolated Staff session, a direct visit to `/admin/staffs` with a simulated API 403
stayed on `/admin/staffs`, while Staff & Akses remained absent from the sidebar. This
confirms the current behavior, not that live backend permission enforcement has passed.

No auth, backend permission, API, or destination-page behavior was changed. The menu
configuration is ready, but the direct-role-access acceptance criterion cannot be
certified end-to-end until the backend role/permission contract is available. If a
frontend role guard is also desired, agree its role source and denied-route UX first;
it must not replace server-side authorization.
