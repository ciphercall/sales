# Suspense issues simulation

Created 2026-10-28 from the sibling Transport frontend's existing service and record fields. No live backend responses were captured. An owner-published mock was not discovered; these fixtures are deliberately synthetic and run locally only.

## Purpose

Exercise the Accounts page service over real HTTP, including multipart writes, grouped list metadata and upstream errors. Fixture implementation: `postman/mocks/suspense-issues/default.js`.

## Execution

Run the simulation and enabled HTTP suite using the commands in `docs/suspense-issues.md`. Stop the simulation with Ctrl+C.

## Assumptions

- Fixture records model the sibling frontend contract, not verified live server behavior. Ledger synchronization is deliberately unmodeled and returns 501; never use this mock as evidence that a real ledger was created. (reasoned 2026-10-28)
- Multipart form fields require the handler's stream parser; JSON-only body parsing rejects valid create requests. (observed 2026-10-28)
- Browser checks must intercept only `/api/v2/*`, with CORS headers, while preserving the app's normal module requests and original API URL. (observed 2026-10-28)

## Observations

<!-- begin:observations -->

2026-10-28: Both list services requested Company/Sector/Employee lookup/filter endpoints over real HTTP, with matching and nonmatching IDs checked. The transport member served all calls. Fixture fields model existing Accounts frontend usage; live server behavior remains unverified.
2026-10-28: The transport member served list, lookups, create, edit, status, delete and deliberate 404/503 responses during the HTTP suite. Browser checks additionally exercised real form submission, PDF blob generation, details and error recovery. There were no silent members. Live backend behavior remains unverified.

<!-- end:observations -->
