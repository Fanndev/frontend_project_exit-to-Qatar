# Live Team Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Track steps below.

**Goal:** Connect existing team page and global header to authenticated reports/private notes.
**Architecture:** Typed contract adapter, session-bound shared notes provider, existing layout and forms. Demo mode remains isolated.
**Tech Stack:** React, TypeScript, Axios, existing Radix dialogs, Node tests, Playwright.
**Spec:** docs/superpowers/specs/2026-10-12-team-backend-integration-design.md

## Global Constraints

- Keep existing route/query aliases, role guards, finance boundaries, and preview fixtures.
- No backend implementation or dependency additions. Follow server pagination and authorization.
- Poll every 45 seconds while visible; abort requests and clear state on session changes.
- Report limits 120/8000/120, note limits 120/1000; trim first. Count failure is unknown.
- User explicitly requested implementation after design review; execute inline in existing feature workspace.

## Review Focus

- Slow responses crossing logout or account switch must never expose old content.
- A stale GET must not overwrite confirmed read_at; repeated reads cannot decrement twice.
- Invalid calendar dates, blank trimmed fields and malformed envelopes must fail visibly.
- Recipients beyond page one must remain selectable and selected recipient must survive failure.
- Count errors, failed PATCH and failed create must preserve truthful state and form input.

### Task 1: Contract and session-safe client

**Files:** src/features/team-notes/teamApi.ts, teamData.ts; tests/team-live.test.mjs.
**Interfaces:** TeamReport, StaffNote, Page<T>; reportInput, noteInput, reportQuery; authenticated createTeamApi(token, signal) with list/detail/create/read/count/accounts methods.
- [x] Write/run failing tests for trim/boundaries/date/pagination/unknown count/read merge.
- [x] Implement wire types, validation/parsing and authenticated adapter with captured session token.
- [x] Run node --test tests/team-live.test.mjs; expect all pass. Commit scoped files.

### Task 2: Shared notes and existing UI integration

**Files:** StaffNotesProvider.tsx, staffNotesContext.ts, StaffNotesPanel.tsx, TeamReportsPanel.tsx, AccountPicker.tsx, teamUi.tsx; modify NoteComposer.tsx, DemoTeamTaskPage.tsx, AdminTopbar.tsx, AdminLayout.tsx.
**Interfaces:** useStaffNotes exposes one entity store, header page, history page, selected detail, server count, refresh/open/read/create. Task 1 supplies API contract.
- [x] Write/run browser regression covering normal route, no demo requests, forms, recipients, filters, failed read/count, direct header detail and session reset.
- [x] Implement provider session key, abort/cleanup, 45s polling; preserve read timestamp across stale list merges.
- [x] Integrate reports/notes into existing workspace; reuse NoteComposer with explicit report mode and no transactions. Existing header renders live notes dropdown and shared dialog.
- [x] Verify focused lint/build/browser tests; expect pass. Commit scoped files.

### Task 3: Real API/PostgreSQL verification and handoff

**Files:** tests/team-live-browser.mjs, scripts/qa_team/*, docs/qa/team-live/HANDOVER.md.
**Interfaces:** Existing local Django/PostgreSQL, real login endpoints; isolated QA accounts only.
- [x] Inspect runtime and migrations, create isolated QA fixtures with notifications disabled, migrate new table-only migrations if needed.
- [x] Verify Admin/two Staff report isolation, recipient restrictions, header at team/dashboard/jamaah, pagination, read persistence, focus refresh, responsive keyboard flows with real API. Record evidence.
- [x] Run full Node unit suite, build, focused lint and existing demo browser regressions. Record unrelated failures.
- [x] One final independent review; fix important findings with regression tests. Commit and document remaining limits; no push requested.
