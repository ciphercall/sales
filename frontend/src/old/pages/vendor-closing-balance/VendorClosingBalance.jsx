import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import ReactSelect from "react-select";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";

import Button from "@/old/components/ui/Button.jsx";
import CompanyService from "@/services/CompanyService.js";
import ScmVendorService from "@/services/ScmVendorService.js";
import { handleSidebarCollapsed } from "@/store/layout.js";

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
    setLoading(true);

    try {
      const response = await new ScmVendorService().vendorClosingBalanceReport({
        companyId: filters.companyId || undefined,

        ledgerId: filters.ledgerId || undefined,

        vendorType: filters.vendorType || undefined,

        balanceType: balanceView || "all",
      });

      setReportData(
        Array.isArray(response?.reportData) ? response.reportData : [],
      );

      setSummary({
        ...EMPTY_SUMMARY,
        ...(response?.summary || {}),
      });
    } catch (error) {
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
      setLoading(false);
    }
  };

  /*
   * Initial load
   */
  useEffect(() => {
    getSupplements();

    dispatch(handleSidebarCollapsed(true));

    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  useEffect(() => {
    fetchVendorClosingBalance();
  }, [filters.companyId, filters.ledgerId, filters.vendorType, balanceView]);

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

  /*
   * Print URL
   */
  const printParams = new URLSearchParams();

  if (filters.companyId) {
    printParams.set("companyId", filters.companyId);
  }

  if (filters.ledgerId) {
    printParams.set("ledgerId", filters.ledgerId);
  }

  if (filters.vendorType) {
    printParams.set("vendorType", filters.vendorType);
  }

  if (balanceView) {
    printParams.set("balanceType", balanceView);
  }

  const handlePrint = () => {
    const printParams = new URLSearchParams();

    if (filters.companyId) {
      printParams.set("companyId", String(filters.companyId));
    }

    if (filters.ledgerId) {
      printParams.set("ledgerId", String(filters.ledgerId));
    }

    if (filters.vendorType) {
      printParams.set("vendorType", filters.vendorType);
    }

    if (balanceView) {
      printParams.set("balanceType", balanceView);
    }

    const printUrl = `/_print/old-vendor-reports/vendor-c-balance-print?${printParams.toString()}`;

    /*
     * Open in new tab
     */
    window.open(printUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div>
      <h5>Vendor Closing Balance Report</h5>

      {/* Filters */}

      <div className="filter-section my-4 grid grid-cols-1 gap-2 rounded-xl border border-primary-500 p-4 shadow-neutral-400 md:grid-cols-3">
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
      </div>

      {/* Print Button */}

      <div className="my-2 flex justify-end">
        <Button
          text="Print Vendor Closing Balance"
          icon="heroicons:printer"
          className="btn-sm bg-success-500"
          textColor="text-black"
          onClick={handlePrint}
        />
      </div>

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

      {/* Summary Badges */}

      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        <SummaryBox label="Total Vendors" value={summary.totalVendors} />

        <SummaryBox label="Zero Balance" value={summary.zeroBalanceVendors} />

        <SummaryBox label="Plus Balance" value={summary.plusBalanceVendors} />

        <SummaryBox label="Minus Balance" value={summary.minusBalanceVendors} />
      </div>

      {/* Report Table */}

      {loading ? (
        <div className="py-8 text-center">
          Loading Vendor Closing Balance...
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr>
                <th className="border border-gray-300 p-2">Ledger ID</th>

                <th className="border border-gray-300 p-2">Vendor Name</th>

                <th className="border border-gray-300 p-2">Vendor Code</th>

                <th className="border border-gray-300 p-2">Vendor Category</th>

                <th className="border border-gray-300 p-2">Company</th>

                <th className="border border-gray-300 p-2">Business Type</th>

                <th className="border border-gray-300 p-2">Opening Balance</th>

                <th className="border border-gray-300 p-2">Debit</th>

                <th className="border border-gray-300 p-2">Credit</th>

                <th className="border border-gray-300 p-2">Closing Balance</th>
              </tr>
            </thead>

            <tbody>
              {reportData.length > 0 ? (
                reportData.map((vendor, index) => {
                  const closingBalance = toNumber(vendor?.closingBalance);

                  return (
                    <tr key={vendor?.ledgerId ?? index}>
                      <td className="border border-gray-300 p-2 text-center">
                        {vendor?.ledgerId || "N/A"}
                      </td>

                      <td className="border border-gray-300 p-2 text-center">
                        {vendor?.vendorName ||
                          vendor?.displayName ||
                          vendor?.ledgerName ||
                          "N/A"}
                      </td>

                      <td className="border border-gray-300 p-2 text-center">
                        {vendor?.vendorCode || vendor?.ledgerCode || "N/A"}
                      </td>

                      <td className="border border-gray-300 p-2 text-center capitalize">
                        {vendor?.vendorCategory || vendor?.vendorType || "N/A"}
                      </td>

                      <td className="border border-gray-300 p-2 text-center">
                        {vendor?.companyName || "N/A"}
                      </td>

                      <td className="border border-gray-300 p-2 text-center capitalize">
                        {vendor?.vendorBusinessType || "N/A"}
                      </td>

                      <td className="border border-gray-300 p-2 text-right">
                        {formatAmount(vendor?.openingBalance)}
                      </td>

                      <td className="border border-gray-300 p-2 text-right">
                        {formatAmount(vendor?.totalDebit)}
                      </td>

                      <td className="border border-gray-300 p-2 text-right">
                        {formatAmount(vendor?.totalCredit)}
                      </td>

                      <td
                        className={`border border-gray-300 p-2 text-right font-bold ${
                          closingBalance < 0
                            ? "text-red-600"
                            : closingBalance > 0
                              ? "text-green-600"
                              : ""
                        }`}
                      >
                        {formatAmount(closingBalance)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={10}
                    className="border border-gray-300 p-5 text-center"
                  >
                    No Vendor Closing Balance found.
                  </td>
                </tr>
              )}
            </tbody>

            <tfoot>
              <tr>
                <td
                  colSpan={9}
                  className="border border-gray-300 p-2 text-right font-bold"
                >
                  Total Payable Amount
                </td>

                <td className="border border-gray-300 p-2 text-right font-bold text-green-600">
                  {formatAmount(totalPayableAmount)}
                </td>
              </tr>

              <tr>
                <td
                  colSpan={9}
                  className="border border-gray-300 p-2 text-right font-bold"
                >
                  Total Advance Amount
                </td>

                <td className="border border-gray-300 p-2 text-right font-bold text-red-600">
                  {formatAmount(totalAdvanceAmount)}
                </td>
              </tr>

              <tr>
                <td
                  colSpan={9}
                  className="border border-gray-300 p-2 text-right font-bold"
                >
                  Net Closing Balance
                </td>

                <td
                  className={`border border-gray-300 p-2 text-right font-bold ${
                    netClosingBalance < 0 ? "text-red-600" : "text-green-600"
                  }`}
                >
                  {formatAmount(netClosingBalance)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
};

/*
 * Summary box
 */
const SummaryBox = ({ label, value }) => {
  return (
    <div className="rounded border border-primary-300 p-2 text-center">
      <div className="text-xs font-medium">{label}</div>

      <div className="mt-1 text-lg font-bold">{value}</div>
    </div>
  );
};

export default VendorClosingBalance;
