import { useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { handleSidebarCollapsed } from "@/store/layout";
import Select from "@/components/ui/Select";
import ReactSelect from "@/components/ui/LayeredSelect";
import Button from "@/components/ui/Button";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { TableCard, TableFooter } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import WaveLoader from "@/components/ui/WaveLoader";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import DealerClosingBalanceService from "@/services/DealerClosingBalanceService";
import DealerService from "@/services/DealerService";
import ZoneService from "@/services/ZoneService";
import BalanceView from "./BalanceView";
import {
  balanceTableColumns,
  sortFields,
  balance,
  balanceExport,
  filterBalances,
  balanceTotals,
  money,
} from "./balanceColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const initialFilters = { dealerId: "", dealerType: "", zoneId: "" };
export default function DealerClosingBalance() {
  const dispatch = useDispatch(),
    sequence = useRef(0);
  const [dealers, setDealers] = useState([]),
    [zones, setZones] = useState([]),
    [dealerOptions, setDealerOptions] = useState([]);
  const [filters, setFilters] = useState(initialFilters),
    [applied, setApplied] = useState(initialFilters);
  const [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const [balanceView, setBalanceView] = useState(""),
    [printing, setPrinting] = useState(false);
  async function load(query) {
    const request = ++sequence.current;
    setLoading(true);
    setError("");
    setPrinting(false);
    try {
      const result =
        await new DealerClosingBalanceService().getEggDealerClosingBalanceReport(
          query,
        );
      if (request !== sequence.current) return;
      setDealers(
        (result || []).map((row, index) => ({
          ...row,
          id: row.dealerId ?? index,
        })),
      );
      setApplied(query);
    } catch (err) {
      if (request === sequence.current)
        setError(
          err?.response?.data?.message ||
            "Error fetching dealer closing balance data.",
        );
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    Promise.all([
      new ZoneService().getAll(),
      new DealerService().getEggDealList(),
    ])
      .then(([zoneData, delData]) => {
        if (!active) return;
        setZones(
          zoneData.map((row) => ({ label: row.zoneName, value: row.id })),
        );
        setDealerOptions(
          delData.map((row) => ({
            label: `${row.tradeName} (${row.dealerCode})`,
            value: row.id,
          })),
        );
      })
      .catch(() => {
        if (active) toast.error("Failed to load dealer filters.");
      });
    dispatch(handleSidebarCollapsed(true));
    return () => {
      active = false;
      sequence.current++;
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);
  useEffect(() => {
    load(filters);
  }, [filters]);
  const handleFilterChange = (key, value) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const filteredDealers = useMemo(
    () => filterBalances(dealers, balanceView),
    [dealers, balanceView],
  );
  const totals = balanceTotals(filteredDealers);
  const summary = [
    { label: "Total Amount", value: money(totals.positive) },
    { label: "Total Due Amount", value: money(totals.due) },
    { label: "Net Total Amount", value: money(totals.net) },
  ];
  const sticky = "bg-amber-100 p-2 text-right font-semibold dark:bg-yellow-950";
  return (
    <div>
      <h5>Dealer Closing Balance Report</h5>
      <div className="running-filter-border my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-3">
        <div className="z-10">
          <label htmlFor="closing-dealer" className="form-label">
            Dealer
          </label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            inputId="closing-dealer"
            options={dealerOptions}
            value={
              dealerOptions.find((d) => d.value === filters.dealerId) || null
            }
            onChange={(option) =>
              handleFilterChange("dealerId", option?.value ?? "")
            }
            isClearable={true}
          />
        </div>
        <Select
          label="Dealer Type"
          value={filters.dealerType}
          onChange={(e) => handleFilterChange("dealerType", e.target.value)}
          options={[
            { label: "Regular", value: "Regular" },
            { label: "Irregular", value: "Irregular" },
            { label: "Others", value: "Others" },
          ]}
        />
        <div className="z-10">
          <label htmlFor="closing-zone" className="form-label">
            Zone
          </label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            inputId="closing-zone"
            options={zones}
            isClearable
            value={zones.find((z) => z.value === filters.zoneId)}
            onChange={(option) =>
              handleFilterChange("zoneId", option?.value ?? "")
            }
          />
        </div>
      </div>
      <div className="my-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-5">
          {[
            ["zero", "Zero"],
            ["positive", "Plus"],
            ["negative", "Minus"],
          ].map(([value, label]) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-2"
            >
              <input
                type="checkbox"
                checked={balanceView === value}
                onChange={() => {
                  setBalanceView((previous) =>
                    previous === value ? "" : value,
                  );
                }}
              />
              {label}
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <Button
            text="Reset"
            className="btn-sm bg-purple-600 text-white"
            onClick={() => {
              setFilters({ ...initialFilters });
              setBalanceView("");
            }}
          />
          <Renderer permissions={[permissions.delClosingBalance.print]}>
            <Button
              text={printing ? "Close Print" : "Print Dealer Closing Balance"}
              icon="heroicons:printer"
              className="btn-sm bg-success-600 text-white"
              disabled={loading}
              onClick={() => setPrinting((value) => !value)}
            />
          </Renderer>
        </div>
      </div>
      {error && (
        <p role="alert" className="my-3 text-danger-500">
          {error}
        </p>
      )}
      <div className="my-4 grid gap-3 sm:grid-cols-3">
        {summary.map((item, index) => (
          <div
            key={item.label}
            className={`rounded-xl border p-3 ${["border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200", "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200", "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200"][index]}`}
          >
            <p className="text-xs">{item.label}</p>
            <p className="mt-1 text-lg font-semibold">{item.value}</p>
          </div>
        ))}
      </div>
      {printing ? (
        <Renderer permissions={[permissions.delClosingBalance.print]}>
          <Suspense
            fallback={<WaveLoader label="Preparing closing balances print" />}
          >
            <TablePdfViewer
              title="Dealer Closing Balance Report"
              filename="dealer-closing-balances.pdf"
              data={filteredDealers}
              columns={balanceTableColumns}
              summarySections={[
                { title: "Summary", inline: true, fields: summary },
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: [
                    {
                      label: "Dealer",
                      value:
                        dealerOptions.find(
                          (item) => item.value === applied.dealerId,
                        )?.label || "All",
                    },
                    {
                      label: "Dealer Type",
                      value: applied.dealerType || "All",
                    },
                    {
                      label: "Zone",
                      value:
                        zones.find((item) => item.value === applied.zoneId)
                          ?.label || "All",
                    },
                    { label: "Balance", value: balanceView || "All" },
                  ],
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          title="Dealer Closing Balances"
          loading={loading}
          loadingLabel="Updating dealer closing balances"
          onReload={() => load(applied)}
          compactHeaderActions
          headerActions={<ExportCSV data={balanceExport(filteredDealers)} />}
        >
          <GroupedRecordsTable
            data={filteredDealers}
            schema={balanceTableColumns}
            sortFields={sortFields}
            totalKey="current_balance"
            totalValue={balance}
            formatMoney={money}
            showStatus={false}
            actionCell={BalanceView}
            sortId="dealer-closing-sort"
            emptyMessage="No dealers found."
            renderFooter={(columns) => (
              <TableFooter className="sticky bottom-0 z-20 bg-amber-100 dark:bg-yellow-950">
                <tr>
                  <td colSpan={columns.length - 1} className={sticky}>
                    Total
                  </td>
                  <td className={sticky}>{money(totals.net)}</td>
                </tr>
              </TableFooter>
            )}
          />
        </TableCard>
      )}
    </div>
  );
}
