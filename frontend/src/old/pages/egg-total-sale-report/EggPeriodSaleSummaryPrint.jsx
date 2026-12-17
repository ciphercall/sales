import React, { useEffect, useState } from "react";

import { useSearchParams } from "react-router-dom";

import dayjs from "dayjs";

import FeedDashboardService from "@/services/FeedDashboardService.js";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";

const svc = new FeedDashboardService();

const f2 = (value) => Number(value || 0).toFixed(2);

const periodNames = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

export default function EggPeriodSaleSummaryPrint() {
  const [searchParams] = useSearchParams();

  const [rows, setRows] = useState([]);

  const [grand, setGrand] = useState({
    qty: 0,
    avgPrice: 0,
    amount: 0,
    returnQty: 0,
    returnAmount: 0,
    netQty: 0,
    netAmount: 0,
  });

  const [loading, setLoading] = useState(true);

  const getMulti = (key) => {
    return searchParams.getAll(`${key}[]`);
  };

  const periodType = searchParams.get("periodType") || "daily";

  const startDate = searchParams.get("startDate") || "";

  const endDate = searchParams.get("endDate") || "";

  /*
  |--------------------------------------------------------------------------
  | Load data
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);

        const pIds = getMulti("pId");

        const employeeIds = getMulti("employeeId");

        const payload = {
          sectorId: searchParams.get("sectorId") || "",

          pId: pIds.length > 0 ? pIds : "",

          employeeId: employeeIds.length > 0 ? employeeIds : "",

          dealerId: searchParams.get("dealerId") || "",

          startDate,
          endDate,
          periodType,
        };

        const response = await svc.getEggPeriodSalesSummary(payload);

        setRows(Array.isArray(response?.rows) ? response.rows : []);

        setGrand(
          response?.grand || {
            qty: 0,
            avgPrice: 0,
            amount: 0,
            returnQty: 0,
            returnAmount: 0,
            netQty: 0,
            netAmount: 0,
          },
        );
      } catch (error) {
        console.error("Print summary error:", error);

        setRows([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Back
  |--------------------------------------------------------------------------
  |
  | Because this page is opened using target="_blank",
  | closing this tab brings the user back to the original report.
  |
  */

  const handleBack = () => {
    window.close();

    // Browser can block window.close() if page was not opened by script.
    // Fallback:
    setTimeout(() => {
      if (!window.closed) {
        window.location.href = "/old-egg-sales-reports/egg-sale-period-report";
      }
    }, 100);
  };

  /*
  |--------------------------------------------------------------------------
  | Print
  |--------------------------------------------------------------------------
  */

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="print-page">
      <style>
        {`
          @page {
            size: A4 landscape;
            margin: 10mm;
          }

          html,
          body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
            color: #000;
            background: #fff;
          }

          .print-page {
            padding: 18px;
            background: #fff;
            min-height: 100vh;
          }

          .print-actions {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 10px;
            margin-bottom: 16px;
          }

          .action-btn {
            border: 0;
            border-radius: 6px;
            padding: 9px 18px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: opacity 0.15s ease;
          }

          .action-btn:hover {
            opacity: 0.88;
          }

          .back-btn {
            background: #64748b;
            color: #fff;
          }

          .print-btn {
            background: #22c55e;
            color: #fff;
          }

          .title {
            text-align: center;
            font-size: 20px;
            font-weight: 700;
            margin-bottom: 4px;
          }

          .subtitle {
            text-align: center;
            font-size: 12px;
            margin-bottom: 12px;
          }

          .loading-box {
            padding: 30px;
            text-align: center;
            font-size: 14px;
          }

          .empty-box {
            padding: 30px;
            border: 1px solid #999;
            text-align: center;
            font-size: 14px;
          }

          .summary {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            border: 1px solid #000;
            padding: 8px;
            margin-bottom: 10px;
            font-size: 11px;
            font-weight: 600;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
          }

          th,
          td {
            border: 1px solid #000;
            padding: 5px;
          }

          th {
            background: #eee;
            font-weight: 700;
            text-align: center;
          }

          td {
            text-align: center;
          }

          .product {
            text-align: left;
          }

          .grand {
            font-weight: 700;
          }

          @media print {
            .no-print {
              display: none !important;
            }

            html,
            body {
              background: #fff !important;
            }

            .print-page {
              padding: 0;
              min-height: auto;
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
      <LetterHead />
      {/* ACTION BUTTONS */}
      <div className="no-print mb-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={handleBack}
          className="rounded bg-slate-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
        >
          ← Back
        </button>

        <button
          type="button"
          onClick={handlePrint}
          disabled={loading || rows.length === 0}
          className="rounded bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
        >
          Print
        </button>
      </div>

      {/* TITLE */}
      <div className="title">Egg Sales Period Report</div>

      <div className="subtitle">
        {periodNames[periodType] || "Daily"} Report
        {startDate && <> | From: {dayjs(startDate).format("DD/MM/YYYY")}</>}
        {endDate && <> | To: {dayjs(endDate).format("DD/MM/YYYY")}</>}
      </div>

      {/* LOADING */}
      {loading && <div className="loading-box">Loading report...</div>}

      {/* NO DATA */}
      {!loading && rows.length === 0 && (
        <div className="empty-box">No data found.</div>
      )}

      {/* REPORT */}
      {!loading && rows.length > 0 && (
        <>
          <div className="summary">
            <span>Qty: {f2(grand.qty)}</span>

            <span>Avg Price: {f2(grand.avgPrice)}</span>

            <span>Amount: {f2(grand.amount)}</span>

            <span>Return Qty: {f2(grand.returnQty)}</span>

            <span>Return Amt: {f2(grand.returnAmount)}</span>

            <span>Net Qty: {f2(grand.netQty)}</span>

            <span>Net Amount: {f2(grand.netAmount)}</span>
          </div>

          <table>
            <thead>
              <tr>
                <th>SN</th>

                <th>Date / Period</th>

                <th>Product</th>

                <th>Qty</th>

                <th>Avg Price</th>

                <th>Amount</th>

                <th>Return Qty</th>

                <th>Return Amt</th>

                <th>Net Qty</th>

                <th>Net Amount</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.periodKey}-${row.pId}-${index}`}>
                  <td>{index + 1}</td>

                  <td>{row.periodLabel}</td>

                  <td className="product">{row.productname}</td>

                  <td>{f2(row.qty)}</td>

                  <td>{f2(row.avgPrice)}</td>

                  <td>{f2(row.amount)}</td>

                  <td>{f2(row.returnQty)}</td>

                  <td>{f2(row.returnAmount)}</td>

                  <td>{f2(row.netQty)}</td>

                  <td>{f2(row.netAmount)}</td>
                </tr>
              ))}

              <tr className="grand">
                <td
                  colSpan={3}
                  style={{
                    textAlign: "right",
                  }}
                >
                  Grand Total:
                </td>

                <td>{f2(grand.qty)}</td>

                <td>{f2(grand.avgPrice)}</td>

                <td>{f2(grand.amount)}</td>

                <td>{f2(grand.returnQty)}</td>

                <td>{f2(grand.returnAmount)}</td>

                <td>{f2(grand.netQty)}</td>

                <td>{f2(grand.netAmount)}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
