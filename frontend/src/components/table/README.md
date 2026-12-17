# Shared table UI

Import from `@/components/table`. The default design matches the Accounts amber
table, primary filter border, purple filter buttons, and green Print button.
Settlements & Expenses is the first page using these components.

```jsx
import {
  DataTable, TableCard, TableFilters, TableToolbar, TablePagination,
  RowActions, StatusBadge, TablePrintPreview,
} from '@/components/table';

const columns = [
  { key: 'id', header: 'ID', headerClassName: 'w-16' },
  { key: 'name', header: 'Name' },
  {
    key: 'status', header: 'Status',
    render: row => <StatusBadge status={row.status} />,
  },
  {
    key: 'actions', header: 'Action',
    render: row => <RowActions row={row} actions={actions} onAction={handleAction} />,
  },
];

<TableFilters onSearch={search} onReset={reset} loading={loading}>
  {/* Page-owned filter fields */}
</TableFilters>
<TableToolbar
  summaryItems={[{ label: 'Total', value: total }]}
  printing={printing} onTogglePrint={togglePrint} printLabel="Print Orders"
  printPermission="orders.print"
  addTo="/orders/create" addLabel="Add Order" addPermission="orders.create"
/>
{printing ? (
  <TablePrintPreview title="Order Print">
    <OrderPrint data={rows} />
  </TablePrintPreview>
) : (
  <>
    <TableCard title="Orders" loading={loading} onReload={reload}>
      <DataTable columns={columns} data={rows} loading={loading} />
    </TableCard>
    <TablePagination pagination={pagination} loadDeliveries={loadPage} />
  </>
)}
```

- `DataTable`: columns require a stable `key` and a `header`. `render(row, index)`
  customizes cells; otherwise `row[column.key]` is shown. Use `headerClassName`
  and `cellClassName` for sizing/alignment. Rows use `id` by default; `rowKey`
  accepts another field name or a function. `getRowProps` forwards native row
  props. `renderExpandedRow` returns content for a full-width details row, or
  `null`/`false` when closed. Pass a `TableFooter` element for page-owned totals.
- `TableCard`: title, loading indicator and reload; `headerActions` accepts
  extra controls such as `StatusCounts`. `reloadLabel` customizes accessibility.
- `TableFilters`: native form submission, disabled Search during loading,
  independent Reset. `columnsClassName` controls responsive field columns.
- `TableToolbar`: summary badges, permission-aware Add/Print, Close Print.
  `children` adds page-specific controls; summary items accept `className`.
- `RowActions`: `{ value, label, icon?, permission?, danger?, disabled?,
isVisible?, onClick? }`. `disabled` can be a boolean or row predicate.
  `onAction(value, row)` handles actions unless the item supplies `onClick(row)`.
- `TablePrintPreview`: shared PDF viewer layout. Each page supplies its own
  React PDF `Document`, columns, calculations, and report content.
- `TablePagination`: reuses the existing pagination component and its props.
- `Table`, `TableHead`, `TableHeaderCell`, `TableBody`, `TableRow`, `TableCell`,
  and `TableFooter` support manual layouts and forward native HTML props.

Keep API calls, filters, mutations, totals, and domain-specific details in the
page. Migrate another page by replacing its UI shell and supplying its existing
data/callbacks. Other pages are not automatically restyled.
