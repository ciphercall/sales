import { normalizeSettlementRelations } from "./helpers/normalizeRelations";
import { useState } from "react";
import { ChevronRightIcon } from "@heroicons/react/16/solid";
import {
  DataTable,
  RowActions,
  StatusBadge,
  TableFooter,
} from "@/components/table";
import { actions } from "./action";
import { formatDate } from "./helpers/date";
import { useTranslation } from "./labels";
import SettlementRowDetails from "./SettlementRowDetails";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
export default function SuspenseExpTable({ data = [], handleAction, loading }) {
  data = (Array.isArray(data) ? data : []).map(normalizeSettlementRelations);
  const { t } = useTranslation();
  const [openRow, setOpenRow] = useState(null);
  const [showTotals, setShowTotals] = useState(false);
  const money = (value) =>
    Number(value ?? 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const amountFields = [
    ["advance_amount", "Advance"],
    ["expense_total", "Expense"],
    ["used_total", "Used"],
    ["return_amount", "Return"],
    ["payable_amount", "Payable"],
    ["cash_return_received", "Cash Return Received"],
    ["cash_paid_to_employee", "Cash Paid to Employee"],
    ["employee_due_carried", "Employee Due Carried"],
    ["employee_payable_carried", "Employee Payable Carried"],
  ];
  const group = (row, keys) => (
    <div className="space-y-1 text-xs leading-5">
      {keys.map((key) => (
        <div key={key} className="flex flex-wrap justify-between gap-x-2">
          <span className="text-black dark:text-white">
            {amountFields.find(([field]) => field === key)?.[1]}:
          </span>
          <span className="font-medium tabular-nums">{money(row[key])}</span>
        </div>
      ))}
    </div>
  );
  const summaryKeys = ["advance_amount", "expense_total", "used_total"];
  const cashKeys = [
    "return_amount",
    "payable_amount",
    "cash_return_received",
    "cash_paid_to_employee",
  ];
  const carriedKeys = ["employee_due_carried", "employee_payable_carried"];
  const columns = [
    {
      key: "actions",
      header: "Action",
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1">
          <RowActions
            row={row}
            onAction={handleAction}
            actions={actions.map((action) => ({
              ...action,
              label: action.labelKey ? t(action.labelKey) : action.name,
            }))}
          />
          <button
            type="button"
            aria-label={`${openRow === row.id ? "Collapse" : "Expand"} settlement ${row.id}`}
            aria-expanded={openRow === row.id}
            onClick={() => setOpenRow(openRow === row.id ? null : row.id)}
          >
            <ChevronRightIcon
              className={`h-6 w-6 text-amber-500 ${openRow === row.id ? "rotate-90" : ""}`}
            />
          </button>
        </div>
      ),
    },
    {
      key: "settlement",
      header: "Settlement",
      render: (row) => (
        <div className="space-y-2">
          <div className="font-semibold">#{row.id}</div>
          <div>
            {row.suspense
              .map((item) => item.voucher_number)
              .filter(Boolean)
              .join(", ") || "—"}
          </div>
          <div className="text-black text-xs dark:text-white">
            {formatDate(row.settlement_date)}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Renderer
          permissions={[permissions.exSettle.status]}
          status={row.status}
        >
          <button
            type="button"
            aria-label={`Update status for settlement ${row.id}`}
            onClick={() => handleAction("status", row)}
            className="rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500"
          >
            <StatusBadge status={row.status} />
          </button>
        </Renderer>
      ),
    },
    {
      key: "company",
      header: "Company / Sector",
      render: (row) => (
        <div className="space-y-2">
          <div className="font-medium">
            {row.company?.nameEn || row.company?.name || "—"}
          </div>
          <div className="text-black text-xs dark:text-white">
            {row.sector?.name || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "employee",
      header: "Employee",
      render: (row) => row.employee?.employeeName || "—",
    },
    {
      key: "amounts",
      header: "Amounts",
      render: (row) => group(row, summaryKeys),
    },
    {
      key: "cash",
      header: "Return / Payment",
      render: (row) => group(row, cashKeys),
    },
    {
      key: "carried",
      header: "Employee Carried",
      render: (row) => group(row, carriedKeys),
    },
  ].map((column, index) => ({
    ...column,
    headerClassName: [
      "w-[5%]",
      "w-[13%]",
      "w-[6%]",
      "w-[20%]",
      "w-[13%]",
      "w-[14%]",
      "w-[17%]",
      "w-[12%]",
    ][index],
    cellClassName: "align-top whitespace-normal break-words",
  }));
  const totals = Object.fromEntries(
    amountFields.map(([key]) => [
      key,
      data.reduce((sum, row) => sum + Number(row[key] ?? 0), 0),
    ]),
  );
  return (
    <div className="w-full min-w-0 overflow-x-auto">
      <DataTable
        className="[&_th]:!text-black [&_td]:!text-black w-full min-w-[1400px] !table-fixed [&_td]:px-2 dark:[&_td]:!text-white [&_th]:whitespace-normal [&_th]:px-2 dark:[&_th]:!text-white"
        data={data}
        columns={columns}
        loading={loading}
        loadingMessage="Loading settlements..."
        emptyMessage={t("settlements.no_data")}
        renderExpandedRow={(row) =>
          openRow === row.id ? <SettlementRowDetails row={row} /> : null
        }
        footer={
          <TableFooter>
            <tr id="settlement-index-totals">
              <td
                colSpan={showTotals ? 5 : columns.length}
                className="p-2 align-top"
              >
                <button
                  type="button"
                  aria-expanded={showTotals}
                  onClick={() => setShowTotals((value) => !value)}
                  className="flex items-center gap-2 rounded px-1 py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-500"
                >
                  <ChevronRightIcon
                    className={`h-4 w-4 transition-transform ${showTotals ? "rotate-90" : ""}`}
                  />
                  {t("settlements.total")}
                </button>
              </td>
              {showTotals && (
                <>
                  <td className="p-2 align-top">
                    {group(totals, summaryKeys)}
                  </td>
                  <td className="p-2 align-top">{group(totals, cashKeys)}</td>
                  <td className="p-2 align-top">
                    {group(totals, carriedKeys)}
                  </td>
                </>
              )}
            </tr>
          </TableFooter>
        }
      />
    </div>
  );
}
