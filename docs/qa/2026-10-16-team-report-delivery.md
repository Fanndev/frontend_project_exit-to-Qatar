# z8qu5d4543 — Pratinjau, Salin WhatsApp, dan Unduh Laporan

Date: 2026-10-16. Repository: frontend_project_exit-to-Qatar.
Branch: `feat/z8qu5d4543-pratinjau-salin-unduh-laporan`.
Base: `0d21929fe30686384faf41650ac04b5fd299f513` (previous report-editor feature). This is a stacked feature: that editor commit is not yet in fetched `origin/dev` (`5619b22`). Integrate its dependency before this feature, or review the cumulative diff deliberately.

## Implemented contract

- Desktop editor and provisional message preview are side-by-side when space permits; smaller screens use keyboard-accessible Isi / Pratinjau tabs without unmounting form state.
- Unsaved preview is explicitly provisional. Saving uses the existing guarded POST. Only the returned saved snapshot is used for automatic copy, subsequent copies and detail display.
- Simpan & Salin Pesan saves once. Clipboard failure after successful save states **Laporan tersimpan, pesan belum tersalin**. Salin Lagi, per-room/per-variant copy and manual text selection do not POST.
- Plain-text templates cover Hotel, Visa, Exit Qatar/Full Paket, Lapangan 1, Lapangan 2, and legacy reports. Partial copies contain package, report date and author context. Same-name people and unknown variants are preserved.
- Saved monetary line totals and SAR/IDR balances come from `result`, not recalculation of manual inputs. Missing saved values are labelled unavailable, not inferred or silently converted to zero. Preview totals remain labelled provisional.
- Single-report PDF/Excel uses GET `team-reports/{id}/export/?file_type=...`. Filtered export uses GET `team-reports/export/` with the active authorized filters, without pagination. Staff author filters are omitted. Backend remains the access authority.
- Empty, malformed, wrong-type or unsafe-filename download responses fail visibly. JSON errors delivered as blobs are decoded. No failed response becomes a downloaded file.
- Busy copy/export actions retain keyboard focus and reject duplicate activation. Status messages use atomic polite live regions. Explicit manual selection is the only copy action that deliberately moves focus.
- Pending downloads and late feedback are discarded after unmount/account changes. Existing memory-only editor lifecycle, source-conflict confirmation and save guards remain intact.
- No dependencies, backend writes, WhatsApp API, auto-send, currency conversion or new business rules were added.

## Verification

| Check | Result | Evidence / scope |
| --- | --- | --- |
| Full Node test suite, `node --test tests/*.test.mjs` | PASS, 175/175 | `.qa_runtime/report-editor/delivery-all-tests.log`; includes existing regressions and new delivery cases |
| `npm run test:team-reports:unit` | PASS, 21/21 | Formatter snapshots, partial copy, complete source lists, final amounts, unavailable fields, download validation, filter scope and session boundaries |
| Editor/delivery browser suite | PASS, 15/15 | Existing 10 editor scenarios plus responsive preview, final-snapshot copying/retry, save/clipboard failure, delayed keyboard downloads and export scope |
| Report workspace browser runner | PASS | `.qa_runtime/report-editor/delivery-workspace.log`; list/filter/back/reload, Admin/Staff, error/loading/empty and account switch |
| Existing team integration browser runner | PASS | `.qa_runtime/report-editor/delivery-live.log`; fixture HTTP requests, report form failures, notes and notification regressions |
| `npm run build` | PASS | `.qa_runtime/report-editor/preview-build.log`; existing large-chunk warning remains |
| ESLint on all nine changed/new production files | PASS | No diagnostics; full-repository lint is a separate existing baseline, not a clean-repo claim |
| Full-repository `npm run lint` | Existing baseline FAIL | 628 problems: 603 errors and 25 warnings; unchanged from the pre-feature baseline, recorded in `delivery-lint.log` |
| `git diff --check` | PASS | Only local LF/CRLF conversion warnings |
| Code review | PASS after fix | Reproduced delayed-export focus loss with a failing browser test, kept trigger focusable while locked, reran success/error and duplicate-activation tests |

Browser viewport coverage: 375, 768, 1024 and 1440 px. Visually inspected mobile and desktop captures:

- `.qa_runtime/report-editor/delivery-preview-375.png`
- `.qa_runtime/report-editor/delivery-preview-1440.png`

The new formatter and delivery behavior were developed with failing tests before implementation. Save failure preserves meaningful input and does not call the clipboard. Successful-save clipboard retry and both export scopes assert only one POST. Delayed clipboard/export tests verify focus remains on the initiating control. Existing standalone browser runners were updated for the intentional CTA rename from Simpan Laporan to Simpan & Salin Pesan.

## Acceptance evidence and outstanding manual QA

| Acceptance area | Status |
| --- | --- |
| Unsaved label, final saved-snapshot copy | Verified with different preview/server fixture values |
| Failed save retains input; no false copy success | Verified in browser |
| Clipboard failure, retry without duplicate POST | Verified in browser, including unavailable clipboard and manual selection |
| Whole / room / variant context and amounts | Verified by formatter tests; Hotel partial copy also exercised in browser |
| Human-readable line breaks, numbering, emoji | Inspected in selectable preview; actual manual paste into WhatsApp remains to be checked |
| Single versus all-filtered PDF/Excel scope and error states | Verified request paths, query, bytes guard and loading/error UI with HTTP fixtures |
| Accessible status and keyboard interaction | DOM semantics and keyboard/focus behavior verified; no real screen-reader session performed |

### Limitations before calling end-to-end integration QA complete

1. Browser tests use HTTP fixtures representing the backend contract, not live Django/PostgreSQL. The runner named `team-live-browser.mjs` also uses fixtures; its name must not be read as live-backend evidence.
2. Export fixture bytes only exercise transport validation/download handling. Actual backend-generated PDF pagination, Unicode/fonts, Excel numeric cells and snapshot fidelity require live integration/export inspection. No production data or database was modified.
3. Clipboard permissions are mocked at the browser boundary. Native clipboard permissions and a manual WhatsApp paste require a real browser interaction. Original client message examples were not provided; these are the recommended templates approved for this implementation, not a claim of exact original-template reproduction.
4. Existing repository-wide lint errors, Vite font-serving warnings caused by the shared node_modules junction, and the build chunk-size warning are not introduced or fixed by this feature. Existing global navbar behavior is outside scope.
5. This frontend prevents duplicate submits and never saves again merely to retry copying. Backend idempotency for an ambiguous network failure is not introduced here; no automatic POST retry was added.
6. The owner prototype on port 5203 is separate from this product worktree; these tests do not imply that preview server has been updated.

## Reproduction

Use existing installed project dependencies. On this Windows environment the browser runners use:

```powershell
$env:PLAYWRIGHT_MODULE_PATH='C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
$env:BROWSER_EXECUTABLE_PATH='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
npm run test:team-reports:unit
npm run test:team-reports:delivery:browser
node tests/team-report-workspace-browser.mjs
node tests/team-live-browser.mjs
node --test tests/*.test.mjs
npm run build
```

Generated logs/screenshots live under ignored `.qa_runtime`; this document is the tracked evidence summary. Keep the linked worktree and branch for review; no merge or push is implied by this QA record.
