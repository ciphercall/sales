import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import WaveLoader from "@/components/ui/WaveLoader";
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from "react";
import ReactSelect from "@/components/ui/LayeredSelect";
import Flatpickr from "react-flatpickr";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import Button from "@/components/ui/Button";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { TableCard } from "@/components/table";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import CompanyLedgerService from "@/services/CompanyLedgerService";
import CompanyService from "@/services/CompanyService";
import CompanyLedgerTable from "./CompanyLedgerTable";
import {
  prepareLedger,
  ledgerColumns,
  money,
  openingRow,
} from "./ledgerHelpers";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const initialLedger = { previousBalance: 0, reportData: [] };
const formatDate = (value) => {
  const item = Array.isArray(value) ? value[0] : value;
  return item && dayjs(item).isValid() ? dayjs(item).format("YYYY-MM-DD") : "";
};
export default function CompanyLedgerIndex() {
  const [ledgerData, setLedgerData] = useState(initialLedger);
  const [companies, setCompanies] = useState([]);
  const [company, setCompany] = useState(null);
  const [fromDate, setStart] = useState(null),
    [toDate, setEnd] = useState(dayjs().toDate());
  const [loading, setLoading] = useState(false),
    [error, setError] = useState(null);
  const [applied, setApplied] = useState(null),
    [printPreview, setPrintPreview] = useState(false);
  const requestSequence = useRef(0);
  const dispatch = useDispatch();
  const ledger = useMemo(() => prepareLedger(ledgerData), [ledgerData]);
  const printData = useMemo(
    () => [openingRow(ledger.previousBalance), ...ledger.rows],
    [ledger],
  );
  useEffect(() => {
    let active = true;
    new CompanyService()
      .getAll()
      .then((comData) => {
        if (active)
          setCompanies(
            comData.map((item) => ({ label: item.nameEn, value: item.id })),
          );
      })
      .catch(() => {
        if (active) toast.error("Failed to load companies.");
      });
    dispatch(handleSidebarCollapsed(true));
    return () => {
      active = false;
      requestSequence.current += 1;
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);
  async function getData(companyId, selectedFromDate, selectedToDate) {
    const payload = {
      companyId: companyId || null,
      fromDate: formatDate(selectedFromDate),
      toDate: formatDate(selectedToDate),
    };
    if (
      payload.fromDate &&
      payload.toDate &&
      payload.fromDate > payload.toDate
    ) {
      toast.error("From date must be before to date.");
      return;
    }
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError(null);
    try {
      const data =
        await new CompanyLedgerService().companyWiseDealerLedgerReport(payload);
      if (requestId !== requestSequence.current) return;
      setLedgerData({
        previousBalance: data?.previousBalance ?? 0,
        reportData: Array.isArray(data?.reportData) ? data.reportData : [],
      });
      setApplied({
        ...payload,
        companyName:
          companies.find((item) => item.value === companyId)?.label || "All",
      });
      setPrintPreview(false);
    } catch {
      if (requestId === requestSequence.current)
        setError("Failed to load ledger data. Please try again.");
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }
  const reload = () =>
    applied
      ? getData(applied.companyId, applied.fromDate, applied.toDate)
      : getData(company?.value, fromDate, toDate);
  const reset = () => {
    requestSequence.current += 1;
    setCompany(null);
    setStart(null);
    setEnd(dayjs().toDate());
    setLedgerData(initialLedger);
    setApplied(null);
    setPrintPreview(false);
    setError(null);
    setLoading(false);
  };
  const summaryFields = [
    { label: "Previous Balance", value: money(ledger.previousBalance) },
    { label: "Total Debit", value: money(ledger.totalDebit) },
    { label: "Total Credit", value: money(ledger.totalCredit) },
    { label: "Closing Balance", value: money(ledger.closingBalance) },
  ];
  return (
    <div>
      <h4>Company Ledger</h4>
      <SearchFilterCard className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
        <div>
          <label htmlFor="company-ledger-company" className="form-label">
            Select Company
          </label>
          <ReactSelect
            inputId="company-ledger-company"
            className="react-select"
            classNamePrefix="select"
            value={company}
            options={companies}
            onChange={setCompany}
            isClearable
          />
        </div>
        <div>
          <label htmlFor="company-ledger-from" className="form-label">
            From Date
          </label>
          <Flatpickr
            id="company-ledger-from"
            value={fromDate}
            className="form-control py-2"
            onChange={(dates) => setStart(dates[0] || null)}
          />
        </div>
        <div>
          <label htmlFor="company-ledger-to" className="form-label">
            To Date
          </label>
          <Flatpickr
            id="company-ledger-to"
            value={toDate}
            className="form-control py-2"
            onChange={(dates) => setEnd(dates[0] || null)}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 md:col-span-3">
          <div className="flex items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
              isLoading={loading}
              disabled={loading}
              onClick={() => getData(company?.value, fromDate, toDate)}
            >
              Load Data
            </Button>
            <Button
              text="Reset"
              icon="heroicons:arrow-path"
              className={`btn-sm ${secondaryFilterButtonClass}`}
              onClick={reset}
            />
          </div>
          <Renderer permissions={[permissions.comLedger.print]}>
            <Button
              text={printPreview ? "Close Print" : "Print Company Ledger"}
              icon={printPreview ? "heroicons:x-mark" : "heroicons:printer"}
              className={`btn-sm ${printPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
              disabled={loading || !applied}
              onClick={() => setPrintPreview((value) => !value)}
            />
          </Renderer>
        </div>
      </SearchFilterCard>
      {error && (
        <p role="alert" className="my-3 text-red-500">
          {error}
        </p>
      )}
      {!printPreview && (
        <div className="my-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summaryFields.map((field, index) => (
            <div
              key={field.label}
              className={`rounded-xl border border-slate-200/60 bg-gradient-to-br p-4 text-slate-800 dark:border-slate-700/60 dark:text-slate-100 ${["from-blue-50 to-indigo-100 dark:from-blue-950/50 dark:to-indigo-900/30", "from-violet-50 to-purple-100 dark:from-violet-950/50 dark:to-purple-900/30", "from-amber-50 to-orange-100 dark:from-amber-950/50 dark:to-orange-900/30", "from-teal-50 to-emerald-100 dark:from-teal-950/50 dark:to-emerald-900/30"][index]}`}
            >
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {field.label}
              </p>
              <p className="mt-1 text-xl font-semibold">{field.value}</p>
            </div>
          ))}
        </div>
      )}
      {printPreview ? (
        <Renderer permissions={[permissions.comLedger.print]}>
          <Suspense
            fallback={
              <div className="flex justify-center p-4">
                <WaveLoader label="Loading print preview" />
              </div>
            }
          >
            <TablePdfViewer
              title="Company Ledger"
              filename="company-ledger.pdf"
              data={printData}
              columns={ledgerColumns}
              summarySections={[
                { title: "Report", inline: true, fields: summaryFields },
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: [
                    { label: "Company", value: applied?.companyName },
                    { label: "From Date", value: applied?.fromDate || "All" },
                    { label: "To Date", value: applied?.toDate || "All" },
                  ],
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          loading={loading}
          loadingLabel="Updating company ledger"
          title="Company Ledger Transactions"
          compactHeaderActions
          onReload={reload}
          headerActions={
            <ExportCSV
              data={ledger.rows.map((row) => ({
                SN: row.serial,
                ID: row.chartOfHeadId,
                Company: row.nameEn,
                Name: row.name,
                "Voucher No": row.voucherNo,
                "Voucher Type": row.voucherType,
                "Voucher Date": row.voucherDate,
                Debit: row.debit,
                Credit: row.credit,
                "Opening Balance": row.openingBalance,
                Balance: row.balance,
                Note: row.note,
              }))}
            />
          }
        >
          <CompanyLedgerTable ledger={ledger} />
        </TableCard>
      )}
    </div>
  );
}
