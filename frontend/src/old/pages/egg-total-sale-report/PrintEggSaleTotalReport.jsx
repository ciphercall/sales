import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Link, useSearchParams } from "react-router-dom";

import FeedDashboardService from "@/services/FeedDashboardService.js";
import { sectorLabel } from "@/services/SectorService.js";
import useSectorCodeMap from "@/old/hooks/useSectorCodeMap.js";
import GroupedEggTable from "./GroupedEggTable";

import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import Button from "@/old/components/ui/Button.jsx";
import EmployeeService from "@/services/EmployeeService.js";

const svc = new FeedDashboardService();

// helpers
const snake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

const pick = (obj, keys, def = undefined) => {
  for (const k of keys) {
    if (obj && obj[k] != null) return obj[k];
  }
  return def;
};

export default function PrintEggSaleTotalReport() {
  const [searchParams] = useSearchParams();

  // ------------------------------------------------------------
  // Data
  // ------------------------------------------------------------
  const [summary, setSummary] = useState([]);
  const [detail, setDetail] = useState([]);
  const [grand, setGrand] = useState({
    qty: 0,
    amount: 0,
  });

  const [returnsByProduct, setReturnsByProduct] = useState({});
  const [returnsByGroupAndProduct, setReturnsByGroupAndProduct] = useState({});

  const [loading, setLoading] = useState(false);

  // The selected sales point is only known by id/name in the returned rows;
  // its canonical sector code is resolved from the sector master.
  const { codeFor } = useSectorCodeMap();

  // ------------------------------------------------------------
  // Parse Product IDs
  // ?pId[]=1&pId[]=2
  // ?pId=1,2
  // ------------------------------------------------------------
  const pIdArr = searchParams.getAll("pId[]");
  const pIdCsv = searchParams.get("pId") || "";

  const pIds = pIdArr.length
    ? pIdArr
    : pIdCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  // ------------------------------------------------------------
  // Parse Employee IDs
  // ?employeeId[]=26&employeeId[]=27
  // ?employeeId=26,27
  // ------------------------------------------------------------
  const employeeArr = searchParams.getAll("employeeId[]");
  const employeeCsv = searchParams.get("employeeId") || "";

  const employeeIds = employeeArr.length
    ? employeeArr
    : employeeCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  // ------------------------------------------------------------
  // Filters
  // ------------------------------------------------------------
  const filters = {
    sectorId: searchParams.get("sectorId") || "",
    pId: pIds,
    employeeId: employeeIds,
    dealerId: searchParams.get("dealerId") || "",
    startDate: searchParams.get("startDate") || "",
    endDate: searchParams.get("endDate") || "",
  };

  // ------------------------------------------------------------
  // Group mode
  // group:
  // dealerId | employeeId | salesPointId | pId | all
  // ------------------------------------------------------------
  const groupParam = searchParams.get("group") || "";
  const groupProductFamily = searchParams.get("groupProductFamily") === "1";

  const groupMode = useMemo(() => {
    if (groupParam === "dealerId") {
      return {
        key: "dealerId",
        labelKey: "dealername",
        title: groupProductFamily
          ? "Dealer-wise Product Type Summary"
          : "Dealer-wise Summary",
      };
    }

    if (groupParam === "employeeId") {
      return {
        key: "employeeId",
        labelKey: "spname",
        title: groupProductFamily
          ? "Sales Person-wise Product Type Summary"
          : "Sales Person-wise Summary",
      };
    }

    if (groupParam === "salesPointId") {
      return {
        key: "salesPointId",
        labelKey: "salespointname",
        title: groupProductFamily
          ? "Sales Point-wise Product Type Summary"
          : "Sales Point-wise Summary",
      };
    }

    if (groupParam === "all") {
      return {
        key: "__all__",
        labelKey: "__allLabel",
        title: "Product Type-wise Summary",
      };
    }

    if (groupParam === "pId") {
      return {
        key: "pId",
        labelKey: "productname",
        title: "Product-wise Summary",
      };
    }

    return null;
  }, [groupParam, groupProductFamily]);

  // ------------------------------------------------------------
  // Fetch report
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

        const rows = Array.isArray(res?.detail?.data)
          ? res.detail.data
          : Array.isArray(res?.detail)
            ? res.detail
            : [];

        setDetail(rows);

        setGrand(
          res?.grand || {
            qty: 0,
            amount: 0,
          },
        );

        // --------------------------------------------------------
        // Returns normalize
        // --------------------------------------------------------
        const rawReturns =
          Array.isArray(res?.returns) && res.returns.length
            ? res.returns
            : Object.values(res?.returns || {}).flat();

        // --------------------------------------------------------
        // A) Product-wise returns
        // --------------------------------------------------------
        const byProduct = {};

        for (const r of rawReturns) {
          const pid = String(
            pick(r, ["productId", "pId", "pid", "product_id"], ""),
          );

          const rq =
            Number(pick(r, ["rQty", "rqty", "returnQty", "qty"], 0)) || 0;

          const price =
            Number(pick(r, ["salePrice", "price", "unit_price"], 0)) || 0;

          if (!byProduct[pid]) {
            byProduct[pid] = {
              qty: 0,
              amount: 0,
            };
          }

          byProduct[pid].qty += rq;
          byProduct[pid].amount += rq * price;
        }

        setReturnsByProduct(byProduct);

        // --------------------------------------------------------
        // B) Group + Product returns
        // Dealer / Sales Person / Sales Point
        // --------------------------------------------------------
        const byGroupAndProduct = {};

        if (groupMode && !["pId", "__all__"].includes(groupMode.key)) {
          const key = groupMode.key;
          const alt = snake(key);

          for (const r of rawReturns) {
            let groupValue = "";

            if (key === "employeeId") {
              groupValue = String(
                pick(
                  r,
                  ["employeeId", "employee_id", "salesPerson", "sales_person"],
                  "",
                ),
              );
            } else {
              groupValue = String(pick(r, [key, alt], ""));
            }

            const pid = String(
              pick(r, ["productId", "pId", "pid", "product_id"], ""),
            );

            const rq =
              Number(pick(r, ["rQty", "rqty", "returnQty", "qty"], 0)) || 0;

            const price =
              Number(pick(r, ["salePrice", "price", "unit_price"], 0)) || 0;

            if (!byGroupAndProduct[groupValue]) {
              byGroupAndProduct[groupValue] = {};
            }

            if (!byGroupAndProduct[groupValue][pid]) {
              byGroupAndProduct[groupValue][pid] = {
                qty: 0,
                amount: 0,
              };
            }

            byGroupAndProduct[groupValue][pid].qty += rq;
            byGroupAndProduct[groupValue][pid].amount += rq * price;
          }
        }

        setReturnsByGroupAndProduct(byGroupAndProduct);

        // --------------------------------------------------------
        // C) Merge returns into product summary
        // --------------------------------------------------------
        const srcSummary = Array.isArray(res?.summary) ? res.summary : [];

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

        setSummary(merged);
      } catch (error) {
        console.error("Failed to load Egg Total Sales Report:", error);
      } finally {
        setLoading(false);
      }
    })();

    // Print page loads once from URL params.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------------------
  // Sales Person names
  // employeeIds are actual employeeId values, not row IDs.
  // ------------------------------------------------------------
  const [salesPersonNames, setSalesPersonNames] = useState("");

  useEffect(() => {
    (async () => {
      if (!employeeIds.length) {
        setSalesPersonNames("");
        return;
      }

      try {
        const empSvc = new EmployeeService();
        const emps = await empSvc.getSalesEmpList();

        const filtered = (emps || []).filter((e) =>
          employeeIds.includes(String(e.employeeId ?? e.id)),
        );

        const names = filtered
          .map((e) => e.employeeName || e.name || "")
          .filter(Boolean)
          .join(", ");

        setSalesPersonNames(names);
      } catch (error) {
        console.error("Failed to fetch Sales Person names:", error);

        // Fallback to names already returned in detail.
        const names = Array.from(
          new Set(
            (detail || [])
              .map((d) => d?.spname || d?.employeeName || d?.employeename || "")
              .filter(Boolean),
          ),
        ).join(", ");

        setSalesPersonNames(names);
      }
    })();
  }, [employeeIds.join(","), detail]);

  // ------------------------------------------------------------
  // Sales Point name
  // ------------------------------------------------------------
  const salesPointName = useMemo(() => {
    if (groupParam === "salesPointId" && !filters.sectorId) {
      return "All";
    }

    if (!filters.sectorId) {
      return "";
    }

    const row = (detail || []).find(
      (d) => d?.salespointname || d?.salesPointName,
    );

    // `Name (code)` — code resolved from the sector master, not the row id.
    return sectorLabel(
      {
        name: row?.salespointname || row?.salesPointName,
        sectorCode: codeFor({ salesPointId: filters.sectorId }),
      },
      row?.salespointname ||
        row?.salesPointName ||
        `Sales Point ID: ${filters.sectorId}`,
    );
  }, [detail, filters.sectorId, groupParam, codeFor]);

  // ------------------------------------------------------------
  // Dealer name
  // ------------------------------------------------------------
  const dealerName = useMemo(() => {
    if (groupParam === "dealerId" && !filters.dealerId) {
      return "All";
    }

    if (!filters.dealerId) {
      return "";
    }

    const row = (detail || []).find((d) => d?.dealername || d?.dealerName);

    return (
      row?.dealername || row?.dealerName || `Dealer ID: ${filters.dealerId}`
    );
  }, [detail, filters.dealerId, groupParam]);

  // ------------------------------------------------------------
  // Product names
  // ------------------------------------------------------------
  const productNames = useMemo(() => {
    if (!pIds.length) return "";

    const names = Array.from(
      new Set(
        (detail || [])
          .map((d) => d?.productname || d?.productName || "")
          .filter(Boolean),
      ),
    );

    return names.join(", ");
  }, [detail, pIds.length]);

  // ------------------------------------------------------------
  // Chips
  // ------------------------------------------------------------
  const chips = useMemo(() => {
    const names = {
      "Sales Point": salesPointName,

      Product:
        groupParam === "pId" || (groupProductFamily && pIds.length === 0)
          ? "All"
          : productNames,

      "Sales Person":
        groupParam === "employeeId" && employeeIds.length === 0 ? "All" : "",

      Dealer: dealerName,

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
    salesPointName,
    dealerName,
    productNames,
    groupParam,
    groupProductFamily,
    pIds.length,
    employeeIds.length,
    filters.startDate,
    filters.endDate,
  ]);

  // ------------------------------------------------------------
  // Header totals
  // ------------------------------------------------------------
  const headerTotals = useMemo(() => {
    const totals = {
      qty: 0,
      amount: 0,
      rqty: 0,
      ramount: 0,
      net_qty: 0,
      net_amount: 0,
    };

    (summary || []).forEach((row) => {
      const tq = Number(row?.total_qty || 0) || 0;
      const ta = Number(row?.total_amount || 0) || 0;
      const rq = Number(row?.return_qty || 0) || 0;
      const ra = Number(row?.return_amount || 0) || 0;

      totals.qty += tq;
      totals.amount += ta;
      totals.rqty += rq;
      totals.ramount += ra;
      totals.net_qty += tq - rq;
      totals.net_amount += ta - ra;
    });

    const avg =
      Number(grand?.qty || 0) > 0
        ? (Number(grand?.amount || 0) / Number(grand?.qty || 0)).toFixed(2)
        : "0.00";

    const f = (value) => Number(value || 0).toFixed(2);

    return {
      ...totals,
      avg_price: avg,
      f,
    };
  }, [summary, grand]);

  // ------------------------------------------------------------
  // Single table totals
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

    (summary || []).forEach((row) => {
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
  }, [summary]);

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
        }
      `}</style>

      <LetterHead />

      {/* Print / Go Back */}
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
        Total Egg Sales Report
      </h2>

      {/* ------------------------------------------------------ */}
      {/* Filter chips */}
      {/* ------------------------------------------------------ */}
      {(chips.length > 0 || salesPersonNames) && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {chips.map((chip, index) => (
            <span
              key={index}
              className="inline-flex items-center gap-1 rounded border px-3 py-1 text-xs"
            >
              <strong>{chip.k}:</strong> {chip.v}
            </span>
          ))}

          {salesPersonNames && (
            <span className="inline-flex items-center gap-1 rounded border px-3 py-1 text-xs font-semibold">
              Sales Person: {salesPersonNames}
            </span>
          )}
        </div>
      )}

      {/* ------------------------------------------------------ */}
      {/* Summary strip */}
      {/* ------------------------------------------------------ */}
      {summary.length > 0 && (
        <div className="mb-3 rounded border px-4 py-2 font-semibold">
          <span className="mr-3">
            {groupMode ? groupMode.title : "Summary-"}
          </span>

          <span className="mr-3">Qty: {headerTotals.f(headerTotals.qty)}</span>

          <span className="mr-3">Avg: {headerTotals.avg_price}</span>

          <span className="mr-3">
            Amt: {headerTotals.f(headerTotals.amount)}
          </span>

          <span className="mr-3">
            Ret Qty: {headerTotals.f(headerTotals.rqty)}
          </span>

          <span className="mr-3">
            Ret Amt: {headerTotals.f(headerTotals.ramount)}
          </span>

          <span className="mr-3">
            Net Qty: {headerTotals.f(headerTotals.net_qty)}
          </span>

          <span className="mr-3">
            Net Amt: {headerTotals.f(headerTotals.net_amount)}
          </span>
        </div>
      )}

      {/* ------------------------------------------------------ */}
      {/* Grouped report */}
      {/* No collapse/details on print */}
      {/* ------------------------------------------------------ */}
      {groupMode && detail.length > 0 && (
        <GroupedEggTable
          rows={detail}
          groupBy={groupMode}
          title={groupMode.title}
          returnsByProduct={returnsByProduct}
          returnsByGroupAndProduct={returnsByGroupAndProduct}
          groupProductFamily={groupProductFamily}
          showDetails={false}
          showGrandTotal
        />
      )}

      {/* ------------------------------------------------------ */}
      {/* Normal Product-wise table */}
      {/* ------------------------------------------------------ */}
      {!groupMode && (
        <table className="w-full border-collapse border text-sm">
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
            {summary.length === 0 && !loading ? (
              <tr>
                <td colSpan={9} className="border p-4 text-center">
                  No data found.
                </td>
              </tr>
            ) : (
              <>
                {summary.map((row, index) => (
                  <tr
                    key={row?.pId ?? row?.productId ?? index}
                    className="text-center"
                  >
                    <td className="border p-2">{index + 1}</td>

                    <td className="border p-2 text-left">
                      {row?.productname || row?.productName || "N/A"}
                    </td>

                    <td className="border p-2">
                      {Number(row?.total_qty || 0).toFixed(2)}
                    </td>

                    <td className="border p-2">
                      {Number(row?.avg_price || 0).toFixed(2)}
                    </td>

                    <td className="border p-2">
                      {Number(row?.total_amount || 0).toFixed(2)}
                    </td>

                    <td className="border p-2">
                      {Number(row?.return_qty || 0).toFixed(2)}
                    </td>

                    <td className="border p-2">
                      {Number(row?.return_amount || 0).toFixed(2)}
                    </td>

                    <td className="border p-2">
                      {Number(row?.net_qty || 0).toFixed(2)}
                    </td>

                    <td className="border p-2">
                      {Number(row?.net_amount || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}

                {summary.length > 0 && (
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
      )}

      {loading && <div className="mt-4 text-center">Loading...</div>}
    </div>
  );
}
