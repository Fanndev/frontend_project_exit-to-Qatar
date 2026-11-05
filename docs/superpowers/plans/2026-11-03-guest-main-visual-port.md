# Guest Main Visual Port Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Match guest presentation to origin/dev while retaining main backend compatibility and current admin.
**Architecture:** A scoped guest theme and common visual shell enclose existing main data/actions. Marketing/information markup is selectively ported; transactional pages keep main handlers and fields with dev-derived presentation. GuestLayout remains the single footer owner.
**Tech Stack:** React 19, TypeScript, Vite, Tailwind, existing React Router and Zustand.
**Spec:** docs/superpowers/specs/2026-11-03-guest-main-visual-port.md

## Global Constraints
- Admin files, shared services/stores/types/hooks and BE stay unchanged.
- Preserve PT NURIS/company policies, removed chatbot/contact duplicate, Segera hadir labels.
- No unsupported dev APIs, no duplicate footer, no commit/push/deploy.

## Review Focus
- Legacy package responses must still select the correct registration page.
- Empty/error API data must remain readable and retryable.
- Invoice/registration pages must keep main request fields and payment rules.
- Global style changes must not affect admin; guest dialogs/menus must inherit the guest theme.
- Narrow screens and long company/contact text must not overflow or hide controls.

### Task 1: Scoped theme and shell
**Files:** src/layouts/GuestLayout.tsx; src/styles/guest.css; src/components/guest/GuestPageHero.tsx; src/components/guest/Navbar.tsx; src/components/guest/Footer.tsx.
**Interfaces:** existing GuestLayout Outlet, Navbar activeKey, Footer mobileNavigation remain usable. New GuestPageHero consumes title/description/eyebrow/activeKey.
- [x] Port brand typography/base rules under .guest-site; preserve admin/global CSS.
- [x] Adapt navigation/footer presentation with main company values and policy links.
- [x] Verify protected files against baseline and build.

### Task 2: Marketing and information pages
**Files:** src/pages/guest/Home.tsx, TentangKami.tsx, Kontak.tsx, InfoTerkini.tsx, InfoTerkiniDetail.tsx; src/components/guest/FloatingTrust.tsx; src/utils/information.ts; required public assets.
**Interfaces:** existing destinationStore and staffContactStore; Destination fields unchanged.
- [x] Port compatible dev markup/assets and information display adapter.
- [x] Restore approved company/service text and removed elements.
- [x] Check information lists/detail, search/filter, contacts and single footer on main-shaped fixtures.

### Task 3: Catalog, tracking and transactional presentation
**Files:** src/pages/guest/JadwalBus.tsx, CalculatorPage.tsx, RegisterPage.tsx, VisaRegistrationPage.tsx, PackagePaymentPage.tsx, InvoiceDetailPage.tsx, VisaPaymentPage.tsx, PaymentStatusPage.tsx, CheckInPage.tsx, RefundPage.tsx, PolicyPage.tsx; optional guest-only visual components.
**Interfaces:** retain all main data fetching, handlers, validation and request payloads. Use shared hero and scoped visual classes; copy only compatible dev UI sections.
- [x] Port hero/layout/cards without changing business code or adding endpoints.
- [x] Preserve unsupported/empty session behavior and existing guest actions.
- [x] Check legacy catalog, registration, payment and tracker fixtures and error states.

### Task 4: Verification and review
**Files:** tests/guest-main-visual.test.mjs; docs/qa/guest-main-visual-port.md.
**Interfaces:** regression checks consume main sources/fixtures; protected-source manifest stored outside repo.
- [x] Add behavior checks for any new adapter, run failing then passing checks.
- [x] Run build and browser checks at 390 and 1440 widths; inspect screenshots.
- [x] Audit changed paths and protected hashes; obtain fresh review and fix material issues.
- [x] Record verification/limitations and deliver local result.
