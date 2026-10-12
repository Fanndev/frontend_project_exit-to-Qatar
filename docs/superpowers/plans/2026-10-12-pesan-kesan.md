# Pesan dan Kesan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Form jamaah dan kurasi testimoni dapat diperiksa end-to-end pada preview terisolasi, tanpa backend atau WhatsApp nyata.

**Architecture:** Satu feature feedback memisahkan model tampilan, transport preview, form guest, daftar admin, dan testimoni publik. Handler Node lokal memakai penyimpanan sintetis bersama serta respons publik terpisah dari daftar internal. Aplikasi utama tetap fail-closed sampai kontrak backend tersedia.

**Tech Stack:** React, TypeScript, React Router, Tailwind/token existing, Radix existing, Lucide, Node test runner dan Playwright existing. Tidak ada dependency baru.

**Spec:** `docs/superpowers/specs/2026-10-12-pesan-kesan-design.md`

## Global Constraints

- Gunakan `jamaah`, bukan varian ejaan lainnya.
- Rating integer 1–5; teks 10–2000 karakter setelah trim; persetujuan publikasi opsional dan default tidak dicentang.
- Route `/admin/feedback` existing; route guest baru `/pesan-dan-kesan`, tanpa identitas/OTP dalam URL.
- Admin boleh kurasi; Staff hanya membaca. Role payload tidak memberi permission.
- Nama publik terbatas; tidak ada invoice, telepon, paspor, KTP atau daftar internal pada response publik.
- Tidak ada mutasi real API, database, OTP/WhatsApp nyata, upload, edit komentar, delete atau auto-sentiment.
- Preview guest tidak menginjeksi sesi admin. Production/normal dev mengabaikan payload demo.
- User changes yang tidak terkait tetap dipertahankan; push/merge tidak dilakukan tanpa permintaan.

## Review Focus

1. Double-submit/retry pada pendaftaran sama: tepat satu komentar tersimpan (Task 2).
2. Consent tidak diberikan atau dicabut: tidak dapat diterbitkan dan tidak bocor ke DTO publik (Tasks 2/4).
3. Teks HTML/URL panjang: dirender sebagai teks dan tidak membuat overflow (Tasks 1/3/4).
4. Response stale setelah ganti invoice atau navigasi: tidak membuka form identitas lama atau menampilkan sukses lama (Task 3).
5. Perubahan role/guest dan manipulasi payload: handler menolak operasi internal/publikasi tidak berizin (Tasks 2/4).

## File boundaries

- `src/features/feedback/feedbackData.ts`: tipe dan validasi murni.
- `src/features/feedback/feedbackTransport.ts`: adapter demo dan gate environment; tidak menebak endpoint backend.
- `src/features/feedback/GuestFeedbackForm.tsx`: langkah identifikasi/verifikasi/masukan/sukses.
- `src/features/feedback/FeedbackInbox.tsx`: daftar, filter dan detail internal.
- `src/features/feedback/FeedbackDetail.tsx`: dialog detail serta konfirmasi kurasi.
- `src/features/feedback/PublicTestimonials.tsx`: testimoni dari DTO publik saja.
- `src/pages/guest/FeedbackPage.tsx`: shell form guest dan banner demo/unavailable.
- `scripts/feedback-demo.mjs`: handler lokal dan fixture registrasi/komentar.
- `scripts/preview-dashboard-demo.mjs`: wiring preview admin/Staff dan mode guest tanpa sesi admin; preserve task/notes handlers.
- `tests/feedback-data.test.mjs`, `tests/feedback-demo.test.mjs`, `tests/feedback-browser.mjs`: model, handler dan browser.

## Task 1: Model dan adapter preview

**Files:** Create `feedbackData.ts`, `feedbackTransport.ts`, `tests/feedback-data.test.mjs`.

