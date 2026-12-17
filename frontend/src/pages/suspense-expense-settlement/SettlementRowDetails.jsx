import { normalizeSettlementRelations } from "./helpers/normalizeRelations";
import {
  Table,
  TableHead,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
} from "@/components/table";
import { formatDate } from "./helpers/date";
import { useTranslation } from "./labels";
export default function SettlementRowDetails({ row }) {
  row = normalizeSettlementRelations(row);
  const { t } = useTranslation();
  return (
    <div className="text-black space-y-6 dark:text-white">
      <dl className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        {[
          ["Payment Method", row.payment_method],
          ["Payment Reference", row.payment_reference],
          ["Receive Account Head", row.accountLedgerName?.name],
          ["Payment Head", row.bank?.shortName || row.bank?.name],
          ["Expense Head", row.expenseLedger?.name],
          ["Payable Ledger", row.payableLedger?.name],
          ["Receivable Ledger", row.receivableLedger?.name],
          ["Note", row.note],
          ["Created By", row.createdBy],
          ["Approved By", row.approvedBy],
        ].map(([label, value], index) => (
          <div key={label} className="inline min-w-0 max-w-full break-words">
            {index > 0 && (
              <span
                aria-hidden="true"
                className="text-black mr-1 dark:text-white"
              >
                |
              </span>
            )}
            <dt className="text-black inline dark:text-white">{label}: </dt>
            <dd className="inline [overflow-wrap:anywhere]">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <div>
        <h3 className="mb-2 text-sm font-semibold">
          {t("settlements.suspense_info")}
        </h3>
        <Table className="w-full border text-sm">
          <TableHead>
            <TableRow>
              <TableHeaderCell className="p-2">
                {t("settlements.issue_date")}
              </TableHeaderCell>
              <TableHeaderCell className="p-2">
                {t("settlements.voucher")}
              </TableHeaderCell>
              <TableHeaderCell className="p-2">
                {t("settlements.purpose")}
              </TableHeaderCell>
              <TableHeaderCell className="p-2">
                {t("settlements.amount")}
              </TableHeaderCell>
              <TableHeaderCell className="p-2">
                {t("settlements.payment_method")}
              </TableHeaderCell>
              <TableHeaderCell className="p-2">
                {t("settlements.status")}
              </TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {row.suspense?.length > 0 ? (
              row.suspense.map((s) => (
                <TableRow key={s.id} className="border-t text-center">
                  <TableCell className="p-2">
                    {formatDate(s.issue_date)}
                  </TableCell>
                  <TableCell className="p-2">{s.voucher_number}</TableCell>
                  <TableCell className="p-2">{s.purpose}</TableCell>
                  <TableCell className="p-2">{s.advance_amount}</TableCell>
                  <TableCell className="p-2">{s.payment_method}</TableCell>
                  <TableCell className="p-2 capitalize">
                    {t(`settlements.${s.status}`, {
                      defaultValue: s.status,
                    })}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-black p-2 text-center dark:text-white"
                >
                  {t("settlements.no_suspense")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold">
          {t("settlements.expense_details")}
        </h3>
        <Table className="w-full border text-sm">
          <TableHead>
            <TableRow>
              <TableHeaderCell className="p-2">
                {t("settlements.date")}
              </TableHeaderCell>
              <TableHeaderCell className="p-2">
                {t("settlements.voucher")}
              </TableHeaderCell>
              <TableHeaderCell className="p-2">
                {t("settlements.amount")}
              </TableHeaderCell>
              <TableHeaderCell className="p-2">
                {t("settlements.payment_method")}
              </TableHeaderCell>
              <TableHeaderCell className="p-2">
                {t("settlements.status")}
              </TableHeaderCell>
              <TableHeaderCell className="p-2">
                {t("settlements.note")}
              </TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {row.expense?.length > 0 ? (
              row.expense.map((e) => (
                <TableRow key={e.id} className="border-t text-center">
                  <TableCell className="p-2">{formatDate(e.date)}</TableCell>
                  <TableCell className="p-2">{e.voucher_number}</TableCell>
                  <TableCell className="p-2">{e.amount}</TableCell>
                  <TableCell className="p-2">{e.payment_method}</TableCell>
                  <TableCell className="p-2 capitalize">
                    {t(`settlements.${e.status}`, {
                      defaultValue: e.status,
                    })}
                  </TableCell>
                  <TableCell className="p-2">{e.note}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-black p-2 text-center dark:text-white"
                >
                  {t("settlements.no_expense")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
