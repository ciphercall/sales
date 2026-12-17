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

export default function EggPeriodSaleDetailsPrint() {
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

  const getMulti = (key) => searchParams.getAll(`${key}[]`);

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

        const response = await svc.getEggPeriodSalesSummary({
          sectorId: searchParams.get("sectorId") || "",

          pId: pIds.length ? pIds : "",

          employeeId: employeeIds.length ? employeeIds : "",

          dealerId: searchParams.get("dealerId") || "",

          startDate,
          endDate,
          periodType,
        });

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
        console.error("Detail print error:", error);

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
  */

  const handleBack = () => {
    window.close();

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
            margin: 8mm;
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
          }

          .subtitle {
            text-align: center;
            margin-top: 4px;
            margin-bottom: 12px;
            font-size: 11px;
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

          table {
            width: 100%;
            border-collapse: collapse;
          }

          th,
          td {
            border: 1px solid #000;
            padding: 4px;
          }

          th {
            background: #eee;
          }

          .main-table {
            font-size: 9px;
          }

          .detail-table {
            font-size: 8px;
            margin-top: 5px;
          }

          .product {
            text-align: left;
          }

          .period-block {
            page-break-inside: avoid;
            margin-bottom: 12px;
          }

          .period-title {
            font-weight: 700;
            font-size: 11px;
            margin: 6px 0;
          }

          .summary-row {
            background: #f3f3f3;
            font-weight: 700;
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

            tr {
              page-break-inside: avoid;
            }

            .detail-table {
              page-break-inside: auto;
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
      <div className="title">Egg Sales Period Details Report</div>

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
          <table className="main-table">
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
                <React.Fragment key={`${row.periodKey}-${row.pId}-${index}`}>
                  {/* SUMMARY ROW */}
                  <tr className="summary-row">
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

                  {/* DETAIL ROW */}
                  <tr>
                    <td
                      colSpan={10}
                      style={{
                        padding: "7px",
                      }}
                    >
                      <div className="period-title">
                        {row.periodLabel} — {row.productname}
                      </div>

                      <table className="detail-table">
                        <thead>
                          <tr>
                            <th>Sales Point</th>

                            <th>Dealer</th>

                            <th>Product</th>

                            <th>Unit Batch No</th>

                            <th>Invoice Date</th>

                            <th>Sales Person</th>

                            <th>Unit</th>

                            <th>Qty</th>

                            <th>Sale P</th>

                            <th>Amt</th>

                            <th>Return Qty</th>

                            <th>Return Amt</th>
                          </tr>
                        </thead>

                        <tbody>
                          {(row.details || []).map((detail, detailIndex) => (
                            <tr
                              key={`${row.periodKey}-${row.pId}-detail-${detailIndex}`}
                            >
                              <td>{detail.salespointname || "N/A"}</td>

                              <td>{detail.dealername || "N/A"}</td>

                              <td>{detail.productname || "N/A"}</td>

                              <td>{detail.batchNo || "—"}</td>

                              <td>
                                {detail.invoice_date
                                  ? dayjs(detail.invoice_date).format(
                                      "DD/MM/YYYY",
                                    )
                                  : "—"}
                              </td>

                              <td>
                                {detail.spname || detail.employeeName || "N/A"}
                              </td>

                              <td>{detail.unitName || "N/A"}</td>

                              <td>{f2(detail.total_qty)}</td>

                              <td>{f2(detail.salePrice)}</td>

                              <td>{f2(detail.total_amount)}</td>

                              <td>{f2(detail.return_qty)}</td>

                              <td>{f2(detail.return_amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                </React.Fragment>
              ))}

              {/* GRAND TOTAL */}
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
