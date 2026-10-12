# Admin Visual Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan inline. Steps use checkbox syntax for tracking.

**Goal:** Apply the approved cream/maroon admin reference to the running frontend.
**Architecture:** Admin-scoped CSS restores predictable primitives without affecting guest. Existing dashboard data/role logic is retained; presentation and grouping change only.
**Tech Stack:** React, TypeScript, Tailwind, installed Radix/Lucide/Recharts; no new dependencies.
**Spec:** `docs/superpowers/specs/2026-10-12-admin-visual-refresh-design.md`

## Global Constraints
- Guest routes, APIs, authentication, role guards, and business workflows are unchanged.
- No new dependencies or broad refactor.
- Do not invent staff-active counts, trends or unavailable charts.
- Use `jamaah` consistently.

## Review Focus
- Portaled mobile drawer and dropdowns must retain admin colors.
- Long metric values and labels must wrap without page overflow.
- Collapsed arrow stays wholly inside the rail after scrolling.
- Guest styles must not inherit the admin reset.
- Existing financial loading, retry and role boundaries survive the new layout.

### Task 1: Admin foundation and presentation
**Files:** Create `src/features/admin-ui/admin-theme.css`, `src/features/admin-dashboard/DashboardSummary.tsx`, `tests/admin-visual-browser.mjs`. Modify AdminLayout, AdminTopbar, AdminSidebar, Dashboard, OperationalDashboard, FinancialDashboard, LoginPage and Jamaah page/form/detail presentation.
**Interfaces:** Existing `OperationalDashboard` and `FinancialDashboard` data contracts unchanged. `DashboardSummary({ operational, financial }): JSX.Element` presents three operational values and optional existing admin financial values. `.admin-theme` owns semantic tokens and base resets.
- [x] Add browser tests for restrained navbar, compact headers, three/five summary cards, hero, collapsed/drawer containment, mobile overflow and guest baseline.
- [x] Run `node tests/admin-visual-browser.mjs` before product changes; FAIL for missing summary/theme and Jamaah heading, as expected.
- [x] Implement scoped theme and presentation only. Copy/optimize generated Qatar hills background into `public/images/admin/qatar-hills-hero.jpg`. Monitoring and Staff-task shells explicitly remain unconnected pending a backend contract.
- [x] Run visual browser tests and existing dashboard browser/unit regressions; 13/14/51 PASS. Inspect screenshots, not just test output.
- [x] Run `npm run build`, focused ESLint and review the diff. Record evidence and limitations in `docs/qa/admin-visual-refresh/VERIFICATION.md`.

Direct-execution ruling: the user explicitly requested updating the current web immediately. Work in the running feature checkout, preserving all unrelated dirty files. Do not switch the dev server to a new checkout or push/merge as part of this styling request.
