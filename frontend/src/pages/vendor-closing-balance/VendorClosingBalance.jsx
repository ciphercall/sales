import WaveLoader from "@/components/ui/WaveLoader";
import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
  lazy,
  Suspense,
} from "react";
import { toast } from "react-toastify";
import ReactSelect from "@/components/ui/LayeredSelect";
import { useDispatch } from "react-redux";

import Button from "@/components/ui/Button";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  filterToolbarClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import Icon from "@/components/ui/Icon";
import CompanyService from "@/services/CompanyService";
import ScmVendorService from "@/services/ScmVendorService";
import { handleSidebarCollapsed } from "@/store/layout";

import { TableCard, TableFooter } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import VendorBalanceView from "./VendorBalanceView";
import { vendorColumns, vendorSortFields, balance } from "./vendorColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

const VENDOR_TYPE_OPTIONS = [
  {
    label: "Local",
    value: "local",
  },
  {
    label: "Fixed",
    value: "fixed",
  },
  {
    label: "Foreign",
    value: "foreign",
  },
];

const EMPTY_SUMMARY = {
  totalVendors: 0,
  zeroBalanceVendors: 0,
  plusBalanceVendors: 0,
  minusBalanceVendors: 0,
  totalOpeningBalance: 0,
  totalDebit: 0,
  totalCredit: 0,
  totalClosingBalance: 0,
};

