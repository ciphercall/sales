import "@/pages/bank-ledger/BankLedgerAppearance.css";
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
import DealerLedgerService from "@/services/DealerLedgerService";
import BankLedgerTable from "@/pages/bank-ledger/BankLedgerTable";
import ChartLedgerView from "./ChartLedgerView";
import { chartColumns } from "./chartColumns";
import {
  prepareLedger,
  money,
  openingRow,
} from "@/pages/bank-ledger/ledgerHelpers";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const initialLedger = { previousBalance: 0, reportData: [] };
const formatDate = (value) => {
  const item = Array.isArray(value) ? value[0] : value;
  return item && dayjs(item).isValid() ? dayjs(item).format("YYYY-MM-DD") : "";
};
export default function AllChartHeadLedgerIndex() {
  const [ledgerData, setLedgerData] = useState(initialLedger);
  const [heads, setHeads] = useState([]);
  const [head, setHead] = useState(null);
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
    new AccountLedgerNameService()
      .getAll()
      .then((headData) => {
        if (active)
          setHeads(
            headData.map((item) => ({ label: item.name, value: item.id })),
          );
      })
      .catch(() => {
        if (active) toast.error("Failed to load chart of heads.");
      });
    dispatch(handleSidebarCollapsed(true));
    return () => {
      active = false;
      requestSequence.current += 1;
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);
  async function getData(selectedHeadId, selectedFromDate, selectedToDate) {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError(null);
    const payload = {
      chartOfHeadId: selectedHeadId || null,
      fromDate: formatDate(selectedFromDate),
      toDate: formatDate(selectedToDate),
    };
    try {
      const data = await new DealerLedgerService().chartOfHeadLedgerReport(
        payload,
      );
      if (requestId !== requestSequence.current) return;
      setLedgerData({
        previousBalance: data?.previousBalance ?? 0,
        reportData: Array.isArray(data?.reportData) ? data.reportData : [],
      });
      setApplied({
        ...payload,
        headName:
          heads.find((item) => item.value === selectedHeadId)?.label || "All",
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
      ? getData(applied.chartOfHeadId, applied.fromDate, applied.toDate)
      : getData(head?.value, fromDate, toDate);
  const reset = () => {
    requestSequence.current += 1;
    setHead(null);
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
      <h4>Chart Of Head Ledger</h4>
      <SearchFilterCard className="bank-ledger-filters my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
        <div>
          <label htmlFor="chart-ledger-head" className="form-label">
            Select Chart Of Head
          </label>
          <ReactSelect
            inputId="chart-ledger-head"
            className="react-select"
            classNamePrefix="select"
            value={head}
            options={heads}
            onChange={setHead}
            isClearable
          />
        </div>
        <div>
          <label htmlFor="chart-ledger-from" className="form-label">
            From Date
          </label>
          <Flatpickr
            id="chart-ledger-from"
            value={fromDate}
            className="form-control py-2"
            onChange={(dates) => setStart(dates[0] || null)}
          />
        </div>
        <div>
          <label htmlFor="chart-ledger-to" className="form-label">
            To Date
          </label>
          <Flatpickr
            id="chart-ledger-to"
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
              onClick={() => getData(head?.value, fromDate, toDate)}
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
          <Renderer permissions={[permissions.chartLedger.print]}>
            <Button
              text={printPreview ? "Close Print" : "Print Chart Of Head Ledger"}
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
      {printPreview ? (
        <Renderer permissions={[permissions.chartLedger.print]}>
          <Suspense
            fallback={
              <div className="flex justify-center p-4">
                <WaveLoader label="Loading print preview" />
              </div>
            }
          >
            <TablePdfViewer
              title="Chart Of Head Ledger"
              filename="chart-of-head-ledger.pdf"
              data={printData}
              columns={chartColumns}
              summarySections={[
                { title: "Report", inline: true, fields: summaryFields },
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: [
                    { label: "Chart Of Head", value: applied?.headName },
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
          title="Chart Of Head Ledger Transactions"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={ledger.rows} />}
        >
          <BankLedgerTable
            ledger={ledger}
            schema={chartColumns}
            viewCell={ChartLedgerView}
            bfColumnKey="party"
            toolbarActions={
              <div className="flex flex-wrap gap-2">
                {summaryFields.map((field, index) => (
                  <span
                    key={field.label}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${["bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200", "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200", "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200", "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"][index]}`}
                  >
                    {field.label}:{" "}
                    <strong className="tabular-nums">{field.value}</strong>
                  </span>
                ))}
              </div>
            }
          />
        </TableCard>
      )}
    </div>
  );
}
