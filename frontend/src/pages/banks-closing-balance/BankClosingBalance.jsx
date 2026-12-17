import WaveLoader from "@/components/ui/WaveLoader";
import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import ReactSelect from "@/components/ui/LayeredSelect";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import Button from "@/components/ui/Button";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  filterToolbarClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import { TableCard, TableFooter } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import BankClosingBalanceService from "@/services/BankClosingBalanceService";
import CompanyService from "@/services/CompanyService";
import BankListService from "@/services/BankListService";
import ClosingView from "./ClosingView";
import {
  closingColumns,
  closingPrintColumns,
  closingSortFields,
  balance,
  money,
  totals,
} from "./closingHelpers";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const initialFilters = { shortName: "", companyId: "", bankaAccountType: "" };
const accTypeOptions = [
  "Cash",
  "Savings Account",
  "Current Account",
  "Loan Account",
].map((value) => ({ label: value, value }));
export default function BankClosingBalance() {
  const dispatch = useDispatch();
  const [banklists, setBankLists] = useState([]),
    [companies, setCompanies] = useState([]),
    [bankOptions, setBankOptions] = useState([]);
  const [filters, setFilters] = useState(initialFilters),
    [applied, setApplied] = useState(initialFilters);
  const [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const [reload, setReload] = useState(0),
    [printPreview, setPrintPreview] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([
      new CompanyService().getAll(),
      new BankListService().getBankList(),
    ])
      .then(([companies, banks]) => {
        if (!active) return;
        setCompanies(
          companies.map((item) => ({ label: item.nameEn, value: item.id })),
        );
        setBankOptions(
          banks.map((item) => ({
            label: item.shortName,
            value: item.shortName,
          })),
        );
      })
      .catch(() => {
        if (active) toast.error("Failed to load bank filters.");
      });
    dispatch(handleSidebarCollapsed(true));
    return () => {
      active = false;
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setPrintPreview(false);
    new BankClosingBalanceService()
      .getBankClosingBalanceReport(filters)
      .then((data) => {
        if (active) {
          setBankLists(
            (Array.isArray(data) ? data : []).map((row) => ({
              ...row,
              id: row.bankListId,
            })),
          );
          setApplied(filters);
        }
      })
      .catch(() => {
        if (active) setError("Error fetching bank closing balance data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, reload]);
  const handleFilterChange = (name, value) =>
    setFilters((previous) => ({ ...previous, [name]: value }));
  const summary = useMemo(() => totals(banklists), [banklists]);
  const summaryFields = [
    { label: "Total Amount", value: money(summary.positive) },
    { label: "Total Due Amount", value: money(summary.due) },
    { label: "Net Balance", value: money(summary.net) },
  ];
  const sticky =
    "sticky bottom-0 z-10 bg-amber-100 p-2 font-semibold dark:bg-yellow-950";
  return (
    <div>
      <SearchFilterCard
        title="Bank Closing Balance Report"
        className="my-4 grid grid-cols-1 gap-x-4 gap-y-3 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div className="z-10">
          <label className="form-label">Bank</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={bankOptions}
            value={
              bankOptions.find((d) => d.value === filters.shortName) || null
            }
            onChange={(option) =>
              handleFilterChange("shortName", option?.value ?? "")
            }
            isClearable={true}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Company</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={companies}
            value={companies.find((c) => c.value === filters.companyId) || null}
            onChange={(option) =>
              handleFilterChange("companyId", option?.value ?? "")
            }
            isClearable
          />
        </div>
        <div className="z-10">
          <label className="form-label">Account Type</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={accTypeOptions}
            value={
              accTypeOptions.find(
                (o) => o.value === filters.bankaAccountType,
              ) || null
            }
            onChange={(opt) =>
              handleFilterChange("bankaAccountType", opt?.value ?? "")
            }
            isClearable
            placeholder="Select Option"
          />
        </div>
        <div className={filterToolbarClass}>
          <div className="flex gap-2">
            <Button
              text="Refresh"
              icon="heroicons:arrow-path"
              className={`btn-sm ${searchButtonClass}`}
              onClick={() => setReload((value) => value + 1)}
              disabled={loading}
            />
            <Button
              text="Reset"
              className={`btn-sm ${secondaryFilterButtonClass}`}
              onClick={() => setFilters({ ...initialFilters })}
            />
          </div>
          <Button
            text={printPreview ? "Close Print" : "Print Bank Closing Balance"}
            icon={printPreview ? "heroicons:x-mark" : "heroicons:printer"}
            className={`btn-sm ${printPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
            disabled={loading}
            onClick={() => setPrintPreview((value) => !value)}
          />
        </div>
      </SearchFilterCard>
      {error && (
        <p role="alert" className="my-3 text-red-500">
          {error}
        </p>
      )}
      {printPreview ? (
        <Suspense
          fallback={
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading print preview" />
            </div>
          }
        >
          <TablePdfViewer
            title="Bank Closing Balance Report"
            filename="bank-closing-balance.pdf"
            data={banklists}
            columns={closingPrintColumns}
            summarySections={[
              { title: "Report", inline: true, fields: summaryFields },
              {
                title: "Applied Filters",
                inline: true,
                fields: [
                  { label: "Bank", value: applied.shortName || "All" },
                  {
                    label: "Company",
                    value:
                      companies.find((item) => item.value === applied.companyId)
                        ?.label || "All",
                  },
                  {
                    label: "Account Type",
                    value: applied.bankaAccountType || "All",
                  },
                ],
              },
            ]}
          />
        </Suspense>
      ) : (
        <TableCard
          loading={loading}
          title="Bank Closing Balances"
          compactHeaderActions
          onReload={() => setReload((value) => value + 1)}
          headerActions={<ExportCSV data={banklists} />}
        >
          <GroupedRecordsTable
            data={banklists}
            schema={closingColumns}
            sortFields={closingSortFields}
            totalValue={balance}
            totalKey="balance"
            formatMoney={money}
            showStatus={false}
            actionCell={ClosingView}
            emptyMessage="No banks found."
            sortId="bank-closing-sort"
            toolbarActions={
              <div className="flex flex-wrap items-center gap-2">
                {summaryFields.map((field, index) => (
                  <span
                    key={field.label}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${["bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200", "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200", "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"][index]}`}
                  >
                    {field.label}:{" "}
                    <strong className="tabular-nums">{field.value}</strong>
                  </span>
                ))}
              </div>
            }
            renderFooter={(columns) => (
              <TableFooter>
                <tr>
                  <td
                    colSpan={columns.length - 1}
                    className={`${sticky} text-right`}
                  >
                    <div>Total Amount</div>
                    <div className="mt-1">Total Due Amount</div>
                  </td>
                  <td className={`${sticky} text-right tabular-nums`}>
                    <div>{money(summary.positive)}</div>
                    <div className="mt-1 text-red-600 dark:text-red-400">
                      {money(summary.due)}
                    </div>
                  </td>
                </tr>
              </TableFooter>
            )}
          />
        </TableCard>
      )}
    </div>
  );
}
