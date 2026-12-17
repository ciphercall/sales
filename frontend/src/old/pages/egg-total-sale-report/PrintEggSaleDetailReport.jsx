import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Link, useSearchParams } from "react-router-dom";

import FeedDashboardService from "@/services/FeedDashboardService.js";
import { sectorLabel } from "@/services/SectorService.js";
import useSectorCodeMap from "@/old/hooks/useSectorCodeMap.js";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import Button from "@/old/components/ui/Button.jsx";

const svc = new FeedDashboardService();

export default function PrintEggSaleDetailReport() {
  const [sp] = useSearchParams();

  // ------------------------------------------------------------
  // Parse Product IDs
  // Supports:
  // ?pId[]=1&pId[]=2
  // ?pId=1,2
  // ------------------------------------------------------------
  const pIdArr = sp.getAll("pId[]");
  const pIdCsv = sp.get("pId") || "";

  const pIds =
    pIdArr.length > 0
      ? pIdArr
      : pIdCsv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

  // ------------------------------------------------------------
  // Parse Employee IDs
  // Supports:
  // ?employeeId[]=26&employeeId[]=27
  // ?employeeId=26,27
  // ------------------------------------------------------------
  const employeeArr = sp.getAll("employeeId[]");
  const employeeCsv = sp.get("employeeId") || "";

  const employeeIds =
    employeeArr.length > 0
      ? employeeArr
      : employeeCsv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

  // ------------------------------------------------------------
  // Filters
  // ------------------------------------------------------------
  const filters = {
    sectorId: sp.get("sectorId") || "",
    pId: pIds,
    employeeId: employeeIds,
    dealerId: sp.get("dealerId") || "",
    startDate: sp.get("startDate") || "",
    endDate: sp.get("endDate") || "",
  };

  // ------------------------------------------------------------
  // State
  // ------------------------------------------------------------
  const [summary, setSummary] = useState([]);
  const [summaryMerged, setSummaryMerged] = useState([]);
  const [detail, setDetail] = useState([]);
  const [returnsByPBDS, setReturnsByPBDS] = useState({});
  const [returnsByProduct, setReturnsByProduct] = useState({});
  const [loading, setLoading] = useState(false);

  // Detail rows only carry `salesPointId` + `salespointname`; the canonical
  // sector code is resolved from the sector master, never from the row id.
  const { codeFor } = useSectorCodeMap();

  const sectorText = (row, name, fallback = "N/A") =>
    sectorLabel({ name, sectorCode: codeFor(row) }, fallback);

  // ------------------------------------------------------------
  // Exact return matching key
  // Egg report key:
  // product + dealer + salesPoint + employee + invoiceDate
  // ------------------------------------------------------------
  const pbdsKey = (obj) => {
    const pid = String(
      obj?.productId ?? obj?.pId ?? obj?.pid ?? obj?.product_id ?? "",
    );

    const dealer = String(obj?.dealerId ?? obj?.dealer_id ?? "");

    const employee = String(
      obj?.employeeId ??
        obj?.employee_id ??
        obj?.salesPerson ??
        obj?.sales_person ??
        "",
    );

    const sector = String(obj?.salesPointId ?? obj?.sales_point_id ?? "");

    const invoiceDate = String(
      obj?.invoice_date ?? obj?.invoiceDate ?? "",
    ).slice(0, 10);

    return `${pid}::${dealer}::${sector}::${employee}::${invoiceDate}`;
  };

  // ------------------------------------------------------------
  // Load report data
  // ------------------------------------------------------------
  useEffect(() => {
    (async () => {
      setLoading(true);

      try {
        const res = await svc.getEggTotalSalesSummary({
          ...filters,
          page: 1,
          limit: 5000,
        });

        const rows = Array.isArray(res?.detail)
          ? res.detail
          : Array.isArray(res?.detail?.data)
            ? res.detail.data
            : [];

        setDetail(rows);

        // Product-wise raw summary
        const srcSummary = Array.isArray(res?.summary) ? res.summary : [];

        setSummary(srcSummary);

        // --------------------------------------------------------
        // Flatten returns
        // API may return:
        // array
        // OR grouped object by return_id
        // --------------------------------------------------------
        const flatReturns =
          Array.isArray(res?.returns) && res.returns.length
            ? res.returns
            : Object.values(res?.returns || {}).flat();

        // --------------------------------------------------------
        // Product-wise return totals
        // --------------------------------------------------------
        const byProduct = {};

        flatReturns.forEach((r) => {
          const pid = String(
            r?.productId ?? r?.pId ?? r?.pid ?? r?.product_id ?? "",
          );

          const returnQty =
            Number(r?.rQty ?? r?.rqty ?? r?.returnQty ?? r?.qty ?? 0) || 0;

          const salePrice =
            Number(r?.salePrice ?? r?.price ?? r?.unit_price ?? 0) || 0;

          if (!byProduct[pid]) {
            byProduct[pid] = {
              qty: 0,
              amount: 0,
            };
          }

          byProduct[pid].qty += returnQty;
          byProduct[pid].amount += returnQty * salePrice;
        });

        setReturnsByProduct(byProduct);

        // --------------------------------------------------------
        // Exact return map for detail rows
        // --------------------------------------------------------
        const byPBDS = {};

        flatReturns.forEach((r) => {
          const key = pbdsKey(r);

          const returnQty =
            Number(r?.rQty ?? r?.rqty ?? r?.returnQty ?? r?.qty ?? 0) || 0;

          const salePrice =
            Number(r?.salePrice ?? r?.price ?? r?.unit_price ?? 0) || 0;

          if (!byPBDS[key]) {
            byPBDS[key] = {
              qty: 0,
              amount: 0,
            };
          }

          byPBDS[key].qty += returnQty;
          byPBDS[key].amount += returnQty * salePrice;
        });

        setReturnsByPBDS(byPBDS);

        // --------------------------------------------------------
        // Merge returns into summary
        // --------------------------------------------------------
        const merged = srcSummary.map((row) => {
          const pid = String(row?.pId ?? row?.productId ?? "");

          const ret = byProduct[pid] || {
            qty: 0,
            amount: 0,
          };

          const totalQty = Number(row?.total_qty || 0) || 0;

          const totalAmount = Number(row?.total_amount || 0) || 0;

          return {
            ...row,
            return_qty: Number(ret.qty.toFixed(2)),
            return_amount: Number(ret.amount.toFixed(2)),
            net_qty: Number((totalQty - ret.qty).toFixed(2)),
            net_amount: Number((totalAmount - ret.amount).toFixed(2)),
          };
        });

        setSummaryMerged(merged);
      } catch (error) {
        console.error("Failed to load Egg Sales Details Report:", error);
      } finally {
        setLoading(false);
      }
    })();

    // Print page should load once from URL parameters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------------------
  // Filter chips
  // Names are derived from returned detail data, not IDs.
  // ------------------------------------------------------------
  const chips = useMemo(() => {
    const uniq = (items) =>
      Array.from(
        new Set(
          items.filter(
            (value) => value !== null && value !== undefined && value !== "",
          ),
        ),
      );

    const names = {
      "Sales Point": filters.sectorId
        ? uniq(
            detail.map((d) =>
              sectorText(
                d,
                d?.salespointname || d?.salesPointName || "",
                "",
              ),
            ),
          ).join(", ")
        : "",

      Product: filters.pId?.length
        ? uniq(detail.map((d) => d?.productname || d?.productName || "")).join(
            ", ",
          )
        : "",

      "Sales Person": filters.employeeId?.length
        ? uniq(
            detail.map(
              (d) => d?.spname || d?.employeeName || d?.employeename || "",
            ),
          ).join(", ")
        : "",

      Dealer: filters.dealerId
        ? uniq(detail.map((d) => d?.dealername || d?.dealerName || "")).join(
            ", ",
          )
        : "",

      From: filters.startDate
        ? dayjs(filters.startDate).format("DD/MM/YYYY")
        : "",

      To: filters.endDate ? dayjs(filters.endDate).format("DD/MM/YYYY") : "",
    };

    return Object.entries(names)
      .filter(([, value]) => value)
      .map(([key, value]) => ({
        k: key,
        v: value,
      }));
  }, [
    detail,
    filters.sectorId,
    filters.pId,
    filters.employeeId,
    filters.dealerId,
    filters.startDate,
    filters.endDate,
  ]);

  // ------------------------------------------------------------
  // Summary footer totals
  // ------------------------------------------------------------
  const tableTotals = useMemo(() => {
    const totals = {
      qty: 0,
      amount: 0,
      rqty: 0,
      ramount: 0,
      net_qty: 0,
      net_amount: 0,
      avg: 0,
    };

    (summaryMerged || []).forEach((row) => {
      totals.qty += Number(row?.total_qty || 0);
      totals.amount += Number(row?.total_amount || 0);
      totals.rqty += Number(row?.return_qty || 0);
      totals.ramount += Number(row?.return_amount || 0);
      totals.net_qty += Number(row?.net_qty || 0);
      totals.net_amount += Number(row?.net_amount || 0);
    });

    totals.avg = totals.qty > 0 ? totals.amount / totals.qty : 0;

    const f = (value) => Number(value || 0).toFixed(2);

    return {
      ...totals,
      f,
    };
  }, [summaryMerged]);

  const f2 = (value) => Number(value || 0).toFixed(2);

  return (
    <div className="print-black">
      <style>{`
        @media print {
          body {
            color: black !important;
            background: white !important;
          }

          .print-black {
            color: black !important;
          }

          table,
          th,
          td {
            color: black !important;
            border-color: black !important;
          }

          .print-break-inside-avoid {
            break-inside: avoid;
          }
        }
      `}</style>

      <LetterHead />

      {/* Print / Back buttons */}
      <div className="mb-2 flex gap-4 print:hidden">
        <Button
          onClick={() => window.print()}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />

        <Link to="/old-egg-sales-reports/egg-sale-total-report">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h2 className="mb-3 text-center text-lg font-bold">
        Total Egg Sales Details Report
      </h2>

      {/* Filter chips */}
      {chips.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {chips.map((chip, index) => (
            <span
              key={index}
              className="inline-flex items-center gap-1 rounded border px-3 py-1 text-xs"
            >
              <strong>{chip.k}:</strong> {chip.v}
            </span>
          ))}
        </div>
      )}

      {/* ------------------------------------------------------ */}
      {/* Product-wise summary */}
      {/* ------------------------------------------------------ */}
      <table className="mb-4 w-full border-collapse border text-sm">
        <thead>
          <tr>
            <th className="border p-2">#</th>
            <th className="border p-2">Product</th>
            <th className="border p-2">Qty</th>
            <th className="border p-2">Avg Price</th>
            <th className="border p-2">Amount</th>
            <th className="border p-2">Return Qty</th>
            <th className="border p-2">Return Amt</th>
            <th className="border p-2">Net Qty</th>
            <th className="border p-2">Net Amount</th>
          </tr>
        </thead>

        <tbody>
          {summaryMerged.length === 0 && !loading ? (
            <tr>
              <td className="border p-4 text-center" colSpan={9}>
                No data found.
              </td>
            </tr>
          ) : (
            <>
              {summaryMerged.map((row, index) => (
                <tr
                  key={row?.pId ?? row?.productId ?? index}
                  className="text-center"
                >
                  <td className="border p-2">{index + 1}</td>

                  <td className="border p-2 text-left">
                    {row?.productname || row?.productName || "N/A"}
                  </td>

                  <td className="border p-2">{f2(row?.total_qty)}</td>

                  <td className="border p-2">{f2(row?.avg_price)}</td>

                  <td className="border p-2">{f2(row?.total_amount)}</td>

                  <td className="border p-2">{f2(row?.return_qty)}</td>

                  <td className="border p-2">{f2(row?.return_amount)}</td>

                  <td className="border p-2">{f2(row?.net_qty)}</td>

                  <td className="border p-2">{f2(row?.net_amount)}</td>
                </tr>
              ))}

              {summaryMerged.length > 0 && (
                <tr className="font-semibold">
                  <td className="border p-2 text-right" colSpan={2}>
                    Total:
                  </td>

                  <td className="border p-2 text-center">
                    {tableTotals.f(tableTotals.qty)}
                  </td>

                  <td className="border p-2 text-center">
                    {tableTotals.f(tableTotals.avg)}
                  </td>

                  <td className="border p-2 text-center">
                    {tableTotals.f(tableTotals.amount)}
                  </td>

                  <td className="border p-2 text-center">
                    {tableTotals.f(tableTotals.rqty)}
                  </td>

                  <td className="border p-2 text-center">
                    {tableTotals.f(tableTotals.ramount)}
                  </td>

                  <td className="border p-2 text-center">
                    {tableTotals.f(tableTotals.net_qty)}
                  </td>

                  <td className="border p-2 text-center">
                    {tableTotals.f(tableTotals.net_amount)}
                  </td>
                </tr>
              )}
            </>
          )}
        </tbody>
      </table>

      {/* ------------------------------------------------------ */}
      {/* Full details table */}
      {/* ------------------------------------------------------ */}
      <table className="w-full border-collapse border text-xs">
        <thead>
          <tr>
            <th className="border p-2">Sales Point</th>

            <th className="border p-2">Dealer</th>

            <th className="border p-2">Product</th>

            <th className="border p-2">Unit Batch No</th>

            <th className="border p-2">Invoice Date</th>

            <th className="border p-2">Sales Person</th>

            <th className="border p-2">Unit</th>

            <th className="border p-2">Qty</th>

            <th className="border p-2">Sale P</th>

            <th className="border p-2">Amt</th>

            <th className="border p-2">Return Qty</th>

            <th className="border p-2">Return Amt</th>
          </tr>
        </thead>

        <tbody>
          {detail.length === 0 && !loading ? (
            <tr>
              <td className="border p-4 text-center" colSpan={12}>
                No detail data found.
              </td>
            </tr>
          ) : (
            detail.map((row, index) => {
              const ret = returnsByPBDS[pbdsKey(row)] || {
                qty: 0,
                amount: 0,
              };

              return (
                <tr
                  key={index}
                  className="print-break-inside-avoid text-center"
                >
                  <td className="border p-2">
                    {sectorText(
                      row,
                      row?.salespointname || row?.salesPointName,
                      "N/A",
                    )}
                  </td>

                  <td className="border p-2">
                    {row?.dealername || row?.dealerName || "N/A"}
                  </td>

                  <td className="border p-2">
                    {row?.productname || row?.productName || "N/A"}
                  </td>

                  <td className="border p-2">
                    {row?.batchNo || row?.batch_no || row?.unitBatchNo || "—"}
                  </td>

                  <td className="border p-2">
                    {row?.invoice_date || row?.invoiceDate
                      ? dayjs(row?.invoice_date || row?.invoiceDate).format(
                          "DD/MM/YYYY",
                        )
                      : "—"}
                  </td>

                  <td className="border p-2">
                    {row?.spname ||
                      row?.employeeName ||
                      row?.employeename ||
                      "N/A"}
                  </td>

                  <td className="border p-2">
                    {row?.unitName || row?.unitname || "N/A"}
                  </td>

                  <td className="border p-2">{f2(row?.total_qty)}</td>

                  <td className="border p-2">
                    {f2(row?.salePrice ?? row?.sale_price)}
                  </td>

                  <td className="border p-2">{f2(row?.total_amount)}</td>

                  <td className="border p-2">{f2(ret.qty)}</td>

                  <td className="border p-2">{f2(ret.amount)}</td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {loading && <div className="mt-4 text-center">Loading...</div>}
    </div>
  );
}