**Interfaces:**
- `FeedbackInput = { rating: number; comment: string; consent: boolean }`.
- `Feedback = { id: string; jamaahId: number; jamaahName: string; publicName: string; packageName: string; serviceLabel: string; createdAt: string; rating: number; comment: string; consent: boolean; reviewed: boolean; published: boolean }`.
- `PublicTestimonial = Pick<Feedback, 'id' | 'publicName' | 'serviceLabel' | 'rating' | 'comment'>`.
- `validateFeedback(input: FeedbackInput): Record<string, string>`, `readFeedbackList(value: unknown): Feedback[]`, `readPublicTestimonials(value: unknown): PublicTestimonial[]`.
- `feedbackPreviewEnabled(): boolean`: DEV + dedicated preview flag + injected preview marker.
- `feedbackTransport`: async `list(signal?)`, `requestCode(invoice, signal?)`, `verifyCode(challengeId, code, signal?)`, `submit(sessionToken, input)`, `update(id, { reviewed?, published? })`, `publicList(signal?)`; JSON errors remain errors.

- [ ] Write tests: ratings 0/6/fraction invalid; trimmed lengths 9/10/2000/2001; consent false valid; malformed/missing data throws; public reader returns only allowed keys.
- [ ] Run `node --test tests/feedback-data.test.mjs`; confirm missing-module/assertion failure before implementation.
- [ ] Implement model and adapter; transport disabled raises unavailable without fetch; successful JSON shape validated, not assumed from HTTP 200.
- [ ] Run focused tests and TypeScript check; commit only these files with `feat(feedback): define preview model and transport`.

## Task 2: Synthetic handler and shared preview

**Files:** Create `scripts/feedback-demo.mjs`, `tests/feedback-demo.test.mjs`; modify `scripts/preview-dashboard-demo.mjs`.

**Interfaces:** `createFeedbackDemo({ role: 'admin' | 'staff' | 'guest', port: number, store }): (request, response) => Promise<void>`; reuse `demoJsonStore` with marker `synthetic-jamaah-feedback`, key `feedback`, sidecar `<seedPath>.feedback.json`.

Local paths under `/__feedback_demo/`: `request-code`, `verify-code`, `submit`, `internal`, `internal/:id`, `public`. These are demo-only, not proposed real API endpoints. Code sample `123456`, expiry 5 minutes, resend cooldown 30 seconds, max 5 attempts per challenge. Challenge/session belong to guest handler process; no invoice/identity in public response before verification. Fixture includes eligible unsubmitted, unfinished, already submitted, and mixed consent/rating comments.

- [ ] Write HTTP tests: invalid/null JSON 400; guest internal and Staff update 403; invalid rating/expiry/wrong code rejected; unverified submit rejected; forged jamaah/publication ignored; concurrent duplicate submit saves one; no-consent publication rejected; consent revocation excludes public response; public keys contain no private fields.
- [ ] Run `node --test tests/feedback-demo.test.mjs`; confirm expected failure.
- [ ] Implement bounded-body JSON handler, same-origin mutation checks, per-process challenge/session state, atomic duplicate check inside shared store update, explicit generic verification errors, and validated update. Demo role comes from runtime only.
- [ ] Add guest mode to preview runner: marker/flag enabled but no admin token injection; reject guest task/notes/internal API; preserve existing admin/Staff dashboard behavior and synthetic stores. Guest form and public testimoni use local feedback paths only.
- [ ] Run focused data/handler tests plus existing seed tests; commit with `feat(feedback): add isolated review preview handler`.

## Task 3: Mobile-first jamaah form

**Files:** Create `GuestFeedbackForm.tsx`, `src/pages/guest/FeedbackPage.tsx`, `tests/feedback-browser.mjs`; modify `src/app/pages.tsx`, `src/app/router.tsx` for lazy guest route.

**Interfaces:** `GuestFeedbackForm(): JSX.Element` consumes Task 1 adapter. Verified context `{ sessionToken, jamaahName, packageName }` remains in memory and is cleared when invoice changes/back to identification. Rating uses native radio group with star labels, not pointer-only SVGs.

