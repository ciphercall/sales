import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import WeightTransactionService from "@/services/WeightTransactionService.js";
import LetterHead from "@/components/encaps/print/LetterHead";

const service = new WeightTransactionService();

export default function WeightTransactionPrint() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);

  // =========================================================
  // Get filters from URL
  // =========================================================
  const filters = useMemo(
    () => ({
      search: searchParams.get("search") || "",
      status: searchParams.get("status") || "",
      startDate: searchParams.get("startDate") || "",
      endDate: searchParams.get("endDate") || "",

      // Print page = more data
      limit: 1000,
      page: 1,
    }),
    [searchParams],
  );

  // =========================================================
  // Fetch
  // =========================================================
  // useEffect(() => {
  //   const loadData = async () => {
  //     try {
  //       setLoading(true);

  //       const params = { ...filters };

  //       Object.keys(params).forEach((key) => {
  //         if (
  //           params[key] === "" ||
  //           params[key] === null ||
  //           params[key] === undefined
  //         ) {
  //           delete params[key];
  //         }
  //       });

  //       const response = await service.getAll(params);

  //       setRows(response?.data || []);
  //     } catch (error) {
  //       console.error("Print data load error:", error);

  //       toast.error(
  //         error?.response?.data?.message || "Failed to load print data",
  //       );
  //     } finally {
  //       setLoading(false);
  //     }
  //   };

  //   loadData();
  // }, [filters]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        const params = { ...filters };

        Object.keys(params).forEach((key) => {
          if (
            params[key] === "" ||
            params[key] === null ||
            params[key] === undefined
          ) {
            delete params[key];
          }
        });

        const response = await service.getAll(params);

        console.log("Print Weight Transaction Response:", response);

        // Direct array / paginated response দুইটাই support করবে
        const rowData = Array.isArray(response)
          ? response
          : Array.isArray(response?.data)
            ? response.data
            : Array.isArray(response?.data?.data)
              ? response.data.data
              : [];

        setRows(rowData);
      } catch (error) {
        console.error("Print data load error:", error);

        setRows([]);

        toast.error(
          error?.response?.data?.message || "Failed to load print data",
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [filters]);

  // =========================================================
  // Helpers
  // =========================================================
  const number = (value) =>
    Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString("en-GB");
  };

  // =========================================================
  // Totals
  // =========================================================
  const totals = useMemo(() => {
    return rows.reduce(
      (total, row) => {
        total.gross += Number(row.gross_weight || 0);
        total.tare += Number(row.tare_weight || 0);
        total.realNet += Number(row.real_net || 0);
        total.amount += Number(row.amount || 0);

        return total;
      },
      {
        gross: 0,
        tare: 0,
        realNet: 0,
        amount: 0,
      },
    );
  }, [rows]);

  // =========================================================
  // Print
  // =========================================================
  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <div className="p-5 text-center">Loading print data...</div>;
  }

  return (
    <>
      {/* =====================================================
          PRINT CSS
      ====================================================== */}
      <style>
        {`
          @page {
            size: A4 landscape;
            margin: 8mm;
          }

          @media print {
            body {
              background: #fff !important;
              color: #000 !important;
            }

            .no-print {
              display: none !important;
            }

            .print-wrapper {
              padding: 0 !important;
              margin: 0 !important;
            }

            table {
              width: 100% !important;
              border-collapse: collapse !important;
            }

            thead {
              display: table-header-group;
            }

            tfoot {
              display: table-footer-group;
            }

            tr {
              page-break-inside: avoid;
            }
          }
        `}
      </style>

      <div className="print-wrapper text-black bg-white p-4">
        {/* =================================================
            ACTION BAR
        ================================================== */}
        <div className="no-print mb-4 flex justify-between">
          <button
            type="button"
            onClick={() => navigate("/weight-transactions")}
            className="rounded bg-slate-600 px-4 py-2 text-white"
          >
            ← Back
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="rounded bg-blue-600 px-5 py-2 text-white"
          >
            Print
          </button>
        </div>

        {/* =================================================
            COMPANY HEADER
        ================================================== */}
        {/* Letter Head */}
        <LetterHead />
        <div className="mb-3 text-center">
          <h2 className="mt-1 text-lg font-semibold">Weight Transaction</h2>

          <p className="mt-1 text-xs">
            Generated: {new Date().toLocaleString("en-GB")}
          </p>
        </div>

        {/* =================================================
            FILTER SUMMARY
        ================================================== */}
        {(filters.search ||
          filters.status ||
          filters.startDate ||
          filters.endDate) && (
          <div className="border-black mb-3 rounded border p-2">
            <div className="grid grid-cols-4 gap-2 text-xs">
              <div>
                <strong>Search:</strong> {filters.search || "All"}
              </div>

              <div>
                <strong>Status:</strong> {filters.status || "All"}
              </div>

              <div>
                <strong>From:</strong>{" "}
                {filters.startDate ? formatDate(filters.startDate) : "All"}
              </div>

              <div>
                <strong>To:</strong>{" "}
                {filters.endDate ? formatDate(filters.endDate) : "All"}
              </div>
            </div>
          </div>
        )}

        {/* =================================================
            TABLE
        ================================================== */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[10px]">
            <thead>
              <tr className="bg-gray-200">
                <th className="border-black border px-2 py-1">SL</th>

                <th className="border-black border px-2 py-1">Transaction</th>

                <th className="border-black border px-2 py-1">Weight Type</th>

                <th className="border-black border px-2 py-1">Transfer Type</th>

                <th className="border-black border px-2 py-1">Vehicle</th>

                <th className="border-black border px-2 py-1">Material</th>

                <th className="border-black border px-2 py-1">Gross</th>

                <th className="border-black border px-2 py-1">Tare</th>

                <th className="border-black border px-2 py-1">Real Net</th>

                <th className="border-black border px-2 py-1">Sector</th>

                <th className="border-black border px-2 py-1">Status</th>
              </tr>
            </thead>

            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan="11"
                    className="border-black border px-2 py-6 text-center"
                  >
                    No records found.
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr key={row.id}>
                    <td className="border-black border px-2 py-1 text-center">
                      {index + 1}
                    </td>

                    <td className="border-black border px-2 py-1">
                      {row.transaction_id || "-"}
                    </td>

                    <td className="border-black border px-2 py-1">
                      {row.weight_type || "-"}
                    </td>

                    <td className="border-black border px-2 py-1">
                      {row.transfer_type || "-"}
                    </td>

                    <td className="border-black border px-2 py-1">
                      <div>{row.vehicle_no || "-"}</div>

                      {row.vehicle_type && (
                        <div className="text-[9px]">{row.vehicle_type}</div>
                      )}
                    </td>

                    <td className="border-black border px-2 py-1">
                      <div>{row.material || "-"}</div>

                      {row.productType && (
                        <div className="text-[9px]">{row.productType}</div>
                      )}
                    </td>

                    <td className="border-black border px-2 py-1 text-right">
                      {number(row.gross_weight)}
                    </td>

                    <td className="border-black border px-2 py-1 text-right">
                      {number(row.tare_weight)}
                    </td>

                    <td className="border-black border px-2 py-1 text-right">
                      {number(row.real_net)}
                    </td>

                    <td className="border-black border px-2 py-1">
                      {row.sector_name || "-"}
                    </td>

                    <td className="border-black border px-2 py-1 text-center capitalize">
                      {row.status || "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {/* Grand Total */}
            {rows.length > 0 && (
              <tfoot>
                <tr className="font-bold">
                  <td
                    colSpan="6"
                    className="border-black border px-2 py-1 text-right"
                  >
                    Grand Total
                  </td>

                  <td className="border-black border px-2 py-1 text-right">
                    {number(totals.gross)}
                  </td>

                  <td className="border-black border px-2 py-1 text-right">
                    {number(totals.tare)}
                  </td>

                  <td className="border-black border px-2 py-1 text-right">
                    {number(totals.realNet)}
                  </td>

                  <td colSpan="2" className="border-black border px-2 py-1" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* =================================================
            FOOTER
        ================================================== */}
        <div className="mt-4 flex justify-between text-[10px]">
          <div>
            Total Records: <strong>{rows.length}</strong>
          </div>

          <div>Printed on: {new Date().toLocaleString("en-GB")}</div>
        </div>

        {/* Signature */}
        <div className="mt-12 grid grid-cols-3 gap-16 text-center text-xs">
          <div>
            <div className="border-black border-t pt-1">Prepared By</div>
          </div>

          <div>
            <div className="border-black border-t pt-1">Checked By</div>
          </div>

          <div>
            <div className="border-black border-t pt-1">Authorized By</div>
          </div>
        </div>
      </div>
    </>
  );
}
