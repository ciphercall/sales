import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { toast } from "react-toastify";

import Button from "@/old/components/ui/Button.jsx";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import Signature from "@/old/components/ui/Signature.jsx";
import ScmVendorService from "@/services/ScmVendorService.js";

/*
|--------------------------------------------------------------------------
| Empty Summary
|--------------------------------------------------------------------------
*/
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

const PrintVendorClosingBalance = () => {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  /*
  |--------------------------------------------------------------------------
  | State
  |--------------------------------------------------------------------------
  */
  const [reportData, setReportData] = useState([]);

  const [summary, setSummary] = useState(EMPTY_SUMMARY);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  /*
  |--------------------------------------------------------------------------
  | URL Parameters
  |--------------------------------------------------------------------------
  */
  const companyId = searchParams.get("companyId") || "";

  const ledgerId = searchParams.get("ledgerId") || "";

  const vendorId = searchParams.get("vendorId") || "";

  const vendorType = searchParams.get("vendorType") || "";

  const balanceType =
    searchParams.get("balanceType") || searchParams.get("balanceView") || "";

  /*
  |--------------------------------------------------------------------------
  | Safe Number
  |--------------------------------------------------------------------------
  */
  const toNumber = (value) => {
    const number = Number(String(value ?? 0).replace(/,/g, ""));

    return Number.isFinite(number) ? number : 0;
  };

  /*
  |--------------------------------------------------------------------------
  | Amount Format
  |--------------------------------------------------------------------------
  */
  const formatAmount = (value) =>
    toNumber(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  /*
  |--------------------------------------------------------------------------
  | Text Format
  |--------------------------------------------------------------------------
  */
  const formatText = (value) => {
    if (!value) {
      return "All";
    }

    return String(value)
      .replace(/_/g, " ")
      .replace(/\b\w/g, (character) => character.toUpperCase());
  };

  /*
  |--------------------------------------------------------------------------
  | Load Report
  |--------------------------------------------------------------------------
  */
  const fetchVendorClosingBalance = async () => {
    setLoading(true);

    setError("");

    try {
      const response = await new ScmVendorService().vendorClosingBalanceReport({
        companyId: companyId || undefined,

        ledgerId: ledgerId || undefined,

        vendorId: vendorId || undefined,

        vendorType: vendorType || undefined,

        balanceType: balanceType || "all",
      });

      setReportData(
        Array.isArray(response?.reportData) ? response.reportData : [],
      );

      setSummary({
        ...EMPTY_SUMMARY,

        ...(response?.summary || {}),
      });
    } catch (err) {
      console.error(
        "Vendor Closing Balance Print Error:",
        err?.response?.data || err,
      );

      setReportData([]);

      setSummary(EMPTY_SUMMARY);

      const message =
        err?.response?.data?.message ||
        "Failed to load Vendor Closing Balance Report.";

      setError(message);

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendorClosingBalance();
  }, [companyId, ledgerId, vendorId, vendorType, balanceType]);

  /*
  |--------------------------------------------------------------------------
  | Frontend Safety Balance Filter
  |--------------------------------------------------------------------------
  */
  const filteredReportData = useMemo(() => {
    if (!balanceType || balanceType === "all") {
      return reportData;
    }

    return reportData.filter((vendor) => {
      const balance = toNumber(vendor?.closingBalance);

      if (balanceType === "zero") {
        return Math.abs(balance) < 0.00001;
      }

      if (balanceType === "plus" || balanceType === "positive") {
        return balance > 0;
      }

      if (balanceType === "minus" || balanceType === "negative") {
        return balance < 0;
      }

      return true;
    });
  }, [reportData, balanceType]);

  /*
  |--------------------------------------------------------------------------
  | Totals
  |--------------------------------------------------------------------------
  */
  const totalOpeningBalance = filteredReportData.reduce(
    (total, vendor) => total + toNumber(vendor?.openingBalance),
    0,
  );

  const totalDebit = filteredReportData.reduce(
    (total, vendor) => total + toNumber(vendor?.totalDebit),
    0,
  );

  const totalCredit = filteredReportData.reduce(
    (total, vendor) => total + toNumber(vendor?.totalCredit),
    0,
  );

  /*
  |--------------------------------------------------------------------------
  | Positive = Payable
  |--------------------------------------------------------------------------
  */
  const totalPayableAmount = filteredReportData
    .filter((vendor) => toNumber(vendor?.closingBalance) > 0)
    .reduce((total, vendor) => total + toNumber(vendor?.closingBalance), 0);

  /*
  |--------------------------------------------------------------------------
  | Negative = Advance
  |--------------------------------------------------------------------------
  */
  const totalAdvanceAmount = filteredReportData
    .filter((vendor) => toNumber(vendor?.closingBalance) < 0)
    .reduce(
      (total, vendor) => total + Math.abs(toNumber(vendor?.closingBalance)),
      0,
    );

  /*
  |--------------------------------------------------------------------------
  | Net Closing
  |--------------------------------------------------------------------------
  */
  const netClosingBalance = filteredReportData.reduce(
    (total, vendor) => total + toNumber(vendor?.closingBalance),
    0,
  );

  /*
  |--------------------------------------------------------------------------
  | Summary Counts
  |--------------------------------------------------------------------------
  */
  const zeroCount = filteredReportData.filter(
    (vendor) => Math.abs(toNumber(vendor?.closingBalance)) < 0.00001,
  ).length;

  const plusCount = filteredReportData.filter(
    (vendor) => toNumber(vendor?.closingBalance) > 0,
  ).length;

  const minusCount = filteredReportData.filter(
    (vendor) => toNumber(vendor?.closingBalance) < 0,
  ).length;

  /*
  |--------------------------------------------------------------------------
  | Print
  |--------------------------------------------------------------------------
  */
  const handlePrint = () => {
    window.print();
  };

  /*
  |--------------------------------------------------------------------------
  | Close
  |--------------------------------------------------------------------------
  */
  const handleBack = () => {
    navigate("/old-vendor-reports/vendor-c-balances");
  };

  return (
    <div className="vendor-closing-print print:text-black">
      {/* ================================================================
          PRINT CSS
      ================================================================= */}

      <style>
        {`
          @page {
            size: A4 landscape;
            margin: 8mm;
          }

          .vendor-closing-print {
            font-size: 12px;
          }

          .vendor-closing-print table {
            font-size: 11px;
          }

          .vendor-closing-print th {
            font-size: 11px;
            font-weight: 700;
          }

          .vendor-closing-print td {
            font-size: 11px;
          }

          @media print {
            html,
            body {
              color: #000000 !important;
              background: #ffffff !important;
              font-size: 12px !important;
            }

            .vendor-closing-print {
              width: 100% !important;
              max-width: none !important;
              color: #000000 !important;
              background: #ffffff !important;
            }

            .no-print {
              display: none !important;
            }

            table {
              width: 100% !important;
              border-collapse: collapse !important;
            }

            table,
            thead,
            tbody,
            tfoot,
            tr,
            th,
            td {
              color: #000000 !important;
              border-color: #000000 !important;
              background: #ffffff !important;
            }

            thead {
              display: table-header-group;
            }

            tfoot {
              display: table-row-group;
            }

            tr,
            td,
            th {
              page-break-inside: avoid;
              break-inside: avoid;
            }

            .print-section {
              page-break-inside: avoid;
              break-inside: avoid;
            }

            .amount-negative,
            .amount-positive {
              color: #000000 !important;
            }
          }
        `}
      </style>

      {/* ================================================================
          LETTER HEAD
      ================================================================= */}

      <LetterHead />

      {/* ================================================================
          BUTTONS
      ================================================================= */}

      <div className="no-print mb-4 flex gap-3">
        <Button
          onClick={handlePrint}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />

        <Button
          onClick={handleBack}
          text="Back"
          //icon="heroicons:x-mark"
          className="btn-sm bg-primary-600 text-white"
        />
      </div>

      {/* ================================================================
          TITLE
      ================================================================= */}

      <div className="mb-4 text-center">
        <h5 className="text-xl font-bold">Vendor Closing Balance Report</h5>

        {/* <div className="mt-1 text-sm">Approved Transactions Only</div> */}
      </div>

      {/* ================================================================
          APPLIED FILTERS
      ================================================================= */}

      {/* <div className="print-section mb-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 border border-slate-500 p-2 text-[11px]">
        {companyId ? (
          <span>
            <strong>Company ID:</strong> {companyId}
          </span>
        ) : (
          <span>
            <strong>Company:</strong> All Companies
          </span>
        )}

        {ledgerId && (
          <span>
            <strong>Ledger ID:</strong> {ledgerId}
          </span>
        )}

        {vendorType && (
          <span>
            <strong>Vendor Type:</strong> {formatText(vendorType)}
          </span>
        )}

        {balanceType ? (
          <span>
            <strong>Balance Type:</strong> {formatText(balanceType)}
          </span>
        ) : (
          <span>
            <strong>Balance Type:</strong> All
          </span>
        )}
      </div> */}

      {/* ================================================================
          LOADING
      ================================================================= */}

      {loading ? (
        <div className="py-10 text-center text-base">
          Loading Vendor Closing Balance...
        </div>
      ) : error ? (
        <div className="border border-red-500 p-5 text-center text-red-600">
          {error}
        </div>
      ) : (
        <>
          {/* ============================================================
              SUMMARY
          ============================================================ */}

          <div className="print-section mb-4">
            {/* <div className="mb-2 text-[13px] font-bold">
              Approved Closing Balance Summary
            </div> */}

            <div className="grid grid-cols-4 border-l border-t border-slate-600">
              <SummaryItem
                label="Total Vendors"
                value={filteredReportData.length}
              />

              <SummaryItem label="Zero Balance" value={zeroCount} />

              <SummaryItem label="Plus Balance" value={plusCount} />

              <SummaryItem label="Minus Balance" value={minusCount} />
            </div>
          </div>

          {/* ============================================================
              TABLE
          ============================================================ */}

          <div className="print-section overflow-x-auto">
            <table className="w-full table-fixed border-collapse border border-slate-600">
              <thead>
                <tr>
                  <th className="w-[4%] border border-slate-600 px-1 py-2">
                    SL
                  </th>

                  <th className="w-[7%] border border-slate-600 px-1 py-2">
                    Ledger ID
                  </th>

                  <th className="w-[17%] border border-slate-600 px-1 py-2">
                    Vendor Name
                  </th>

                  <th className="w-[8%] border border-slate-600 px-1 py-2">
                    Vendor Code
                  </th>

                  <th className="w-[9%] border border-slate-600 px-1 py-2">
                    Category
                  </th>

                  <th className="w-[14%] border border-slate-600 px-1 py-2">
                    Company
                  </th>

                  <th className="w-[10%] border border-slate-600 px-1 py-2">
                    Business Type
                  </th>

                  <th className="w-[8%] border border-slate-600 px-1 py-2">
                    Opening
                  </th>

                  <th className="w-[7%] border border-slate-600 px-1 py-2">
                    Debit
                  </th>

                  <th className="w-[7%] border border-slate-600 px-1 py-2">
                    Credit
                  </th>

                  <th className="w-[9%] border border-slate-600 px-1 py-2">
                    Closing Balance
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredReportData.length > 0 ? (
                  filteredReportData.map((vendor, index) => {
                    const closingBalance = toNumber(vendor?.closingBalance);

                    return (
                      <tr key={vendor?.ledgerId ?? index}>
                        <td className="border border-slate-600 px-1 py-2 text-center">
                          {index + 1}
                        </td>

                        <td className="border border-slate-600 px-1 py-2 text-center">
                          {vendor?.ledgerId || "N/A"}
                        </td>

                        <td className="border border-slate-600 px-2 py-2 font-semibold">
                          {vendor?.vendorName ||
                            vendor?.displayName ||
                            vendor?.ledgerName ||
                            "N/A"}
                        </td>

                        <td className="border border-slate-600 px-1 py-2 text-center">
                          {vendor?.vendorCode || vendor?.ledgerCode || "N/A"}
                        </td>

                        <td className="border border-slate-600 px-1 py-2 text-center capitalize">
                          {vendor?.vendorCategory ||
                            vendor?.vendorType ||
                            "N/A"}
                        </td>

                        <td className="border border-slate-600 px-1 py-2 text-center">
                          {vendor?.companyName || "All Companies"}
                        </td>

                        <td className="border border-slate-600 px-1 py-2 text-center capitalize">
                          {vendor?.vendorBusinessType || "N/A"}
                        </td>

                        <td className="border border-slate-600 px-1 py-2 text-right">
                          {formatAmount(vendor?.openingBalance)}
                        </td>

                        <td className="border border-slate-600 px-1 py-2 text-right">
                          {formatAmount(vendor?.totalDebit)}
                        </td>

                        <td className="border border-slate-600 px-1 py-2 text-right">
                          {formatAmount(vendor?.totalCredit)}
                        </td>

                        <td
                          className={`border border-slate-600 px-1 py-2 text-right font-bold ${
                            closingBalance < 0
                              ? "amount-negative text-red-600"
                              : closingBalance > 0
                                ? "amount-positive text-green-600"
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
                      colSpan={11}
                      className="border border-slate-600 px-2 py-6 text-center"
                    >
                      No Vendor Closing Balance found.
                    </td>
                  </tr>
                )}
              </tbody>

              {/* ========================================================
                  TOTALS
              ======================================================== */}

              <tfoot>
                <tr className="font-bold">
                  <td
                    colSpan={7}
                    className="border border-slate-600 px-2 py-2 text-right"
                  >
                    Grand Total
                  </td>

                  <td className="border border-slate-600 px-1 py-2 text-right">
                    {formatAmount(totalOpeningBalance)}
                  </td>

                  <td className="border border-slate-600 px-1 py-2 text-right">
                    {formatAmount(totalDebit)}
                  </td>

                  <td className="border border-slate-600 px-1 py-2 text-right">
                    {formatAmount(totalCredit)}
                  </td>

                  <td className="border border-slate-600 px-1 py-2 text-right">
                    {formatAmount(netClosingBalance)}
                  </td>
                </tr>

                <tr className="font-bold">
                  <td
                    colSpan={10}
                    className="border border-slate-600 px-2 py-2 text-right"
                  >
                    Total Payable Amount
                  </td>

                  <td className="border border-slate-600 px-1 py-2 text-right">
                    {formatAmount(totalPayableAmount)}
                  </td>
                </tr>

                <tr className="font-bold">
                  <td
                    colSpan={10}
                    className="border border-slate-600 px-2 py-2 text-right"
                  >
                    Total Advance Amount
                  </td>

                  <td className="border border-slate-600 px-1 py-2 text-right">
                    {formatAmount(totalAdvanceAmount)}
                  </td>
                </tr>

                <tr className="font-bold">
                  <td
                    colSpan={10}
                    className="border border-slate-600 px-2 py-2 text-right"
                  >
                    Net Closing Balance
                  </td>

                  <td className="border border-slate-600 px-1 py-2 text-right">
                    {formatAmount(netClosingBalance)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* ============================================================
              SIGNATURE
          ============================================================ */}

          <div className="print-section mt-12 grid grid-cols-3 gap-12">
            <div>
              <Signature name="Prepared By" />
            </div>

            <div>
              <Signature name="Authorized By" />
            </div>

            <div>
              <Signature name="Approved By" />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

/*
|--------------------------------------------------------------------------
| Summary Item
|--------------------------------------------------------------------------
*/
const SummaryItem = ({ label, value }) => {
  return (
    <div className="border-b border-r border-slate-600 px-3 py-2 text-center">
      <div className="text-[11px] font-semibold">{label}</div>

      <div className="mt-1 text-[13px] font-bold">{value}</div>
    </div>
  );
};

export default PrintVendorClosingBalance;
