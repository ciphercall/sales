Settlements & Expenses follows the Accounts project's page and service layout.

- Pages and page-specific components: `src/pages/suspense-expense-settlement`
- Page service: `src/services/SettlementService.js`, extending the existing
  `ServiceBase` without modifying it
- Base URL: `http://43.224.116.185:8000`
- List: `/expense-settles-index`
- Create: `/expense-settles`
- Edit: `/update-expense-settle/:id`
- Details: `/expense-settles-index/:id`

The filter, amber table, row actions, shared pagination, and green Print button
follow Chicks Orders. Print opens the same React PDF viewer pattern.
Reusable UI is exported from `src/components/table`; see its `README.md` for
column configuration, callbacks, permissions, and migration examples.

Services use the Accounts token and the existing `/api/v2` endpoint names:

- `suspense-settlements` (list/create), `/:id` (details/update/delete),
  `/:id/status` (status update)
- `suspense-issues/search`
- `get-com-list`, `getsectorlisturl`, `expenses`, `fuel-details-only`
- `sales-employees-flat`, `get-all-expense-names`, `get-bank-list`

All Settlement components use `SettlementService`: CRUD/status, advance
search, expenses, fuel details, payment heads, and dropdown lookups.
Other pages keep their existing employee, bank, and ledger services.

No separate Transport API client, environment variable, or global store is
needed. Missing backend endpoints leave empty options/data or show an API error
with reload available. No backend changes are included.

Controls use `exSettle.read`, `exSettle.create`, `exSettle.print`,
`exSettle.status`, and `exSettle.delete`. The backend authorizes requests.

The list page filters Company, Sector, and Employee using `company_id`, `sector_id`, and `employee_id`. Its dropdowns use `/get-com-list`, `/getsectorlisturl`, and `/sales-employees-flat` through `SettlementService`. Employee options include all departments. Create/Edit requires Company, Sector and Employee before searching for linked advances, expenses and fuel records; save uses the same selection. Changing those fields requires searching again before saving. Table, View and Print use the Accounts relation names. Financial fields use employee names, including `cash_paid_to_employee`, `employee_due_carried` and `employee_payable_carried`.

## Global index print viewer

Settlement index printing now uses `src/components/ui/TablePdfViewer.jsx`, ported
with its viewer/document/annotation helpers from hrm-frontend. The previous
Settlement PDF document and native iframe preview have been replaced for this page.
The existing green Print Settlement button and its permission check are retained.

The viewer supports portrait/landscape, column and subfield selection, optional
expanded details, thumbnails, page navigation, zoom, download, print, and pen marks
with undo/redo. Selected fields/layout and marks are used in exported/printed PDFs.
The company letterhead, Bangla font, page numbers and signatures are shared.
Settlement data uses Company/Sector/Employee and excludes Fuel.

Print uses the currently loaded page, with Page Totals matching those records;
server-wide totals are not presented as page totals. Other index pages can reuse
TablePdfViewer with plain text columns (`key`, `label`, `width`, `value`/`lines`),
optional named `fields`, `detailFields`, and `summarySections`.

Validation: 22 focused tests passed; production build passed. A local browser
check rendered the actual PDF canvas, opened the column picker, included expanded
details, switched to portrait and downloaded a 73,660-byte file with a PDF header
without browser errors. This check uses local fixture data, not live API calls.
