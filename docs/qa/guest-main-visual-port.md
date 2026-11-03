# Guest visual port into main — 2026-11-03

## Scope
- Reference FE origin/dev `d934823`; destination FE main `bc9f0f2` plus the previously approved local guest corrections.
- Guest typography, palette, backgrounds, home animation, information listing/detail and shared hero were ported/adapted.
- Existing registration, tracking, payment, invoice and check-in fields/handlers remain main-compatible. Visual layout is adapted to main's supported fields; dev-only transaction features are not added.
- Navbar and single shared footer retain main's company identity/contact/policy links. Chatbot/duplicate contact block stay removed. Re-Activation Visa and Paket LA Group stay Segera hadir.
- Main admin, API client, stores, types, hooks, shared components and backend source unchanged. 169 protected existing FE sources matched baseline SHA-256 hashes.

## Verification
- `npm run build`: passing (TypeScript + production Vite build).
- `node --test tests/guest-main-visual.test.mjs`: 12/12 passing (Edge headless, API fixtures shaped like main).
- Public routes checked at 390×900 and 1440×900: home, about, contact, information list/detail, catalog, tracker, refund, all three policies.
- Registration/payment/check-in presentation checked with main booking state; unapproved/unpaid QR stays unavailable.
- Homepage passport lookup, category switching, information search, empty/error states, long/fixed-width HTML, official contact and inactive service status covered.
- Payment selection submits main's existing invoice_number/payment_method/payment_type/amount contract. Confirmation portal inherits guest typography.
- Admin login body styles match before/after client navigation out of guest; guest body theme class removed.
- Screenshots inspected locally; not uploaded. Browser fixtures use synthetic jamaah/invoice/package data.
- Existing build warnings about chunks and mixed static/dynamic 404 import are retained.

## Running browser checks
Use an installed Playwright package (or set PLAYWRIGHT_MODULE_PATH to its absolute module path), with Microsoft Edge installed:

```powershell
$env:PLAYWRIGHT_MODULE_PATH = '<path to playwright>'
node --test tests/guest-main-visual.test.mjs
```

Optional GUEST_SCREENSHOT_DIR writes local QA images. No test calls live APIs.

## Review fixes
Restored main passport-navigation state and category controls; constrained rich article content and removed unsupported empty sections; restored neutral company/service claims rather than dev-only booking/express-service claims.

## Limits and delivery
Local build/browser checks do not prove production deployment, live backend/provider outcomes or actual payment settlement. Changes remain local and uncommitted; no push or deployment performed.
