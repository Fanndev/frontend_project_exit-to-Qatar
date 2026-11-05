# Guest main visual port — approved scope

User approved bringing the public/guest appearance from origin/dev into FE main while keeping the existing admin and backend main behavior.

- Source: origin/dev d934823; destination: main bc9f0f2 plus the three existing local guest corrections.
- Preserve admin files, API client/stores/types/hooks, backend repository, existing endpoints and request bodies.
- Bring guest typography, palette, backgrounds, cards, navigation and page structure from dev; adapt data-driven views to the fields and actions supported by main.
- Preserve company identity/policy pages, removed chatbot/contact duplicate and Segera hadir status for inactive services.
- Keep a single shared footer. No new feedback, chatbot, registration-token, currency-selection or private-document APIs.
- Validate guest pages on mobile/desktop, empty/error and main-shaped API fixtures. Prove admin/shared business sources unchanged.
- Work in the current main checkout as requested. Do not commit/push/publish without a new instruction.
