# Suspense Issues

Accounts page routes:

- `/suspense-issues` — filter, grouped table, selection, status, delete and PDF preview.
- `/create-suspense-issue` — create with Company, Sector and Employee selection.
- `/update-suspense-issue/:id` — edit and reset to the initially loaded issue.
- `/suspense-issue-details/:id` — details and individual print.

UI code lives in `src/pages/suspense-issues/`. It reuses the shared components in `src/components/table/`; page components only handle issue fields, grouping and status payloads. Frontend permission references use `permissions.suspenseIssue`; backend permission values remain `tripSuspenseIssue.*`.

All requests go through `src/services/SuspenseIssueService.js`, inheriting the existing `ServiceBase`. No backend or base configuration changes were made. The issue endpoint is `/api/v2/suspense-issues` as requested. Multipart create/edit, ledger lookup, payment-head selection and status updates use Company/Sector/Employee data. List filters keep `company_id`, `sector_id`, and `employee_id`. Create/Edit uses the exact save contract below. Unavailable endpoints show errors or empty options; no sample data is inserted into application responses.

The Employee Ledger button invokes the existing sync endpoint only when clicked. Bulk status updates preserve each record's payment details and retry only failed records.

## Local verification

Run normal UI/regression tests:

```sh
rtk proxy npx vitest run --config vitest.config.js --pool=forks --poolOptions.forks.singleFork=true
```

For real HTTP integration checks, run the synthetic local Postman simulation, then enable the service integration tests:

```sh
rtk proxy postman simulation run postman/simulations/suspense-issues.sim.yaml --port 4902 --no-history --output ndjson
rtk proxy env SUSPENSE_ISSUES_SIM_URL=http://127.0.0.1:4902/transport npx vitest run --config vitest.config.js --pool=forks --poolOptions.forks.singleFork=true src/services/SuspenseIssueService.test.js
```

Only the test instance overrides its URL. Production `ServiceBase.js` remains untouched. The fixture models the source frontend contract; successful local tests do not establish live backend availability or authorization.

Company, Sector and Employee dropdowns on both list and Create/Edit use the existing Accounts `/get-com-list`, `/getsectorlisturl`, and `/sales-employees-flat` endpoints. Employees include all departments. Table groups are keyed by Company, and all Details/Print layouts read company/sector/employee relations. Company changes do not populate dates from transport metadata.

The existing ledger-sync server URL retains its legacy name `/accounts/sync-driver-helper-ledgers`; the frontend action is named `createEmployeeLedger` and passes the selected `employee_id`. Applicability to every employee department requires live backend verification. Backend permission values are also preserved for authorization compatibility.

## Create/Edit save contract

Both form submissions send exactly these multipart fields:

`company_id`, `sector_id`, `sales_employee_id`, `issue_date`, `requested_amount`, `payment_method`, `payment_head_id`, `payment_reference`, `purpose`, `note`.

The form keeps existing internal aliases for shared status controls, but `issueSavePayload` excludes them from Create/Edit requests. `requested_amount` is numeric. Payment Reference and Note are editable; Purpose and Note accept free text. Edit prefill prefers the canonical backend keys while supporting older records. Status, list-filter and Settlement request contracts are unchanged by this Create/Edit mapping change.

Verified on 2026-10-29 by 78 passing tests, including strict multipart HTTP contract checks against the local simulation. Live backend acceptance was not exercised.

Payment Head options use `/api/v2/get-bank-list`, displaying `shortName` with a `name` fallback. The selected item ID is saved as `payment_head_id`; selection does not depend on Employee or Payment Method.
