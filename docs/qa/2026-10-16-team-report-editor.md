# z8qu5d453n — Editor laporan per format

Date: 2026-10-16. Branch: `feat/z8qu5d453n-editor-laporan-per-format`.
Base FE: `origin/dev` at `5619b22`. Backend contract inspected from
`project-exit-to-Qatar` `origin/dev` at `8e6a446`, including
`docs/team-reports-api.md`, structured schemas/calculations/service, context and assignment APIs.

## Delivered boundaries

The live **Buat Laporan** flow uses a full-page editor, not the legacy free-text modal.
The shared page handles context, errors, source review, and save; Visa, Full Paket,
Hotel, Lapangan 1 and Lapangan 2 have separate form components. API access and
payload/parsing/decimal logic are separate modules. Existing auth/request guards,
buttons/dialogs, maroon/off-white tokens and destination detail/list are reused.
No dependencies, backend changes, business-rule changes, WA formatter, saved-report
editing, global navigation redesign or server draft/autosave were added.

- Package/format availability uses official variants plus active Staff assignments.
  Staff loads every assignment page and only the corresponding package IDs.
  Admin loads the complete package catalog, excluding archived packages.
- `report-context` supplies complete Visa/field sources and counts. Bus selectors
  use actual non-cancelled buses, never quota-derived capacity. Full Paket uses its
  distinct manual fields and bus lookup; Hotel does not request unsupported context.
- POST sends package, format, report date, whitelisted manual data and the required
  context token only. Title, author, totals and final snapshots remain server-owned.
- Money previews use integer minor units (BigInt), not float sums; SAR and IDR never
  combine. Quantities/rates are explicit, not assumed from jamaah/leader/eSIM totals.
- Source conflict/expiry retains inputs; reload and explicit acceptance precede a
  manual resubmit. No automatic POST retry. Malformed/mismatched sources are errors.
- Destructive package/format, room/name and row changes require confirmation.
  Browser Back/sidebar navigation retains manual input **in memory only**; explicit
  discard/save and account changes clear it. Refresh/browser closure loses this
  temporary memory (beforeunload warns). Source tokens/snapshots are never retained.
- A single identity-owned save operation survives editor navigation. Reopening
  cannot issue a second POST; only a mounted editor consumes the final result.
  This is not backend idempotency for ambiguous transport failures.

## Acceptance evidence

| Criterion | Result / evidence |
| --- | --- |
| Only chosen format fields; automatic/manual distinguished | PASS: browser covers all five formats and distinct labels/readonly source panel. |
| Context/people changes preserve meaningful input on cancel | PASS: Hotel names/rooms, format switch, own Back dialog, browser Back/sidebar restoration; failed save retains names. |
| Hotel multi-room; names follow people, not beds | PASS: three people/two beds yields three names; second room supported; duplicate room and mismatched name count rejected. |
| Quantity basis explicit; separate currencies; server final | PASS: no default rate/quantity; exact SAR 0.10 × 3 = 0.30 beside IDR 500000; cash blank remains null; backend title/result used after save. |
| Complete backend Visa/variants | PASS: 125-row Visa source and refreshed 126-row source; unknown variant names retained; parser unit includes non-empty unknown group and zero real buses. No list-page counting. |
| Linked errors, focused summary, retained input | PASS: nested room errors and backend dotted calculation errors map to actual IDs/aria-invalid; summary links focus target. |
| Responsive/keyboard/footer | PASS: workspace controls bounded at 375/768/1024/1440; native selectors, keyboard dialogs/error links, normal-flow footer. Hotel desktop/mobile screenshots inspected. |
| Responsibility separation | PASS: five form files, editor framework, editor API, parser/validation/decimal module; shared app role/sidebar untouched. |
| Assignment/session and source failures | PASS: unavailable/empty assignments do not unlock formats; retry works; account switch clears input; stale API calls blocked; 409/expiry never silently save. |
| Submit double-click / pending navigation | PASS: one POST for a double-click; delayed POST → Back → reopen locks fields/save and consumes only one server response. |
| Return list filter context | PASS: search/page remain after cancel, failure, successful detail and return; no duplicate list rows. |

## Commands and results

Run from the FE worktree. Browser tests require externally installed Playwright and
an installed browser; they add no application dependency.

```powershell
$env:PLAYWRIGHT_MODULE_PATH = '<external Playwright module path>'
$env:BROWSER_EXECUTABLE_PATH = '<installed browser executable>'
npm run test:team-report-editor:unit
npm run test:team-report-editor:browser
npm run test:team-reports:browser
node tests/team-live-browser.mjs
$reportTestFiles = @(Get-ChildItem tests -Filter '*.test.mjs' | ForEach-Object { $_.FullName })
node --test $reportTestFiles
npm run build
npx eslint src/features/team-notes/report-editor src/features/team-notes/teamApi.ts src/features/team-notes/TeamReportsPanel.tsx src/features/admin-dashboard/DemoTeamTaskPage.tsx
git diff --check
```

- Editor/model + session suite: **11 passed**.
- Full `tests/*.test.mjs`: **164 passed, 0 failed** (includes 10 new editor browser scenarios).
- Existing report workspace browser regression: **9 groups passed**, no runtime errors.
- Existing live-team browser regression (HTTP fixtures): **8 groups passed**.
- Production TypeScript/Vite build: **PASS**; existing large chunk advisory remains.
- Targeted changed-source ESLint: **PASS**.
- Global ESLint: existing **628 problems (603 errors, 25 warnings)**, matching baseline;
  unrelated files intentionally not repaired.
- RED observed before implementing model/API/editor features, navigation retention,
  calculation path mapping and pending-save navigation protection; reruns green.
- Raw logs/screenshots are local ignored `.qa_runtime/report-editor/` artifacts.
  The old live-team regression now writes into ignored `.qa_runtime/team-live/`.

## Not claimed / release checks

Browser checks run real React components with contract-shaped **HTTP fixtures**, not
live backend/database responses. No PostgreSQL fixtures, migrations or account
writes were performed in this FE task. Before closing integrated QA, run the editor
against the deployed structured-report backend with real active assignments for
both roles, including revoked-assignment rejection and final server snapshots.

Pre-existing shared topbar overflow at 768 px is reproducible outside this editor;
the editor itself stays within its workspace. Global sidebar/header changes are
outside scope. Older browser suites emit a Vite font-serving warning due to the
local pnpm node_modules junction; the new editor runner explicitly permits its
resolved dependency directory. Production build succeeds.

The old static prototype at port 5203 is not this live editor. Use the FE worktree
and the normal authenticated `/admin/reports?view=team&tab=notes&compose=1` route.