const VendorClosingBalance = () => {
  const dispatch = useDispatch();
  const requestSequence = useRef(0);
  const [printPreview, setPrintPreview] = useState(false);
  const [showTotals, setShowTotals] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState({});
  const [reload, setReload] = useState(0);

  const [companies, setCompanies] = useState([]);

  const [vendorOptions, setVendorOptions] = useState([]);

  const [reportData, setReportData] = useState([]);

  const [summary, setSummary] = useState(EMPTY_SUMMARY);

  const [loading, setLoading] = useState(false);

  const [supplementLoading, setSupplementLoading] = useState(false);

  /*
   * All filters optional
   */
  const [filters, setFilters] = useState({
    companyId: "",
    ledgerId: "",
    vendorType: "",
  });

  /*
   * "" = all
   * zero = zero balance
   * plus = positive balance
   * minus = negative balance
   */
  const [balanceView, setBalanceView] = useState("");

  /*
   * Safe number conversion
   */
  const toNumber = (value) => {
    const number = Number(String(value ?? 0).replace(/,/g, ""));

    return Number.isFinite(number) ? number : 0;
  };

  /*
   * Amount formatting
   */
  const formatAmount = (value) =>
    toNumber(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  /*
   * Company ও Vendor dropdown data load
   */
  const getSupplements = async () => {
    setSupplementLoading(true);

    try {
      const [companyData, vendorData] = await Promise.all([
        new CompanyService().getAll(),

        new ScmVendorService().getAll2(),
      ]);

      /*
       * Company options
       */
      const companyOptions = (
        Array.isArray(companyData) ? companyData : []
      ).map((company) => ({
        label: company?.nameEn || company?.name || `Company #${company?.id}`,

        value: Number(company?.id),
      }));

      /*
       * Vendor options
       */
      const vendors = (Array.isArray(vendorData) ? vendorData : [])
        .filter((vendor) => {
          const status = String(vendor?.status || "active").toLowerCase();

          return status === "active" && Boolean(vendor?.ledgerId);
        })
        .map((vendor) => {
          const vendorCode = vendor?.vendor_code || vendor?.ledgerCode || "N/A";

          const vendorName =
            vendor?.legal_name ||
            vendor?.display_name ||
            vendor?.ledgerName ||
            "N/A";

          const phone = vendor?.phone || "No Phone";

          return {
            /*
             * AccountLedgerName ID
             */
            value: Number(vendor?.ledgerId),

            label: `${vendorName} (${vendorCode}) - ${phone}`,

            ledgerId: Number(vendor?.ledgerId),

            vendorId: Number(vendor?.vendorId || vendor?.id || 0),

            vendorName,
            vendorCode,
            phone,

            companyId: Number(vendor?.companyId || 0),

            companyName: vendor?.companyName || "N/A",

            vendorType: String(
              vendor?.vendor_category || vendor?.vendorType || "local",
            ).toLowerCase(),

            vendorBusinessType: vendor?.vendor_type || null,

            originalData: vendor,
          };
        });

      setCompanies(companyOptions);
      setVendorOptions(vendors);
    } catch (error) {
      console.error(
        "Supplement loading error:",
        error?.response?.data || error,
      );

      setCompanies([]);
      setVendorOptions([]);

      toast.error(
        error?.response?.data?.message ||
          "Failed to load Companies and Vendors.",
      );
    } finally {
      setSupplementLoading(false);
    }
  };

  /*
   * Closing Balance Report load
   */
  const fetchVendorClosingBalance = async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setPrintPreview(false);

    try {
      const response = await new ScmVendorService().vendorClosingBalanceReport({
        companyId: filters.companyId || undefined,

        ledgerId: filters.ledgerId || undefined,

        vendorType: filters.vendorType || undefined,

        balanceType: balanceView || "all",
      });

      if (requestId !== requestSequence.current) return;
      setReportData(
        (Array.isArray(response?.reportData) ? response.reportData : []).map(
          (row, index) => ({ ...row, id: row.ledgerId ?? index }),
        ),
      );
      setAppliedFilters({
        companyId: filters.companyId,
        ledgerId: filters.ledgerId,
        vendorType: filters.vendorType,
        balanceType: balanceView || "all",
      });

      setSummary({
        ...EMPTY_SUMMARY,
        ...(response?.summary || {}),
      });
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error(
        "Vendor Closing Balance Error:",
        error?.response?.data || error,
      );

      setReportData([]);
      setSummary(EMPTY_SUMMARY);

      toast.error(
        error?.response?.data?.message ||
          "Failed to load Vendor Closing Balance Report.",
      );
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  };

  /*
   * Initial load
   */
  useEffect(() => {
    getSupplements();

    dispatch(handleSidebarCollapsed(true));

    return () => {
      requestSequence.current += 1;
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  useEffect(() => {
    fetchVendorClosingBalance();
  }, [
    filters.companyId,
    filters.ledgerId,
    filters.vendorType,
    balanceView,
    reload,
  ]);

  const filteredVendorOptions = useMemo(() => {
    let result = [...vendorOptions];

    /*
     * IMPORTANT:
     * Vendor company-wise নয়।
     *
     * Company শুধু backend-এর
     * transactions.companyId filter করবে।
     */

    if (filters.vendorType) {
      result = result.filter(
        (vendor) =>
          String(vendor?.vendorType || "").toLowerCase() ===
          String(filters.vendorType).toLowerCase(),
      );
    }

    return result;
  }, [vendorOptions, filters.vendorType]);
  /*
   * General filter change
   */
  const handleFilterChange = (name, value) => {
    setFilters((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      };

      if (name === "vendorType") {
        updated.ledgerId = "";
      }

      return updated;
    });
  };

  /*
   * Zero / Plus / Minus toggle
   */
  const handleBalanceToggle = (mode) => {
    setBalanceView((previous) => (previous === mode ? "" : mode));
  };

  /*
   * Selected options
   */
  const selectedCompany =
    companies.find(
      (company) => Number(company.value) === Number(filters.companyId),
    ) || null;

  const selectedVendorType =
    VENDOR_TYPE_OPTIONS.find((type) => type.value === filters.vendorType) ||
    null;

  const selectedVendor =
    vendorOptions.find(
      (vendor) => Number(vendor.value) === Number(filters.ledgerId),
    ) || null;

  /*
   * Frontend totals
   */
  const totalPayableAmount = reportData
    .filter((vendor) => toNumber(vendor?.closingBalance) > 0)
    .reduce((total, vendor) => total + toNumber(vendor?.closingBalance), 0);

  const totalAdvanceAmount = reportData
    .filter((vendor) => toNumber(vendor?.closingBalance) < 0)
    .reduce(
      (total, vendor) => total + Math.abs(toNumber(vendor?.closingBalance)),
      0,
    );

  const netClosingBalance = reportData.reduce(
    (total, vendor) => total + toNumber(vendor?.closingBalance),
    0,
  );

  const countFields = [
    { label: "Total Vendors", value: summary.totalVendors },
    { label: "Zero Balance", value: summary.zeroBalanceVendors },
    { label: "Plus Balance", value: summary.plusBalanceVendors },
    { label: "Minus Balance", value: summary.minusBalanceVendors },
  ];
  const amountFields = [
    { label: "Total Payable Amount", value: formatAmount(totalPayableAmount) },
    { label: "Total Advance Amount", value: formatAmount(totalAdvanceAmount) },
    { label: "Net Closing Balance", value: formatAmount(netClosingBalance) },
  ];
  const sticky = "bg-amber-100 p-2 text-right font-semibold dark:bg-yellow-950";
  return (
    <div>
      <SearchFilterCard
        title="Vendor Closing Balance Report"
        className="my-4 grid grid-cols-1 gap-x-4 gap-y-3 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {/* Company Filter */}

        <div className="z-20">
          <label className="form-label">Company</label>

          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={companies}
            value={selectedCompany}
            onChange={(option) =>
              handleFilterChange("companyId", option?.value ?? "")
            }
            isClearable
            isSearchable
            isLoading={supplementLoading}
            placeholder="All Companies"
          />
        </div>

        {/* Vendor Filter */}

        <div className="z-20">
          <label className="form-label">Vendor</label>

          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={filteredVendorOptions}
            value={selectedVendor}
            onChange={(option) =>
              handleFilterChange("ledgerId", option?.value ?? "")
            }
            isClearable
            isSearchable
            isLoading={supplementLoading}
            placeholder="All Vendors"
            noOptionsMessage={() =>
              supplementLoading ? "Loading Vendors..." : "No Vendor Found"
            }
          />
        </div>

        {/* Vendor Type Filter */}

        <div className="z-20">
          <label className="form-label">Vendor Type</label>

          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={VENDOR_TYPE_OPTIONS}
            value={selectedVendorType}
            onChange={(option) =>
              handleFilterChange("vendorType", option?.value ?? "")
            }
            isClearable
            placeholder="All Vendor Types"
          />
        </div>
        <div className={filterToolbarClass}>
          <div className="flex gap-2">
            <Button
              text="Refresh"
              icon="heroicons:arrow-path"
              className={`btn-sm ${searchButtonClass}`}
              disabled={loading}
              onClick={() => setReload((value) => value + 1)}
            />
            <Button
              text="Reset"
              className={`btn-sm ${secondaryFilterButtonClass}`}
              onClick={() => {
                setFilters({ companyId: "", ledgerId: "", vendorType: "" });
                setBalanceView("");
              }}
            />
          </div>
          <Button
            text={printPreview ? "Close Print" : "Print Vendor Closing Balance"}
            icon={printPreview ? "heroicons:x-mark" : "heroicons:printer"}
            className={`btn-sm ${printPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
            disabled={loading}
            onClick={() => setPrintPreview((value) => !value)}
          />
        </div>
      </SearchFilterCard>

      {/* Balance Filters */}

      <div className="my-3 flex flex-wrap items-center gap-6">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={balanceView === "zero"}
            onChange={() => handleBalanceToggle("zero")}
          />

          <span>Zero</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={balanceView === "plus"}
            onChange={() => handleBalanceToggle("plus")}
          />

          <span>Plus</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={balanceView === "minus"}
            onChange={() => handleBalanceToggle("minus")}
          />

          <span>Minus</span>
        </label>
      </div>

      {printPreview ? (
        <Suspense
          fallback={
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading print preview" />
            </div>
          }
        >
          <TablePdfViewer
            title="Vendor Closing Balance Report"
            filename="vendor-closing-balance.pdf"
            data={reportData}
            columns={vendorColumns}
            summarySections={[
              {
                title: "Report",
                inline: true,
                fields: [...countFields, ...amountFields],
              },
              {
                title: "Applied Filters",
                inline: true,
                fields: [
                  {
                    label: "Company",
                    value:
                      companies.find(
                        (item) =>
                          Number(item.value) ===
                          Number(appliedFilters.companyId),
                      )?.label || "All",
                  },
                  {
                    label: "Vendor",
                    value:
                      vendorOptions.find(
                        (item) =>
                          Number(item.value) ===
                          Number(appliedFilters.ledgerId),
                      )?.label || "All",
                  },
                  {
                    label: "Vendor Type",
                    value: appliedFilters.vendorType || "All",
                  },
                  {
                    label: "Balance Type",
                    value: appliedFilters.balanceType || "all",
                  },
                ],
              },
            ]}
          />
        </Suspense>
      ) : (
        <TableCard
          loading={loading}
          title="Vendor Closing Balances"
          compactHeaderActions
          onReload={() => setReload((value) => value + 1)}
          headerActions={<ExportCSV data={reportData} />}
        >
          <GroupedRecordsTable
            data={reportData}
            schema={vendorColumns}
            sortFields={vendorSortFields}
            totalValue={balance}
            totalKey="closingBalance"
            formatMoney={formatAmount}
            showStatus={false}
            actionCell={VendorBalanceView}
            emptyMessage="No Vendor Closing Balance found."
            sortId="vendor-closing-sort"
            toolbarActions={
              <div className="flex flex-wrap gap-2">
                {[...countFields, ...amountFields].map((field, index) => (
                  <span
                    key={field.label}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${["bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200", "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200", "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"][index % 3]}`}
                  >
                    {field.label}:{" "}
                    <strong className="tabular-nums">{field.value}</strong>
                  </span>
                ))}
              </div>
            }
            renderFooter={(columns) => (
              <TableFooter className="sticky bottom-0 z-20 bg-amber-100 dark:bg-yellow-950">
                <tr>
                  <td
                    colSpan={columns.findIndex(
                      (column) => column.key === "openingBalance",
                    )}
                    className={`${sticky} !text-left align-top`}
                  >
                    <button
                      type="button"
                      aria-expanded={showTotals}
                      onClick={() => setShowTotals((value) => !value)}
                      className="inline-flex items-center gap-2 py-0.5"
                    >
                      <Icon
                        icon={
                          showTotals
                            ? "heroicons-outline:chevron-down"
                            : "heroicons-outline:chevron-right"
                        }
                      />
                      Total
                    </button>
                  </td>
                  {["openingBalance", "totalDebit", "totalCredit"].map(
                    (key) => (
                      <td
                        key={key}
                        className={`${sticky} align-top tabular-nums`}
                      >
                        {formatAmount(
                          reportData.reduce(
                            (sum, row) => sum + toNumber(row[key]),
                            0,
                          ),
                        )}
                      </td>
                    ),
                  )}
                  <td className={`${sticky} align-top tabular-nums`}>
                    {showTotals && (
                      <div className="space-y-1">
                        {amountFields.map((field, index) => (
                          <div
                            key={field.label}
                            className={`flex items-baseline justify-between gap-4 ${index === 1 ? "text-red-600 dark:text-red-400" : ""}`}
                          >
                            <span className="text-left text-xs">
                              {field.label}
                            </span>
                            <span className="whitespace-nowrap">
                              {field.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              </TableFooter>
            )}
          />
        </TableCard>
      )}
    </div>
  );
};
export default VendorClosingBalance;
