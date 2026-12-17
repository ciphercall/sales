import { normalizeSettlementRelations } from "./helpers/normalizeRelations";
import {
  Table,
  TableHead,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
} from "@/components/table";
import PrintFooter from "@/components/printing/PrintFooter.jsx";
import BackButton from "@/components/ui/BackButton.jsx";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { PrinterIcon } from "@heroicons/react/24/solid";
import { useTranslation } from "@/pages/suspense-expense-settlement/labels.js";
const useSettlementTranslation = () =>
  useTranslation("translation", {
    keyPrefix: "settlements",
  });
const translatedValue = (t, value) => {
  const key = String(value || "")
    .toLowerCase()
    .replaceAll(" ", "_");
  return t(key, {
    defaultValue: value || "-",
  });
};
export const View = ({ data, onPrint }) => {
  const { t, i18n } = useSettlementTranslation();
  if (!data) return null;
  data = normalizeSettlementRelations(data);
  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString(
          i18n.language === "bn" ? "bn-BD" : "en-GB",
        )
      : "-";
  return (
    <div className="space-y-6 p-3 sm:p-4">
      <div className="gapy-1 flex flex-row items-center justify-between px-2">
        <h2 className="text-lg font-semibold sm:text-xl">
          {t("settlement_view")}
        </h2>
        <div className="flex items-center gap-4 print:hidden">
          {onPrint && (
            <Renderer permissions={[permissions.exSettle.print]}>
              <button
                type="button"
                onClick={onPrint}
                aria-label={t("print")}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2"
              >
                <PrinterIcon className="h-5 w-5" />
                <span>{t("print")}</span>
              </button>
            </Renderer>
          )}
          <BackButton to="/expense-settles-index" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-lg border p-3 text-sm dark:border-gray-700 sm:grid-cols-4 sm:gap-4 sm:p-4 sm:text-base">
        <p>
          <strong>{t("company")}:</strong>{" "}
          {data.company?.nameEn || data.company?.name || "—"}
        </p>
        <p>
          <strong>{t("sector")}:</strong> {data.sector?.name}
        </p>
        <p>
          <strong>{t("employee")}:</strong> {data.employee?.employeeName}
        </p>
        <p>
          <strong>{t("date")}:</strong> {formatDate(data.settlement_date)}
        </p>
        <p>
          <strong>{t("status")}:</strong> {translatedValue(t, data.status)}
        </p>
        <p>
          <strong>{t("voucher")}:</strong>{" "}
          {data.suspense?.[0]?.voucher_number || "-"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-lg border p-3 text-sm font-medium dark:border-gray-700 sm:grid-cols-3 sm:p-4 sm:text-base lg:grid-cols-6">
        <p>
          {t("advance")}: {data.advance_amount}
        </p>
        <p>
          {t("expense")}: {data.expense_total}
        </p>
        <p>
          {t("used")}: {data.used_total}
        </p>
        <p>
          {t("return")}: {data.return_amount}
        </p>
        <p>
          {t("payable")}: {data.payable_amount}
        </p>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold sm:text-base">
          {t("suspense_details")}
        </h3>

        <div className="overflow-x-auto">
          <Table className="w-full min-w-[700px] border text-center text-xs sm:text-sm">
            <TableHead>
              <TableRow>
                <TableHeaderCell className="px-2 py-1">
                  {t("date")}
                </TableHeaderCell>
                <TableHeaderCell className="px-2 py-1">
                  {t("voucher")}
                </TableHeaderCell>
                <TableHeaderCell className="px-2 py-1">
                  {t("purpose")}
                </TableHeaderCell>
                <TableHeaderCell className="px-2 py-1">
                  {t("method")}
                </TableHeaderCell>
                <TableHeaderCell className="px-2 py-1">
                  {t("amount")}
                </TableHeaderCell>
                <TableHeaderCell className="px-2 py-1">
                  {t("remaining")}
                </TableHeaderCell>
                <TableHeaderCell className="px-2 py-1">
                  {t("status")}
                </TableHeaderCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {data.suspense?.length > 0 ? (
                data.suspense.map((s) => (
                  <TableRow key={s.id} className="border-t">
                    <TableCell className="px-2 py-1">
                      {new Date(s.issue_date).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="px-2 py-1">
                      {s.voucher_number}
                    </TableCell>
                    <TableCell className="px-2 py-1">{s.purpose}</TableCell>
                    <TableCell className="px-2 py-1 capitalize">
                      {translatedValue(t, s.payment_method)}
                    </TableCell>
                    <TableCell className="px-2 py-1">
                      {s.advance_amount}
                    </TableCell>
                    <TableCell className="px-2 py-1">
                      {s.remaining_amount}
                    </TableCell>
                    <TableCell className="px-2 py-1 capitalize">
                      {translatedValue(t, s.status)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="px-2 py-1 text-center text-gray-400"
                  >
                    {t("no_suspense")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold sm:text-base">
          {t("expense_details")}
        </h3>

        <div className="overflow-x-auto">
          <Table className="w-full min-w-[500px] border text-center text-xs sm:text-sm">
            <TableHead>
              <TableRow>
                <TableHeaderCell className="px-2 py-1">
                  {t("date")}
                </TableHeaderCell>
                <TableHeaderCell className="px-2 py-1">
                  {t("voucher")}
                </TableHeaderCell>
                <TableHeaderCell className="px-2 py-1">
                  {t("amount")}
                </TableHeaderCell>
                <TableHeaderCell className="px-2 py-1">
                  {t("note")}
                </TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.expense?.map((e) => (
                <TableRow key={e.id} className="border-t">
                  <TableCell className="px-2 py-1">
                    {formatDate(e.date)}
                  </TableCell>
                  <TableCell className="px-2 py-1">
                    {e.voucher_number}
                  </TableCell>
                  <TableCell className="px-2 py-1">{e.amount}</TableCell>
                  <TableCell className="px-2 py-1">{e.note}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
};
export const Printing = ({ data }) => {
  const { t, i18n } = useSettlementTranslation();
  if (!data) return null;
  data = normalizeSettlementRelations(data);
  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString(
          i18n.language === "bn" ? "bn-BD" : "en-GB",
        )
      : "-";
  return (
    <div className="text-black text-sm">
      <h1 className="mb-4 text-center text-xl font-bold">
        {t("report_title")}
      </h1>

      <div className="gap mb-4 grid grid-cols-3 px-2 py-1">
        <p>
          <strong>{t("company")}:</strong>{" "}
          {data.company?.nameEn || data.company?.name || "—"}
        </p>
        <p>
          <strong>{t("sector")}:</strong> {data.sector?.name}
        </p>
        <p>
          <strong>{t("employee")}:</strong> {data.employee?.employeeName}
        </p>
        <p>
          <strong>{t("date")}:</strong> {formatDate(data.settlement_date)}
        </p>
        <p>
          <strong>{t("status")}:</strong> {translatedValue(t, data.status)}
        </p>
        <p>
          <strong>{t("voucher")}:</strong>{" "}
          {data.suspense?.[0]?.voucher_number || "-"}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 rounded-lg border p-3 text-sm font-medium">
        <p>
          {t("advance")}: {data.advance_amount}
        </p>
        <p>
          {t("expense")}: {data.expense_total}
        </p>
        <p>
          {t("used")}: {data.used_total}
        </p>
        <p>
          {t("return")}: {data.return_amount}
        </p>
        <p>
          {t("payable")}: {data.payable_amount}
        </p>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold sm:text-base">
          {t("suspense_details")}
        </h3>

        <div className="">
          <table className="w-full border text-xs sm:text-sm">
            <thead className="bg-gray-100 dark:bg-gray-700">
              <tr>
                <th className="px-2 py-0.5">{t("date")}</th>
                <th className="px-2 py-0.5">{t("voucher")}</th>
                <th className="px-2 py-0.5">{t("purpose")}</th>
                <th className="px-2 py-0.5">{t("method")}</th>
                <th className="px-2 py-0.5">{t("amount")}</th>
                <th className="px-2 py-0.5">{t("remaining")}</th>
                <th className="px-2 py-0.5">{t("status")}</th>
              </tr>
            </thead>

            <tbody>
              {data.suspense?.length > 0 ? (
                data.suspense.map((s) => (
                  <tr key={s.id} className="border-t">
                    <td className="px-2 py-1">{formatDate(s.issue_date)}</td>
                    <td className="px-2 py-0.5">{s.voucher_number}</td>
                    <td className="px-2 py-0.5">{s.purpose}</td>
                    <td className="px-2 py-0.5 capitalize">
                      {translatedValue(t, s.payment_method)}
                    </td>
                    <td className="px-2 py-0.5">{s.advance_amount}</td>
                    <td className="px-2 py-0.5">{s.remaining_amount}</td>
                    <td className="px-2 py-0.5 capitalize">
                      {translatedValue(t, s.status)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-2 py-1 text-center text-gray-400"
                  >
                    {t("no_suspense")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <h3 className="text-sm font-semibold">{t("expense_details")}</h3>
      <table className="mb-2 w-full border">
        <thead>
          <tr>
            <th className="px-2 py-0.5">{t("date")}</th>
            <th className="px-2 py-0.5">{t("voucher")}</th>
            <th className="px-2 py-0.5">{t("amount")}</th>
          </tr>
        </thead>
        <tbody>
          {data.expense?.map((e) => (
            <tr key={e.id}>
              <td className="px-2 py-0.5">{formatDate(e.date)}</td>
              <td className="px-2 py-0.5">{e.voucher_number}</td>
              <td className="px-2 py-0.5">{e.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <PrintFooter
        className="grid-cols-3"
        title={[t("prepared_by"), t("approved_by"), t("received_by")]}
      />
    </div>
  );
};