- [ ] Write browser cases: invoice/code progression, wrong/expired code, unfinished/duplicate, unselected consent, invalid/comment boundaries, keyboard rating, failure preserves input, submit disabled while pending, stale response after back/change invoice ignored.
- [ ] Run browser cases against isolated fixture and confirm failure before adding route/form.
- [ ] Implement form with visible labels, inline errors linked by aria-describedby, focus on first invalid field, explicit DATA DEMO/code explanation, cancel/back and success wording that does not promise publication. Abort stale requests; independent disabled main-app unavailable state.
- [ ] Test 375/768/1440px, long-token text, reduced motion, no horizontal overflow and no real API mutations; commit with `feat(feedback): add jamaah review form preview`.

## Task 4: Internal inbox and curated public testimonials

**Files:** Create `FeedbackInbox.tsx`, `FeedbackDetail.tsx`, `PublicTestimonials.tsx`; modify `src/pages/admin/sections/feedback/page.tsx` and only existing testimonials block in `src/pages/guest/Home.tsx`; extend browser tests.

**Interfaces:** `FeedbackInbox(): JSX.Element`; `FeedbackDetail({ feedback, canCurate, onClose, onUpdated })`; `PublicTestimonials(): JSX.Element`. AdminLayout/AuthStore existing identity selects UI; handler enforces demo authority. Detail loads selected record by ID and resets pending state when selection changes.

- [ ] Write browser cases: Admin/Staff search/package/rating/status filters; negative comments retained; detail full text; Staff controls absent; consent false blocks publication; confirmation cancel unchanged; failed mutation stays open with old state; publish/remove updates guest public list; no private DTO fields or HTML execution.
- [ ] Run cases and confirm absent-inbox/assertion failure.
- [ ] Implement compact theme-consistent list/cards and responsive detail using existing Radix primitives. Add reviewed action and consent-aware publish/remove confirmation with limited public-name preview and privacy warning. Success follows validated response only; loading totals use unknown rather than false zero.
- [ ] In dedicated guest preview, replace only static testimonials block with `PublicTestimonials`; normal app retains existing static block until backend contract arrives. No internal-list request on guest page; empty/error/retry are explicit.
- [ ] Run browser plus model/handler tests; commit with `feat(feedback): add review inbox and curated testimonial preview`.

## Task 5: Verification and owner handoff

**Files:** Create `docs/qa/feedback/HANDOVER.md`; store browser results and screenshots under `docs/qa/feedback/` (no runtime sessions/OTP/tokens committed). Update spec status to reflect implementation only after verification.

- [ ] Run `node --test tests/*.test.mjs`, `npm run build`, focused ESLint feedback/page files, `node tests/feedback-browser.mjs`, existing `tests/team-notes-browser.mjs`, `tests/dashboard-demo-flows.mjs`, and `tests/admin-visual-browser.mjs` with Edge path environment configuration.
- [ ] Inspect desktop/mobile screenshots after loaded state, plus public form/detail/confirmation. Record all pass/fail, console errors, and out-of-scope findings; do not hide unverified backend behavior.
- [ ] Review whole diff against spec and obtain one independent implementation review using the selected execution workflow. Repair in-scope blocking findings and rerun affected tests before completion claims.
- [ ] Document demo URLs/code/fixtures, backend contract checklist, unavailable states and limitations. Commit only owned code/tests/docs with `docs(feedback): record preview QA and backend handover`; keep unrelated dirty work untouched.
- [ ] Show owner running admin/Staff/guest previews. No push/merge unless requested; never stop an unknown process to free a port.

## Plan self-review and execution gate

Five tasks cover model/transport, isolated persistence and permissions, guest flow, internal/public surfaces, and QA/handover. Review Focus cases are assigned to concrete handler/browser tests. Existing sidebar, team notes and guest sections outside testimonials stay unchanged. Real backend contracts are explicitly deferred rather than guessed.

Recommended execution: native (main agent implements in this chat), because the five tasks share the model/transport and preview runner. The written plan requires owner review and execution-method choice before product code is written. Workspace preference also needs confirmation before creating any worktree; no worktree is created as part of this plan-writing stage.
