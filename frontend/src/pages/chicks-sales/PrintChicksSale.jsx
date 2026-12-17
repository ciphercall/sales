// import { Fragment, useEffect, useMemo, useState } from "react";
import React, { Fragment, useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ChicksSaleService from "@/services/ChicksSaleService";

import ChicksProductionService from "@/services/ChicksProductionService";

import DealerClosingBalanceService from "@/services/DealerClosingBalanceService";
import { sectorLabel, toSectorId } from "@/services/SectorService";
import minMax from "dayjs/plugin/minMax";
dayjs.extend(minMax);

/**
 * Stable grouping key for a sector: `${sectorId}::${Name (code)}`.
 * Two sectors sharing a display name must not be merged, and the canonical
 * sector code is kept in the key/print label.
 */
const sectorGroupKey = (sector) =>
  `${toSectorId(sector) ?? "NA"}::${sectorLabel(sector, "Unknown Sector")}`;

const sectorGroupLabel = (key) => {
  const parts = String(key || "").split("::");

  return parts.length > 1 ? parts.slice(1).join("::") : "Unknown Sector";
};

/* --------------------  Presentational Only: Chicks Statement -------------------- */
const DealerChicksStatement = ({ dealerId, stmtMap }) => {
  const ck = stmtMap?.[dealerId]?.chicks ?? {};
  const payments = Array.isArray(ck?.payments) ? ck.payments : [];

  return (
    <>
      <td className="min-w-[130px] align-top text-xs">
        {payments.filter((p) => String(p.status) === "0").length ? (
          <div className="space-y-2">
            {payments
              .filter((p) => String(p.status) === "0")
              .map((p, idx) => (
                <div
                  key={idx}
                  className="rounded border border-gray-300 bg-white px-3 py-2 text-center text-[10px] shadow-sm"
                >
                  <div className="text-black font-bold">
                    {dayjs(p.paymentDate).format("DD-MM-YYYY")}
                  </div>
                  <div className="text-black font-bold">{p.voucherNo}</div>
                  <div className="text-black font-bold">
                    {Number(p.amount || 0).toFixed(2)}
                  </div>
                  <div className="text-black font-bold">
                    {p.shortName ? p.shortName : (p.bankName ?? "-")}{" "}
                  </div>
                  <div>
                    <span className="inline-block rounded-full bg-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                      Pending
                    </span>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <span className="italic">No pending payments</span>
        )}
      </td>
    </>
  );
};

/* ------------------------------ Main Component ------------------------------ */
export default function PrintChicksSale() {
  const [productionQty, setProductionQty] = useState(0);
  const [productionBySector, setProductionBySector] = useState({});
  const fetchProductionTotal = async (params) => {
    try {
      const data = await new ChicksProductionService().getAll(
        "",
        params?.get("filterSalesPoint") || "",
        params?.get("filterChildCategory") || "",
        params?.get("filterProduct") || "",
        "",
        "",
        "finalized",
        params?.get("start") || "",
        params?.get("end") || "",
        1,
        10000,
      );

      const sectorMap = {};

      (data?.mergedData || []).forEach((item) => {
        const sectorKey = sectorGroupKey(item?.hatchery);

        const finalQty = (item?.productSummaries || []).reduce(
          (sum, p) => sum + (Number(p?.totalFinalQty) || 0),
          0,
        );

        if (!sectorMap[sectorKey]) {
          sectorMap[sectorKey] = 0;
        }

        sectorMap[sectorKey] += finalQty;
      });

      const total = Object.values(sectorMap).reduce(
        (sum, qty) => sum + Number(qty || 0),
        0,
      );

      setProductionBySector(sectorMap);
      setProductionQty(total);
    } catch (error) {
      console.error("Failed to fetch production:", error);
      setProductionBySector({});
      setProductionQty(0);
    }
  };
  const [chicksorders, setChicksOrders] = useState([]);
  const [returns, setReturns] = useState({});
  const [dealerStmtMap, setDealerStmtMap] = useState({}); // dealerId => {feed, chicks}
  const [includeAllTotals, setIncludeAllTotals] = useState(true); // HEADER CHECKBOX (global)
  const [searchParams] = useSearchParams();

  // 1) Sales orders fetch
  const fetchSalesOrders = async (params = null) => {
    try {
      const page = 1;
      const limit = 10000;
      const routeIds = (params?.getAll("routeIds[]") || [])
        .map((v) => Number(v))
        .filter((n) => !Number.isNaN(n));

      const data = await new ChicksSaleService().getAll(
        params?.get("chicksId"),
        params?.get("filterDealer"),
        params?.get("filterBooking"),
        params?.get("filterSalesPoint"),
        params?.get("filterSalesPerson"),
        params?.get("filterChildCategory"),
        params?.get("filterProduct"),
        routeIds,
        params?.get("filterStatus"),
        params?.get("start"),
        params?.get("end"),
        page,
        limit,
        params?.get("batchGroup") || "",
      );

      setChicksOrders(data.mergedData || []);
      setReturns(data.returns || {});
    } catch (error) {
      console.error("Failed to fetch chicks orders:", error);
      setChicksOrders([]);
      setReturns({});
    }
  };

  const dealerGroups = useMemo(() => {
    const m = new Map();

    const saleTotalOfOrder = (sor) => {
      const total = Number(sor.totalAmount || 0);
      const totalReturn = (sor.chicks_returns || []).reduce(
        (sum, r) => sum + Number(r.return_amount || 0),
        0,
      );
      return total - totalReturn;
    };

    const dueTotalOfOrder = (sor) => {
      const due = Number(sor.dueAmount || 0);
      const totalReturn = (sor.chicks_returns || []).reduce(
        (sum, r) => sum + Number(r.return_amount || 0),
        0,
      );
      return due - totalReturn;
    };

    (chicksorders || []).forEach((sor, orderIdx) => {
      const dealer = sor?.dealer;
      const dealerId = dealer?.id;
      if (!Number.isInteger(dealerId)) return;

      if (!m.has(dealerId)) {
        m.set(dealerId, {
          dealerId,
          dealerName: dealer?.tradeName || "N/A",
          dealerCode: dealer?.dealerCode || "N/A",
          orders: [],
          totalAmount: 0,
          totalDue: 0,
          details: [], // now JSX blocks
        });
      }
      const g = m.get(dealerId);
      g.orders.push(sor);

      g.totalAmount += saleTotalOfOrder(sor);
      g.totalDue += dueTotalOfOrder(sor);

      // --- Build JSX lines (sales + returns) ---
      const soldLines = (sor.chicks_details || []).map((d, i) => {
        const name = d?.product?.shortName || d?.product?.productName || "N/A";
        return (
          <div key={`s-${orderIdx}-${i}`}>
            {i + 1}. {name}: {d?.saleQty || 0} Pcs ({d?.boxQty || 0} Box) *{" "}
            {d?.salePrice || 0}/-
          </div>
        );
      });

      // sales totals (only sold)
      const sTotalPcs =
        (sor.chicks_details || []).reduce(
          (s, d) => s + (Number(d.saleQty) || 0),
          0,
        ) || 0;
      const sTotalBox =
        (sor.chicks_details || []).reduce(
          (s, d) => s + (Number(d.boxQty) || 0),
          0,
        ) || 0;

      // returns list + returns total
      const rTotalPcs =
        (sor.chicks_returns || []).reduce(
          (s, r) => s + (Number(r?.return_qty ?? r?.rQty) || 0),
          0,
        ) || 0;
      const rTotalBox =
        (sor.chicks_returns || []).reduce(
          (s, r) => s + (Number(r?.return_box_qty ?? r?.rBoxQty) || 0),
          0,
        ) || 0;

      const returnsSection =
        (sor.chicks_returns || []).length > 0 ? (
          <div className="mt-1">
            {/* centered heading */}
            <div
              style={{ color: "#dc2626", fontWeight: 800, textAlign: "center" }}
            >
              Return
            </div>

            {(sor.chicks_returns || []).map((r, j) => {
              const rName = r?.product?.productName || "N/A";
              const rQty = r?.return_qty ?? r?.rQty ?? 0;
              const rBox = r?.return_box_qty ?? r?.rBoxQty ?? 0;
              const rRate = r?.sale_price ?? r?.salePrice ?? 0;
              return (
                <div
                  key={`r-${orderIdx}-${j}`}
                  style={{ color: "#dc2626", fontWeight: 700 }}
                >
                  {j + 1}. {rName}: {rQty} Pcs ({rBox} Box) * {rRate}/-
                </div>
              );
            })}

            {/* return total (red) */}
            <div style={{ color: "#dc2626", fontWeight: 800 }}>
              # Return Total: {rTotalPcs} Pcs ({Number(rTotalBox).toFixed(2)}{" "}
              Box)
            </div>
          </div>
        ) : null;

      // push block: sales lines -> sales total -> returns section
      if (soldLines.length || returnsSection) {
        g.details.push(
          <div key={`blk-${dealerId}-${orderIdx}`} className="mb-2 text-left">
            <div className="font-semibold">
              @ {sectorLabel(sor?.sector, "N/A")}
            </div>
            {soldLines}

            {/* sales total BEFORE returns */}
            <div className="font-semibold">
              # Total: {sTotalPcs} Pcs ({Number(sTotalBox).toFixed(2)} Box)
            </div>

            {returnsSection}
          </div>,
        );
      }
    });

    return Array.from(m.values()).sort((a, b) =>
      (a.dealerName || "").localeCompare(b.dealerName || ""),
    );
  }, [chicksorders]);

  useEffect(() => {
    fetchSalesOrders(searchParams);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    fetchProductionTotal(searchParams);
  }, [searchParams]);

  // 2) dealerIds
  const dealerIds = useMemo(() => {
    return Array.from(
      new Set(
        (chicksorders || [])
          .map((s) => s?.dealer?.id)
          .filter((id) => Number.isInteger(id)),
      ),
    );
  }, [chicksorders]);

  // 3) bulk fetch statements
  useEffect(() => {
    if (!dealerIds.length) {
      setDealerStmtMap({});
      return;
    }
    const svc = new DealerClosingBalanceService();
    let cancelled = false;

    (async () => {
      try {
        const data = await svc.getDealerPaymentStatementsBulk(dealerIds);
        if (!cancelled) setDealerStmtMap(data || {});
      } catch (e) {
        if (!cancelled) setDealerStmtMap({});
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dealerIds]);

  const handlePrint = () => window.print();

  // grouped sales details (unchanged)
  const groupedSalesDetails = useMemo(() => {
    const acc = {};
    (chicksorders || []).forEach((sor) => {
      sor.chicks_details?.forEach((detail) => {
        const productName = detail.product?.productName || "N/A";
        if (!acc[productName]) {
          acc[productName] = { saleQty: 0, boxQty: 0, totalPrice: 0 };
        }
        acc[productName].saleQty += Number(detail.saleQty) || 0;
        acc[productName].boxQty += Number(detail.boxQty) || 0;
        acc[productName].totalPrice +=
          (Number(detail.saleQty) || 0) * (Number(detail.salePrice) || 0);
      });
      sor.chicks_returns?.forEach((ret) => {
        const productName = ret.product?.productName || "N/A";
        if (!acc[productName]) {
          acc[productName] = { saleQty: 0, boxQty: 0, totalPrice: 0 };
        }
        acc[productName].saleQty -= Number(ret.return_qty) || 0;
        acc[productName].boxQty -= Number(ret.return_box_qty) || 0;
        acc[productName].totalPrice -=
          (Number(ret.return_qty) || 0) * (Number(ret.sale_price) || 0);
      });
    });
    return acc;
  }, [chicksorders]);

  //
  const salesBySector = useMemo(() => {
    const acc = {};

    (chicksorders || []).forEach((order) => {
      const sectorKey = sectorGroupKey(order?.sector);

      if (!acc[sectorKey]) {
        acc[sectorKey] = 0;
      }

      // Sales Qty
      const soldQty = (order?.chicks_details || []).reduce(
        (sum, d) => sum + (Number(d?.saleQty) || 0),
        0,
      );

      // Return Qty
      const returnQty = (order?.chicks_returns || []).reduce(
        (sum, r) => sum + (Number(r?.return_qty ?? r?.rQty) || 0),
        0,
      );

      acc[sectorKey] += soldQty - returnQty;
    });

    return acc;
  }, [chicksorders]);

  const sectorProductionSalesSummary = useMemo(() => {
    const sectorKeys = Array.from(
      new Set([
        ...Object.keys(productionBySector || {}),
        ...Object.keys(salesBySector || {}),
      ]),
    );

    return sectorKeys
      .map((sectorKey) => {
        const production = Number(productionBySector?.[sectorKey] || 0);
        const sales = Number(salesBySector?.[sectorKey] || 0);

        return {
          sectorKey,
          sectorName: sectorGroupLabel(sectorKey),
          production,
          sales,
          unsold: production - sales,
        };
      })
      .sort((a, b) => a.sectorName.localeCompare(b.sectorName));
  }, [productionBySector, salesBySector]);
  //

  const overallTotalQty = useMemo(
    () => Object.values(groupedSalesDetails).reduce((a, p) => a + p.saleQty, 0),
    [groupedSalesDetails],
  );

  const unsoldQty = productionQty - overallTotalQty;

  const overallTotalBoxQty = useMemo(
    () => Object.values(groupedSalesDetails).reduce((a, p) => a + p.boxQty, 0),
    [groupedSalesDetails],
  );

  /* ---------- NEW: Sales-Details grouping & subtotal AVP ---------- */

  // group serial order
  const GROUP_ORDER = ["Broiler", "Layer", "Color", "Cock", "Others"];

  // product name → group
  const groupKeyFromName = (name = "") => {
    const s = String(name).toLowerCase();
    if (/\bcock\b/.test(s)) return "Cock";
    if (/\bbroiler\b/.test(s) || /\bross\b/.test(s)) return "Broiler";
    if (/\bcolor\b/.test(s) || /\bsasso\b/.test(s) || /\bhubbard\b/.test(s))
      return "Color";
    if (/\blayer\b/.test(s)) return "Layer";
    if ((/\bdekalb\b/.test(s) || /\bshaver\b/.test(s)) && !/\bcock\b/.test(s))
      return "Layer";
    return "Others";
  };

  const sortedProducts = useMemo(() => {
    const rows = Object.entries(groupedSalesDetails).map(
      ([productName, p]) => ({
        productName,
        ...p,
        group: groupKeyFromName(productName),
      }),
    );
    rows.sort((a, b) => {
      const ai = GROUP_ORDER.indexOf(a.group);
      const bi = GROUP_ORDER.indexOf(b.group);
      if (ai !== bi) return ai - bi;
      return a.productName.localeCompare(b.productName);
    });
    return rows;
  }, [groupedSalesDetails]);

  const groupTotals = useMemo(() => {
    const init = () => ({ saleQty: 0, boxQty: 0, totalPrice: 0 });
    const sums = Object.fromEntries(GROUP_ORDER.map((g) => [g, init()]));
    sortedProducts.forEach((r) => {
      const g = sums[r.group] || (sums[r.group] = init());
      g.saleQty += Number(r.saleQty) || 0;
      g.boxQty += Number(r.boxQty) || 0;
      g.totalPrice += Number(r.totalPrice) || 0;
    });
    const withAvp = (o) => ({
      ...o,
      avp: o.saleQty > 0 ? o.totalPrice / o.saleQty : null,
    });
    const result = {};
    GROUP_ORDER.forEach((k) => (result[k] = withAvp(sums[k])));
    const overall = withAvp(
      Object.values(sums).reduce(
        (a, b) => ({
          saleQty: a.saleQty + b.saleQty,
          boxQty: a.boxQty + b.boxQty,
          totalPrice: a.totalPrice + b.totalPrice,
        }),
        { saleQty: 0, boxQty: 0, totalPrice: 0 },
      ),
    );
    return { ...result, Overall: overall };
  }, [sortedProducts]);

  /* ---------- payments/closing ---------- */

  const paymentsSumByDealer = (dealerId) => {
    const payments = dealerStmtMap?.[dealerId]?.chicks?.payments || [];
    return payments
      .filter((p) => ["0", "1"].includes(String(p.status)))
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  };

  const closingForDealer = (g) => {
    const prevBalance = Number(
      dealerStmtMap?.[g.dealerId]?.chicks?.closing || 0,
    );
    const pay = paymentsSumByDealer(g.dealerId);
    return includeAllTotals
      ? prevBalance + g.totalAmount - pay
      : prevBalance - pay;
  };

  const totalAmountAll = useMemo(
    () => dealerGroups.reduce((s, g) => s + g.totalAmount, 0),
    [dealerGroups],
  );
  const totalDueAll = useMemo(
    () => dealerGroups.reduce((s, g) => s + g.totalDue, 0),
    [dealerGroups],
  );
  const paymentsTotalAll = useMemo(
    () => dealerGroups.reduce((s, g) => s + paymentsSumByDealer(g.dealerId), 0),
    [dealerGroups, dealerStmtMap],
  );
  const closingTotalAll = useMemo(
    () => dealerGroups.reduce((s, g) => s + closingForDealer(g), 0),
    [dealerGroups, dealerStmtMap, includeAllTotals],
  );

  // Date range
  const dateRangeText = React.useMemo(() => {
    const s = searchParams.get("start");
    const e = searchParams.get("end");

    const fmt = (d) => dayjs(d).format("MMMM D, YYYY");
    const hasValid = (d) => !!d && dayjs(d).isValid();

    if (hasValid(s) && hasValid(e)) return `${fmt(s)} - ${fmt(e)}`;
    if (hasValid(s)) return fmt(s);
    if (hasValid(e)) return fmt(e);
    return "";
  }, [searchParams]);

  return (
    <div className="text-black bg-white">
      <style>
        {`
          body { background-color: white !important; color: black !important; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid black; padding: 8px; text-align: left; vertical-align: top; }
          th { background-color: #f4f4f4; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          tr:nth-child(odd) { background-color: white; }
          @media print { .print\\:hidden { display: none !important; } }
        `}
      </style>

      {/* Action Buttons */}
      <div className="mb-4 flex gap-4 print:hidden">
        <Button
          onClick={handlePrint}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/chicks-orders">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      {/* Letter Head */}
      <LetterHead />
      <h2
        className="mb-2 text-center text-xl font-bold"
        style={{ color: "#000000", fontWeight: "bold" }}
      >
        Chicks Sales Statement
      </h2>

      {dateRangeText && (
        <p className="print:text-black mb-4 text-center text-sm font-bold">
          {dateRangeText}
        </p>
      )}

      {/* Table */}
      <table className="mt-4 text-center">
        <thead>
          <tr>
            <th>ID</th>
            <th>S ID & S Point</th>
            <th>INV&DUE Date</th>
            <th>Dealer</th>
            <th>Previous B</th>

            <Renderer permissions={[permissions.chicksSale.salesDetails]}>
              <th className="text-center">Sales Details</th>
            </Renderer>

            <th>
              <div className="flex items-center justify-between gap-2">
                <div className="text-left">
                  <div>Total Amount</div>
                </div>
                <input
                  type="checkbox"
                  checked={includeAllTotals}
                  onChange={() => setIncludeAllTotals((v) => !v)}
                />
              </div>
            </th>

            <th>Due Amount</th>
            <th>Payments</th>
            <th>Closing A</th>
            <th>Sales P</th>
            <th className="min-w-[80px] text-xs">Status</th>
          </tr>
        </thead>

        <tbody>
          {dealerGroups.map((g, idx) => {
            const prevBalance = Number(
              dealerStmtMap?.[g.dealerId]?.chicks?.closing || 0,
            );
            const closing = closingForDealer(g);

            return (
              <tr key={g.dealerId ?? idx}>
                <td>{idx + 1}</td>

                <td className="w-[18%] min-w-[150px] text-xs">
                  <div>
                    <strong>S ID:</strong>{" "}
                    {Array.from(new Set(g.orders.map((o) => o.chicksId))).join(
                      ", ",
                    ) || "N/A"}
                  </div>
                  <div>
                    <strong>SPoints:</strong>{" "}
                    {Array.from(
                      new Set(
                        g.orders.map((o) => o?.sector?.name).filter(Boolean),
                      ),
                    ).join(", ") || "N/A"}
                  </div>
                  <div>
                    <strong>Dates:</strong>{" "}
                    {Array.from(
                      new Set(
                        g.orders.map((o) =>
                          dayjs(o.invoiceDate).format("DD-MM-YYYY"),
                        ),
                      ),
                    ).join(", ")}
                  </div>
                </td>

                <td className="w-[14%] min-w-[120px] text-xs">
                  <strong>Inv:</strong>{" "}
                  {(() => {
                    const ds = g.orders
                      .map((o) => dayjs(o.invoiceDate))
                      .filter((d) => d.isValid());
                    if (!ds.length) return "N/A";
                    const min = dayjs.min(ds).format("DD-MM-YYYY");
                    const max = dayjs.max(ds).format("DD-MM-YYYY");
                    return min === max ? min : `${min} → ${max}`;
                  })()}
                  <br />
                  <strong>Due:</strong>{" "}
                  {(() => {
                    const ds = g.orders
                      .map((o) => dayjs(o.dueDate))
                      .filter((d) => d.isValid());
                    if (!ds.length) return "N/A";
                    const min = dayjs.min(ds).format("DD-MM-YYYY");
                    const max = dayjs.max(ds).format("DD-MM-YYYY");
                    return min === max ? min : `${min} → ${max}`;
                  })()}
                </td>

                {/* Dealer column – a bit narrower now */}
                <td className="w-[16%] min-w-[140px] text-left">{`${g.dealerName} (${g.dealerCode})`}</td>

                <td className="text-center font-semibold">
                  {prevBalance.toFixed(2)}
                </td>

                <Renderer permissions={[permissions.chicksSale.salesDetails]}>
                  {/* Sales Details column – wider now */}
                  <td className="w-[30%] min-w-[320px] text-left text-xs">
                    {g.details.length ? g.details : "-"}
                  </td>
                </Renderer>

                <td className="w-[10%]">{g.totalAmount.toFixed(2)}</td>
                <td className="w-[10%]">{g.totalDue.toFixed(2)}</td>

                <DealerChicksStatement
                  dealerId={g.dealerId}
                  stmtMap={dealerStmtMap}
                />

                <td className="text-center font-semibold">
                  {closing.toFixed(2)}
                </td>
                <td className="min-w-[100px] text-xs">
                  {Array.from(
                    new Set(
                      g.orders
                        .map((o) => o?.employee?.employeeName)
                        .filter(Boolean),
                    ),
                  ).join(", ") || "N/A"}
                </td>
                <td className="min-w-[80px] text-xs">
                  {Array.from(new Set(g.orders.map((o) => o.status))).join(
                    ", ",
                  ) || "N/A"}
                </td>
              </tr>
            );
          })}

          {/* ---------- Bottom Totals Row (column-wise) ---------- */}
          <tr className="border border-slate-600 font-semibold dark:border-slate-700">
            <td colSpan={6} className="pr-2 text-right">
              Totals →
            </td>
            <td className="text-center">{totalAmountAll.toFixed(2)}</td>
            <td className="text-center">{totalDueAll.toFixed(2)}</td>
            <td className="text-center">{paymentsTotalAll.toFixed(2)}</td>
            <td className="text-center">{closingTotalAll.toFixed(2)}</td>
            <td></td>
          </tr>
        </tbody>
      </table>

      {/* Bottom Summary */}
      <div className="mt-4 flex gap-4">
        {/* Left: Sales Details (40%) */}
        <div className="w-2/5 text-sm">
          <h6
            className="mb-2 text-center font-bold"
            style={{ color: "#16a34a", fontWeight: "bold", fontSize: "16px" }}
          >
            Sales Details
          </h6>
          <Renderer permissions={[permissions.chicksSale.salesDetails]}>
            <table className="w-full table-auto border">
              <tbody>
                {["Broiler", "Layer", "Color", "Cock", "Others"].map((grp) => {
                  const rows = sortedProducts.filter((r) => r.group === grp);
                  const sum = groupTotals[grp];
                  if (!rows.length && (!sum || sum.saleQty === 0)) return null;

                  return (
                    <Fragment key={grp}>
                      {rows.map(
                        ({ productName, saleQty, boxQty, totalPrice }) => (
                          <tr key={productName} className="font-bold">
                            <td colSpan="3">
                              {productName}:{saleQty} Pcs ({boxQty}) Box
                            </td>
                            <td>
                              AVP:{" "}
                              {saleQty > 0
                                ? (totalPrice / saleQty).toFixed(2)
                                : "N/A"}
                              /-
                            </td>
                          </tr>
                        ),
                      )}

                      {/* group total row – green highlight */}
                      <tr
                        className="font-bold"
                        style={{
                          backgroundColor: "#dcfce7",
                          color: "#166534",
                        }}
                      >
                        <td
                          colSpan="3"
                          style={{ borderTop: "2px solid #16a34a" }}
                        >
                          {grp} Total: {sum.saleQty} Pcs (
                          {sum.boxQty.toFixed(2)} Box)
                        </td>
                        <td style={{ borderTop: "2px solid #16a34a" }}>
                          AVP: {sum.avp != null ? sum.avp.toFixed(2) : "N/A"}/-
                        </td>
                      </tr>

                      <tr>
                        <td
                          colSpan="4"
                          style={{ height: 6, padding: 0, border: 0 }}
                        ></td>
                      </tr>
                    </Fragment>
                  );
                })}

                {/* One row: total qty + overall AVP */}
                <tr className="font-bold">
                  <td
                    colSpan="4"
                    style={{ textAlign: "center", borderTop: "2px solid #000" }}
                  >
                    Total Quantity: {overallTotalQty} Pcs (
                    {overallTotalBoxQty.toFixed(2)} Box ){"  —  "}
                    Overall AVP:{" "}
                    {groupTotals.Overall.avp != null
                      ? groupTotals.Overall.avp.toFixed(2)
                      : "N/A"}
                    /-
                  </td>
                </tr>
                {/*  */}
                {/*  */}

                {/* Production vs Sales Summary */}
                <tr>
                  <td
                    colSpan="4"
                    style={{
                      padding: "0",
                      borderTop: "2px solid #000",
                    }}
                  >
                    <table
                      className="w-full"
                      style={{
                        borderCollapse: "collapse",
                        fontSize: "14px",
                      }}
                    >
                      <tbody>
                        {/* Header */}
                        <tr>
                          <td
                            colSpan="4"
                            style={{
                              padding: "7px 8px",
                              backgroundColor: "#f4f4f4",
                              borderLeft: "none",
                              borderRight: "none",
                            }}
                          >
                            <div
                              style={{
                                textAlign: "center",
                                width: "100%",
                              }}
                            >
                              <div
                                style={{
                                  fontWeight: 800,
                                  fontSize: "15px",
                                  lineHeight: "1.2",
                                }}
                              >
                                Production vs Sales Summary
                              </div>

                              <div
                                style={{
                                  marginTop: "3px",
                                  fontWeight: 700,
                                  fontSize: "13px",
                                  lineHeight: "1.2",
                                }}
                              >
                                {dateRangeText}
                              </div>
                            </div>
                          </td>
                        </tr>

                        {/* Sector Wise */}
                        {sectorProductionSalesSummary.map((row) => (
                          <tr key={row.sectorKey}>
                            <td
                              colSpan="2"
                              style={{
                                fontWeight: 700,
                                fontSize: "14px",
                                padding: "8px",
                              }}
                            >
                              {row.sectorName}
                            </td>

                            <td
                              colSpan="2"
                              style={{
                                textAlign: "right",
                                fontSize: "14px",
                                padding: "8px",
                                whiteSpace: "nowrap",
                              }}
                            >
                              <strong>{row.production.toLocaleString()}</strong>{" "}
                              Production
                              {" − "}
                              <strong>{row.sales.toLocaleString()}</strong> Net
                              Sales
                              {" = "}
                              <strong
                                style={{
                                  color: row.unsold < 0 ? "#dc2626" : "#166534",
                                }}
                              >
                                {row.unsold.toLocaleString()} Pcs Unsold
                              </strong>
                            </td>
                          </tr>
                        ))}

                        {/* Grand Total */}
                        <tr
                          style={{
                            backgroundColor: "#dcfce7",
                            color: "#166534",
                          }}
                        >
                          <td
                            colSpan="2"
                            style={{
                              fontWeight: 800,
                              fontSize: "14px",
                              padding: "8px",
                              borderTop: "2px solid #16a34a",
                            }}
                          >
                            GRAND TOTAL
                          </td>

                          <td
                            colSpan="2"
                            style={{
                              textAlign: "right",
                              fontWeight: 700,
                              fontSize: "14px",
                              padding: "8px",
                              borderTop: "2px solid #16a34a",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {productionQty.toLocaleString()} Production
                            {" − "}
                            {overallTotalQty.toLocaleString()} Net Sales
                            {" = "}
                            <strong style={{ fontWeight: 900 }}>
                              {(
                                productionQty - overallTotalQty
                              ).toLocaleString()}{" "}
                              Pcs Unsold
                            </strong>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>

                {/*  */}
              </tbody>
            </table>
          </Renderer>
        </div>

        {/* Right: Sales Returns (60%) */}
        <div className="w-3/5 text-sm">
          <h6
            className="mb-2 text-center font-bold"
            style={{ color: "#dc2626", fontWeight: "bold", fontSize: "16px" }}
          >
            Sales Returns
          </h6>
          <Renderer permissions={[permissions.chicksSale.salesReturns]}>
            <table className="w-full table-auto border">
              <thead>
                <tr>
                  <th className="text-center">Id</th>
                  <th className="text-center">Date</th>
                  <th className="text-center">Dealer</th>
                  <th className="text-center">Product</th>
                  <th className="text-center">Qty</th>
                  <th className="text-center">Price</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(returns).length > 0 ? (
                  Object.entries(returns).map(([key, returnsArray]) => {
                    if (
                      Array.isArray(returnsArray) &&
                      returnsArray.length > 0
                    ) {
                      const common = returnsArray[0];

                      return (
                        <tr key={key}>
                          <td>
                            <strong>S:</strong>{" "}
                            {common.chicks_order_code || "N/A"}
                            <br />
                            <strong>R:</strong> {common.saleReturnId || "N/A"}
                          </td>

                          <td>
                            <strong>In:</strong>{" "}
                            {dayjs(common.invoiceDate).format("DD-MM-YYYY")}
                            <br />
                            <strong>Re:</strong>{" "}
                            {dayjs(common.returnDate).format("DD-MM-YYYY")}
                          </td>

                          <td>{common.dealername || "N/A"}</td>

                          <td colSpan={3}>
                            <table className="w-full border-collapse border">
                              <tbody>
                                {returnsArray.map((ret, index) => (
                                  <tr key={`${ret.productId}-${index}`}>
                                    <td>{ret.productName}</td>
                                    <td>
                                      <strong>S:</strong> {ret.sQty} Pcs (
                                      {ret.boxQty} Box)
                                      <br />
                                      <strong>R:</strong> {ret.rQty} Pcs (
                                      {ret.rBoxQty} Box)
                                    </td>
                                    <td>
                                      <div>
                                        <strong>Sale Price:</strong>{" "}
                                        {ret.salePrice ?? "N/A"}
                                      </div>
                                      <div>
                                        {ret.totalAmount != null &&
                                        ret.totalReturnAmount != null ? (
                                          <>
                                            <strong>Statement:</strong>
                                            <br />
                                            {parseFloat(
                                              ret.totalAmount,
                                            ).toFixed(2)}{" "}
                                            (Total) -{" "}
                                            {parseFloat(
                                              ret.totalReturnAmount,
                                            ).toFixed(2)}{" "}
                                            (Return) ={" "}
                                            <strong>
                                              {(
                                                parseFloat(ret.totalAmount) -
                                                parseFloat(
                                                  ret.totalReturnAmount,
                                                )
                                              ).toFixed(2)}
                                            </strong>
                                          </>
                                        ) : (
                                          "N/A"
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </td>
                        </tr>
                      );
                    }
                    return (
                      <tr key={key}>
                        <td colSpan="6">Invalid returns data for key: {key}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6">No returns data available</td>
                  </tr>
                )}
              </tbody>
            </table>
          </Renderer>
        </div>
      </div>
    </div>
  );
}
