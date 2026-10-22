# Verification before GitHub push

Date: 2026-10-16. Branch: `feat/z8qu5d4546-qa-laporan-terstruktur`.

Scope: QA harness/evidence, the authorized native-Paket response adapter fix, and the owner-approved wave-card visual follow-up. Backend and unrelated feature behavior were not changed.

## Fresh frontend verification

Command: `node --test --test-concurrency=1 tests/*.test.mjs`.

- Initial run: **190 pass / 1 fail**, 191 tests, exit 1. The export test `downloads distinguish saved report from all filtered pages, respect role query, and show JSON errors without files` timed out clicking `Simpan & Salin Pesan`. Playwright logged changing element geometry/out-of-viewport scrolling, followed by detachment and a disabled button. This is recorded, not treated as a successful run.
- Isolated rerun of that test: **1 pass / 0 fail**, exit 0.
- Complete rerun on the same product/test source, without a speculative product or test workaround: **191 pass / 0 fail**, 191 tests, exit 0 (415.47 seconds).
- The intermittent click failure is not reproducible in the two reruns. Its exact root cause remains unconfirmed; global smooth scrolling exists, but the logs alone do not prove causation.
- TypeScript: `tsc -b`, exit 0.
- Production: `vite build`, exit 0 (31.09 seconds). Existing large-chunk and mixed static/dynamic 404-import warnings remain.

Local raw output is retained at `.qa_runtime/push-verification.log` and `.qa_runtime/push-verification-rerun.log`. Existing Vite font allow-list warnings in some browser harnesses remain; this does not replace production font/visual verification.

The focused visual tests and review are described in [VISUAL-WAVE-CARDS.md](VISUAL-WAVE-CARDS.md). This fresh whole-suite run supersedes that document's earlier statement that only focused suites had been rerun.

## Remaining QA scope

This push does not close the overall QA task. Shared-navbar tablet overflow, native 200% zoom and outstanding manual verification remain tracked in [RETEST.md](RETEST.md). No claim of backend deployment or full acceptance sign-off is made.
