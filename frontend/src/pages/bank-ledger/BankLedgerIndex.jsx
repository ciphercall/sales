import "./BankLedgerAppearance.css";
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
import AccountLedgerNameService from "@/services/AccountLedgerNameService";
import BankLedgerService from "@/services/BankLedgerService";
import CompanyService from "@/services/CompanyService";
import BankLedgerTable from "./BankLedgerTable";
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
export default function BankLedgerIndex() {
  const [ledgerData, setLedgerData] = useState(initialLedger);
  const [heads, setHeads] = useState([]),
    [companies, setCompanies] = useState([]);
  const [head, setHead] = useState(null),
    [company, setCompany] = useState(null);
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
    Promise.all([
      new AccountLedgerNameService().getAll(),
      new CompanyService().getAll(),
    ])
      .then(([headData, comData]) => {
        if (!active) return;
        setHeads(
          headData
            .filter((item) => item.partyType === "B")
            .map((item) => ({ label: item.name, value: item.id })),
        );
        setCompanies(
          comData.map((item) => ({ label: item.nameEn, value: item.id })),
        );
      })
      .catch(() => {
        if (active) toast.error("Failed to load ledger filters.");
      });
    dispatch(handleSidebarCollapsed(true));
    return () => {
      active = false;
      requestSequence.current += 1;
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);
  async function getData(
    selectedHeadId,
    companyId,
    selectedFromDate,
    selectedToDate,
  ) {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError(null);
    const payload = {
      chartOfHeadId: selectedHeadId || null,
      companyId: companyId || null,
      fromDate: formatDate(selectedFromDate),
      toDate: formatDate(selectedToDate),
    };
    try {
      const data = await new BankLedgerService().bankLedgerReport(payload);
      if (requestId !== requestSequence.current) return;
      setLedgerData({
        previousBalance: data?.previousBalance ?? 0,
        reportData: Array.isArray(data?.reportData) ? data.reportData : [],
      });
      setApplied({
        ...payload,
        headName:
          heads.find((item) => item.value === selectedHeadId)?.label || "All",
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
      ? getData(
          applied.chartOfHeadId,
          applied.companyId,
          applied.fromDate,
          applied.toDate,
        )
      : getData(head?.value, company?.value, fromDate, toDate);
  const reset = () => {
    requestSequence.current += 1;
    setHead(null);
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
    <div className="bank-ledger-page payment-receive-page">
      <h4>Bank Ledger</h4>
      <SearchFilterCard className="bank-ledger-filters my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div>
          <label htmlFor="bank-ledger-head" className="form-label">
            Select Chart Of Head
          </label>
          <ReactSelect
            inputId="bank-ledger-head"
            className="react-select"
            classNamePrefix="select"
            value={head}
            options={heads}
            onChange={setHead}
            isClearable
          />
        </div>
        <div>
          <label htmlFor="bank-ledger-company" className="form-label">
            Select Company
          </label>
          <ReactSelect
            inputId="bank-ledger-company"
            className="react-select"
            classNamePrefix="select"
            value={company}
            options={companies}
            onChange={setCompany}
            isClearable
          />
        </div>
        <div>
          <label htmlFor="bank-ledger-from" className="form-label">
            From Date
          </label>
          <Flatpickr
            id="bank-ledger-from"
            value={fromDate}
            className="form-control py-2"
            onChange={(dates) => setStart(dates[0] || null)}
          />
        </div>
        <div>
          <label htmlFor="bank-ledger-to" className="form-label">
            To Date
          </label>
          <Flatpickr
            id="bank-ledger-to"
            value={toDate}
            className="form-control py-2"
            onChange={(dates) => setEnd(dates[0] || null)}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 md:col-span-4">
          <div className="flex items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
              isLoading={loading}
              disabled={loading}
              onClick={() =>
                getData(head?.value, company?.value, fromDate, toDate)
              }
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
          <Renderer permissions={[permissions.bankLedger.print]}>
            <Button
              text={printPreview ? "Close Print" : "Print Bank Ledger"}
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
        <Renderer permissions={[permissions.bankLedger.print]}>
          <Suspense
            fallback={
              <div className="flex justify-center p-4">
                <WaveLoader label="Loading print preview" />
              </div>
            }
          >
            <TablePdfViewer
              title="Bank Ledger"
              filename="bank-ledger.pdf"
              data={printData}
              columns={ledgerColumns}
              summarySections={[
                { title: "Report", inline: true, fields: summaryFields },
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: [
                    { label: "Chart Of Head", value: applied?.headName },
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
          className="bank-ledger-results"
          loading={loading}
          title="Bank Ledger Transactions"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={ledger.rows} />}
        >
          <BankLedgerTable ledger={ledger} />
        </TableCard>
      )}
    </div>
  );
}
