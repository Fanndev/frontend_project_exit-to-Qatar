# Admin visual refresh — tahap pertama

## Intent and scope
Apply the owner's desktop cream/maroon dashboard reference and restrained mobile pink/maroon surfaces to the existing admin UI. Guest routes, APIs, authentication, role guards, and business workflows are unchanged. The user approved direct implementation on 2026-10-12 instead of further approval rounds.

## Visual contract
- Off-white canvas, opaque white cards, navy text, maroon primary actions, muted pink accents and thin warm-neutral borders.
- Serif page titles; readable sans-serif UI, tabular numbers, consistent 4/8px spacing, restrained shadows and no layout-shifting hover.
- Compact navbar with one search icon, plain clickable notification bell and subtle account menu. Existing navigation remains fixed, collapsed on desktop and a drawer on mobile.
- Dashboard: contextual title/date/refresh timestamp; decorative Qatar limestone-hill hero (owner revision replaces Kaaba); three real operational metrics plus two existing financial metrics for admin only; four priority cards, five quick actions, departures, packages, activity and existing financial charts/controls retained.
- Do not invent staff-active counts, trends or unavailable charts to imitate the reference. Loading/error/empty states and staff financial exclusion remain intact.
- Jamaah list gets compact Indonesian header, grouped existing toolbar and table; form/detail spacing aligns with the admin foundation without changing actions or data.
- Login inherits the same visual language. No marketing onboarding, new routes or bottom navigation.

## Technical boundaries
Add an admin-owned stylesheet and theme class at AdminLayout and LoginPage. Reuse installed primitives and fonts. Portaled admin sidebar/dropdowns receive the admin theme explicitly; do not globally retheme guest components. No new dependencies or broad refactor. Generated hero asset is decorative and locally stored.

## Owner revision and integration limit
The owner requested monitoring of stay in Saudi, a separate visa countdown, four package categories and Staff task notifications. Confirmed: chart uses elapsed stay since departure, not remaining visa days. Include 0–20 days in addition to the reference bands so the full population has a place. The current server contract has none of these aggregates or a Staff-task resource. Render a truthful unavailable state (neutral ring, unavailable counts, category choices, task-not-connected notice), not chart proportions or task examples represented as live data. Do not call invented endpoints or calculate authoritative aggregates from paginated lists. Staff notes must not trigger price changes automatically.

Latest approved revision: remove priority cards; summary order Total Jamaah, Total Batal, Bus Aktif, Paket Aktif, Pendapatan Bulanan (admin only). The user explicitly chose a separate frontend preview seeder without database changes. Provide all dashboard sample sections on dedicated loopback ports, clearly marked DATA DEMO, read-only, with production/normal-dev activation disabled. Main application unavailable monitoring/task/cancellation states remain honest pending backend contracts. Existing quick actions and finance controls retained.

Final interaction revision: stay-chart slices and accessible legend links open the existing Jamaah route with URL filters; the demo provides complete synthetic records and pagination. Bus/package cards use compact total/departed values plus a short explanatory caption. A new quick action opens the existing team-report route, whose demo contains task creation for Admin and recipient read/complete actions for Staff. A yellow unread-task notice appears at the Staff hero's upper-right with finite3.6-second motion and reduced-motion override. Demo task mutations use only a marked local synthetic sidecar shared across preview ports; original `/api` writes remain blocked. The normal application's team view shows an unavailable state without Staff financial requests until backend task integration exists. No new production routes, APIs or permissions.

## Delivery sequence
1. Browser regression checks and guest-style baseline.
2. Scoped theme, layout/navbar/sidebar polish.
3. Dashboard composition and Jamaah list/form/detail spacing, login.
4. Browser screenshots at desktop/tablet/mobile, role/state regressions, build, focused lint and review.

## Acceptance
No viewport horizontal overflow, clipped collapse control, unreadable contrast or oversized page headings. Plain navbar controls remain operable by pointer/keyboard. Staff makes no financial-report request. Guest computed styles remain unchanged. Existing dashboard unit/browser tests pass. Report failures outside the styling scope rather than expanding into API/business changes.
