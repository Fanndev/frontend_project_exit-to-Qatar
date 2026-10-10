# Role-Based Admin Sidebar Implementation Plan

> Historical implementation plan. The user's later corrections supersede the original
> payment-parent steps below: Kwitansi is a direct link, the Keuangan group is collapsible,
> and role comes from the backend login response rather than JWT flags. The 2026-10-10
> integration and final verification are recorded in
> [the QA report](../../qa/admin-sidebar-validation.md).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Super Admin and Staff a maintainable, role-filtered responsive admin sidebar without backend changes.

**Architecture:** A pure navigation configuration feature owns roles, groups, filtering, and route-state helpers. A separate React renderer turns the filtered configuration into the existing shadcn sidebar and mobile drawer. Routes and page content remain unchanged except for a blank feedback placeholder.

**Tech Stack:** React 19, React Router 7, TypeScript, Tailwind CSS, Lucide React, existing shadcn sidebar primitives, Node built-in assertions.

**Spec:** `docs/superpowers/specs/2026-10-09-role-based-admin-sidebar-design.md`

## Global Constraints

- Preserve all unrelated working-tree changes.
- Use `jamaah` spelling when it appears in identifiers or copy.
- Add no dependencies, APIs, or backend permission changes.
- Use only existing routes, apart from `/admin/feedback` as the agreed blank placeholder.
- Preserve keyboard access, visible focus states, and the existing 768px mobile drawer breakpoint.

## Review Focus

- A missing or incomplete JWT role claim must fall back to Staff navigation, never Super Admin.
- A detail or form URL must activate its owning list menu item.
- The Super Admin payment parent must expose its Kwitansi child without becoming a dead navigation link.
- The mobile drawer must close after a menu route is selected.
- A collapsed desktop sidebar must retain accessible names through tooltips and button labels.

### Task 1: Navigation configuration and test

**Files:**
- Create: `scripts/test-admin-navigation.mjs`
- Create: `src/features/admin-navigation/navigation.ts`
- Modify: `package.json`

**Interfaces:**
- Produces: `AdminRole`, `getNavigationGroups(role)`, and `isNavigationItemActive(item, pathname)`.
- Consumes: no application state or React imports.

- [ ] **Step 1: Write the failing test**

Assert Super Admin includes Blacklist and Staff & Akses; Staff excludes Staff & Akses and payment parent; both include Pesan dan Kesan; and nested `/admin/customers/:id` activates Jamaah.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:admin-navigation`
Expected: FAIL because `src/features/admin-navigation/navigation.ts` does not exist.

- [ ] **Step 3: Implement pure navigation configuration**

Create the role-aware menu configuration and helpers in `navigation.ts`; register the Node assertion test command in `package.json`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:admin-navigation`
Expected: PASS with all role and nested-route assertions.

### Task 2: Sidebar feature renderer

**Files:**
- Create: `src/features/admin-navigation/navigation-icons.tsx`
- Create: `src/features/admin-navigation/AdminSidebar.tsx`
- Modify: `src/layouts/AdminLayout.tsx`
- Delete: `src/layouts/AdminSidebar.tsx`

**Interfaces:**
- Consumes: Task 1 configuration helpers and `useAuthStore` access token.
- Produces: `AdminSidebar` rendered inside `SidebarProvider`.

- [ ] **Step 1: Extend the failing configuration test**

Assert parent route state is true when `/admin/invoices` activates the payment group and that Staff has direct Kwitansi access.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:admin-navigation`
Expected: FAIL for missing child-aware active state.

- [ ] **Step 3: Implement feature renderer**

Use existing sidebar menu primitives, `NavLink`, JWT claims, collapsible desktop icon mode, mobile close-on-navigation, and route-aware expanded groups. Keep icons in the dedicated Lucide map.

- [ ] **Step 4: Run targeted verification**

Run: `npm run test:admin-navigation && npm run build`
Expected: PASS and a successful TypeScript/Vite build.

### Task 3: Feedback placeholder and route

**Files:**
- Create: `src/pages/admin/sections/feedback/page.tsx`
- Modify: `src/app/pages.tsx`
- Modify: `src/app/router.tsx`

**Interfaces:**
- Produces: lazy `AdminFeedback` page at `/admin/feedback`.

- [ ] **Step 1: Write the failing route assertion**

Extend the Node test to require Pesan dan Kesan’s path to be `/admin/feedback`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:admin-navigation`
Expected: FAIL before the configuration route is added.

- [ ] **Step 3: Add the blank feedback placeholder and lazy route**

Create a deliberately minimal blank placeholder with an accessible page heading; add its lazy export and route only.

- [ ] **Step 4: Run complete verification**

Run: `npm run test:admin-navigation && npm run lint && npm run build`
Expected: all commands exit 0.
