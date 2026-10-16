# z8qu5d4544 — Timeline Catatan Admin–Staff

Date: 2026-10-16. Branch: `feat/z8qu5d4544-timeline-catatan-staff`.
Base: `eded94d2f76d07bba1f4002596442bfd1b56cc35`, the previously pushed report-delivery feature. This branch extends that feature, rather than silently merging or resetting to dev.

## Agreed implementation

- Existing Catatan untuk Staff page becomes a full-body timeline. Sender, recipient, sent time, title, body and server-backed read indicator appear inline.
- At desktop width, compact current-page note links sit beside the timeline. Links focus and scroll to the selected message without opening a modal. Mobile/tablet use one timeline panel. No fixed-height nested timeline scrollers or clipped message bodies.
- The left list explicitly describes current-page notes, not a complete recipient conversation. Backend has no recipient/conversation filter; none was fabricated.
- Existing Admin-only composer and real active-Staff picker remain. Staff has no reply composer or send operation. Cancellation makes no POST; failed sending retains input; successful sending refreshes the authorized history.
- Staff read PATCH happens only after message body intersects the visible viewport, with the tab visible and no shared header detail modal obscuring the timeline. Hidden-tab restoration reobserves the body. Loading a list or dropdown does not itself count as reading.
- Per-note pending/error state supports concurrent reads without conflating messages. Read timestamps come from responses and irreversible cached confirmations are preserved. Confirmed read status suppresses stale read errors in both timeline and header modal.
- Deep links fetch authorized detail before rendering. Fresh detail is used instead of older cached content; only a confirmed cached read timestamp is reused after a subsequent PATCH. Denied/missing detail shows inline retry/back, never cached message content.
- Loading and refresh errors retain the last successful messages and pagination. Initial error is distinct from successful empty history. `notes_page` preserves client pagination without adding a backend filter.
- Existing identity-keyed provider and captured AbortSignal reject old-account requests. No localStorage message cache, dependencies, backend changes, replies, completion workflow, groups, sockets, attachments or WhatsApp integration were introduced.

## Acceptance checks

| Area | Result / evidence |
| --- | --- |
| Short messages readable without per-message modal | PASS: full body, sender and recipient in timeline; no reading dialog required |
| Admin own sent / Staff own received | FE uses unchanged scoped list/detail endpoints; no identity override query. Admin never calls read/count; Staff cannot see composer. Server authorization reviewed against `origin/dev:docs/staff-notes-api.md`, not retested against a live database |
| Read does not mean completed | PASS: server read_at and explicit wording only; no done/approved operation or field |
| Long messages and pagination | PASS: full long bodies, current-page navigation, page 2, 375/768/1024/1440 px checks; no timeline nested scroller/horizontal overflow |
| Keyboard | PASS: desktop navigation Enter focuses message; dialogs retain existing cancel/send keyboard controls |
| Session isolation | PASS: logout and actual Admin → different Staff-account switch during delayed list request; previous data does not reappear |
| Loading, empty, error and retry | PASS: initial failure not empty success; refresh failure keeps prior messages/navigation; read retry and send retry use real UI/request boundaries |
| Deep links | PASS: denied ID remains inline with back; fresh read status beats stale list entity |

## Automated results

- `node --test tests/*.test.mjs`: **187 passed, 0 failed** on final tree. Evidence: `.qa_runtime/staff-notes-timeline/all-tests-final.log`.
- Includes **12** timeline browser scenarios in `tests/staff-notes-timeline-browser.test.mjs`. Runner: `npm run test:staff-notes:browser`.
- `node tests/team-live-browser.mjs`: all 8 existing integration-fixture groups pass, including header/hero notes, registration-notification separation, failed report/send inputs and pending reads. Evidence: `existing-integration.log`.
- `npm run build`: PASS, including TypeScript; existing large-bundle warning remains. Evidence: `build-final.log`.
- ESLint on the four changed/new production files: PASS. Full-repository lint still reports the existing **628 problems (603 errors, 25 warnings)**; not repaired outside scope. Evidence: `lint.log`.
- `git diff --check`: PASS; only local LF/CRLF warnings.
- Visual inspection: `.qa_runtime/staff-notes-timeline/notes-375.png` and `notes-1440.png`. Additional captures at 768/1024 px.

New timeline test first failed because the region/full inline rendering was absent. Additional regressions reproduced hidden-tab read omission, background reads behind the header modal, stale deep-link read status, and stale read-error feedback before their fixes. Review rechecked every finding; none remains confirmed. The existing pending-modal regression selector was narrowed to its dialog because inline timeline status is now deliberately present too.

An initial combined run had 184/186 passes with two unrelated UI timeouts: `switching invitations clears entered answers and ignores a late old submission` and `Visa source totals include all 125 rows; conflict keeps manual text and requires explicit new source confirmation`. That run overlapped a package.json edit/build; one failure recorded a page reload. Neither timeout reproduced on an unchanged-tree run (186/186), nor the final run after adding the composer characterization check (187/187). No unrelated production change was made to conceal them.

## Limits and reproduction

Browser tests run the real React UI with HTTP fixtures, not Django/PostgreSQL. Fixture claims/response scopes are not evidence of server permission enforcement. No real accounts, database records or messages were changed. A real screen-reader session and live FE–BE smoke test remain manual integration QA; no socket or cross-device synchronization was added. Existing header-modal animation-frame read timing remains unchanged; new timeline visibility is tested separately. The static prototype at port 5203 is not this product worktree.

Use existing dependencies (no install needed in the shared-node_modules worktree):

```powershell
$env:PLAYWRIGHT_MODULE_PATH='C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
$env:BROWSER_EXECUTABLE_PATH='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
npm run test:staff-notes:browser
node tests/team-live-browser.mjs
node --test tests/*.test.mjs
npm run build
```

UI/UX Pro Max and existing shadcn/Tailwind patterns guided full readable bodies, semantic timestamps, visible keyboard focus, one-panel mobile layout and contextual status feedback. Graphify's current graph did not contain this module; current source and the backend contract were used instead of inferring relationships from stale graph nodes. Generated runtime evidence is ignored; this tracked document records the result. No push, merge or task closure is implied.
