import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Link, useSearchParams } from "react-router-dom";

import FeedDashboardService from "@/services/FeedDashboardService";
import { sectorLabel } from "@/services/SectorService";
import useSectorCodeMap from "@/hooks/useSectorCodeMap";
import EmployeeService from "@/services/EmployeeService";

import LetterHead from "@/components/encaps/print/LetterHead";
import Button from "@/components/ui/Button";

const svc = new FeedDashboardService();

export default function PrintFeedDepotDetailReport() {
  const [searchParams] = useSearchParams();

  const N = (v) => Number(v || 0);
  const F2 = (v) => N(v).toFixed(2);
  const dayKey = (v) => (v ? dayjs(v).format("YYYY-MM-DD") : "");

  // Keep missing prices blank rather than turning them into 0.00.
  const priceOrNull = (value) =>
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
      ? null
      : Number(value);
  const printPrice = (value) => (value == null ? "—" : F2(value));

  const pArr = searchParams.getAll("productId[]");
  const pCsv = searchParams.get("productId") || "";
  const productIds = pArr.length
    ? pArr
    : pCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const spArr = searchParams.getAll("salesPerson[]");
  const spCsv = searchParams.get("salesPerson") || "";
  const salesPersons = spArr.length
    ? spArr
    : spCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const filters = {
    sectorId: searchParams.get("sectorId") || "",
    productId: productIds,
    salesPerson: salesPersons,
    dealerId: searchParams.get("dealerId") || "",
    startDate: searchParams.get("startDate") || "",
    endDate: searchParams.get("endDate") || "",
  };

  const [summaryMerged, setSummaryMerged] = useState([]);
  const [detail, setDetail] = useState([]);
  const [returnsByPBDS, setReturnsByPBDS] = useState({});
  const [employeeMap, setEmployeeMap] = useState({});
  const [loading, setLoading] = useState(false);

  // Detail rows only carry `salesPointId` + `salespointname`; the canonical
  // sector code is resolved from the sector master, never from the row id.
  const { codeFor } = useSectorCodeMap();

  const sectorText = (row, name, fallback = "N/A") =>
    sectorLabel({ name, sectorCode: codeFor(row) }, fallback);

  const pbdsKey = (o) => {
    const pid = String(o.productId ?? o.product_id ?? "");
    const dealer = String(o.dealerId ?? o.dealer_id ?? "");
    const sp = String(o.salesPerson ?? o.sales_person ?? "");
    const sector = String(o.salesPointId ?? o.sales_point_id ?? "");
    const invDate = dayKey(o.invoice_date ?? o.invoiceDate);
    return `${pid}::${dealer}::${sector}::${sp}::${invDate}`;
  };

  useEffect(() => {
    (async () => {
      try {
        const emp = await new EmployeeService().getSalesEmpList();
        const map = {};
        (emp || []).forEach((e) => {
          map[String(e.employeeId)] = e.employeeName;
        });
        setEmployeeMap(map);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await svc.getFeedDepotSummary({
          sectorId: filters.sectorId,
          productId: filters.productId,
          salesPerson: filters.salesPerson,
          dealerId: filters.dealerId,
          startDate: filters.startDate,
          endDate: filters.endDate,
        });

        const rows = Array.isArray(res?.detail)
          ? res.detail
          : Array.isArray(res?.detail?.data)
            ? res.detail.data
            : [];

        const withSp = rows.map((d) => {
          const id = String(d.salesPerson ?? d.sales_person ?? "");
          return {
            ...d,
            spLabel: employeeMap[id] || d.spLabel || d.spname || "N/A",
          };
        });
        setDetail(withSp);

        const rawReturns =
          res?.returns && typeof res.returns === "object"
            ? Object.values(res.returns).flat()
            : Array.isArray(res?.returns)
              ? res.returns
              : [];

        const byProduct = {};
        rawReturns.forEach((r) => {
          const pid = String(r.productId ?? r.product_id ?? "");
          if (!pid) return;
          const rbag = N(r.rBagQty);
          const ramt = N(r.rBagAmount);
          byProduct[pid] ??= { bag: 0, amt: 0 };
          byProduct[pid].bag += rbag;
          byProduct[pid].amt += ramt;
        });

        const byPBDS = {};
        rawReturns.forEach((r) => {
          const key = pbdsKey(r);
          const rbag = N(r.rBagQty);
          const ramt = N(r.rBagAmount);
          byPBDS[key] ??= { bag: 0, amt: 0 };
          byPBDS[key].bag += rbag;
          byPBDS[key].amt += ramt;
        });
        setReturnsByPBDS(byPBDS);

        const srcSummary = Array.isArray(res?.summary) ? res.summary : [];
        const merged = srcSummary.map((row) => {
          const pid = String(row.productId);
          const ret = byProduct[pid] || { bag: 0, amt: 0 };

          const tqb = N(
            row.total_bag_qty ?? row.total_qty_bag ?? row.total_qty,
          );
          const ta = N(row.total_amount);
          const avg = N(row.avg_price);

          return {
            ...row,
            total_qty_bag: tqb,
            avg_price_per_bag: avg,
            min_price: priceOrNull(row.min_price),
            max_price: priceOrNull(row.max_price),
            total_amount: ta,
            return_qty_bag: +ret.bag.toFixed(2),
            return_amount: +ret.amt.toFixed(2),
            net_qty_bag: +(tqb - ret.bag).toFixed(2),
            net_amount: +(ta - ret.amt).toFixed(2),
          };
        });

        setSummaryMerged(merged);
      } finally {
        setLoading(false);
      }
    })();
  }, [
    filters.sectorId,
    filters.productId.join(","),
    filters.salesPerson.join(","),
    filters.dealerId,
    filters.startDate,
    filters.endDate,
    employeeMap,
  ]);

  const chips = useMemo(() => {
    const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));
    const out = [];

    if (filters.sectorId) {
      out.push({
        k: "Depot",
        v: uniq(detail.map((d) => sectorText(d, d.salespointname, ""))).join(
          ", ",
        ),
      });
    }

    if (filters.productId.length) {
      out.push({
        k: "Product",
        v: uniq(detail.map((d) => d.productname)).join(", "),
      });
    }

    if (filters.salesPerson.length) {
      const names = filters.salesPerson
        .map((id) => employeeMap[String(id)])
        .filter(Boolean);

      const rowNames = uniq(detail.map((d) => d.spLabel || d.spname));

      out.push({
        k: "SalesPerson",
        v: uniq([...names, ...rowNames]).join(", ") || "N/A",
      });
    }

    if (filters.dealerId) {
      out.push({
        k: "Dealer",
        v: uniq(detail.map((d) => d.dealername)).join(", "),
      });
    }

    if (filters.startDate) {
      out.push({
        k: "From",
        v: dayjs(filters.startDate).format("DD/MM/YYYY"),
      });
    }

    if (filters.endDate) {
      out.push({
        k: "To",
        v: dayjs(filters.endDate).format("DD/MM/YYYY"),
      });
    }

    return out;
  }, [filters, detail, employeeMap]);

  const tableTotals = useMemo(() => {
    const t = {
      bag: 0,
      amount: 0,
      rbag: 0,
      ramount: 0,
      nbag: 0,
      namount: 0,
      avg: 0,
      minPrice: null,
      maxPrice: null,
    };

    summaryMerged.forEach((r) => {
      t.bag += N(r.total_qty_bag);
      t.amount += N(r.total_amount);
      t.rbag += N(r.return_qty_bag);
      t.ramount += N(r.return_amount);
      t.nbag += N(r.net_qty_bag);
      t.namount += N(r.net_amount);
      if (r.min_price != null) {
        t.minPrice =
          t.minPrice == null ? r.min_price : Math.min(t.minPrice, r.min_price);
      }
      if (r.max_price != null) {
        t.maxPrice =
          t.maxPrice == null ? r.max_price : Math.max(t.maxPrice, r.max_price);
      }
    });

    t.avg = t.bag > 0 ? t.amount / t.bag : 0;
    return t;
  }, [summaryMerged]);

  return (
    <div className="print-black">
      <style>{`@media print{body{color:black!important;background:white!important}.print-black{color:black!important}table,th,td{color:black!important;border-color:black!important}}`}</style>

      <LetterHead />

      <div className="mb-2 flex gap-4 print:hidden">
        <Button
          onClick={() => window.print()}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/feed-depot-total-report">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h2 className="mb-3 text-center text-lg font-bold">
        Total Feed Depot Details Report
      </h2>

      {chips.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {chips.map((c, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 rounded border px-3 py-1 text-xs"
            >
              <strong>{c.k}:</strong> {c.v}
            </span>
          ))}
        </div>
      )}

      <table className="mb-4 w-full border-collapse border text-sm">
        <thead>
          <tr>
            <th className="border p-2">#</th>
            <th className="border p-2">Product</th>
            <th className="border p-2">Qty (bag)</th>
            <th className="border p-2">Min/bag</th>
            <th className="border p-2">Avg/bag</th>
            <th className="border p-2">Max/bag</th>
            <th className="border p-2">Amount</th>
            <th className="border p-2">Return (bag)</th>
            <th className="border p-2">Return Amt</th>
            <th className="border p-2">Net (bag)</th>
            <th className="border p-2">Net Amount</th>
          </tr>
        </thead>
        <tbody>
          {summaryMerged.map((r, i) => (
            <tr key={i} className="text-center">
              <td className="border p-2">{i + 1}</td>
              <td className="border p-2 text-left">{r.productname}</td>
              <td className="border p-2">{F2(r.total_qty_bag)}</td>
              <td className="border p-2">{printPrice(r.min_price)}</td>
              <td className="border p-2">{F2(r.avg_price_per_bag)}</td>
              <td className="border p-2">{printPrice(r.max_price)}</td>
              <td className="border p-2">{F2(r.total_amount)}</td>
              <td className="border p-2">{F2(r.return_qty_bag)}</td>
              <td className="border p-2">{F2(r.return_amount)}</td>
              <td className="border p-2">{F2(r.net_qty_bag)}</td>
              <td className="border p-2">{F2(r.net_amount)}</td>
            </tr>
          ))}

          {summaryMerged.length > 0 && (
            <tr className="font-semibold">
              <td className="border p-2 text-right" colSpan={2}>
                Total:
              </td>
              <td className="border p-2 text-center">{F2(tableTotals.bag)}</td>
              <td className="border p-2 text-center">
                {printPrice(tableTotals.minPrice)}
              </td>
              <td className="border p-2 text-center">{F2(tableTotals.avg)}</td>
              <td className="border p-2 text-center">
                {printPrice(tableTotals.maxPrice)}
              </td>
              <td className="border p-2 text-center">
                {F2(tableTotals.amount)}
              </td>
              <td className="border p-2 text-center">{F2(tableTotals.rbag)}</td>
              <td className="border p-2 text-center">
                {F2(tableTotals.ramount)}
              </td>
              <td className="border p-2 text-center">{F2(tableTotals.nbag)}</td>
              <td className="border p-2 text-center">
                {F2(tableTotals.namount)}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <table className="w-full border-collapse border text-xs">
        <thead>
          <tr>
            <th className="border p-2">Depot</th>
            <th className="border p-2">Dealer</th>
            <th className="border p-2">Product</th>
            <th className="border p-2">Sale Date</th>
            <th className="border p-2">SP</th>
            <th className="border p-2">Qty (bag)</th>
            <th className="border p-2">Sale P</th>
            <th className="border p-2">Amt</th>
            <th className="border p-2">Return (bag)</th>
            <th className="border p-2">Return Amt</th>
          </tr>
        </thead>
        <tbody>
          {detail.map((d, idx) => {
            const ret = returnsByPBDS[pbdsKey(d)] || { bag: 0, amt: 0 };
            const bagQty = N(d.total_qty_bag ?? d.total_bag_qty);

            return (
              <tr key={idx} className="text-center">
                <td className="border p-2">
                  {sectorText(d, d.salespointname, "")}
                </td>
                <td className="border p-2">{d.dealername}</td>
                <td className="border p-2">{d.productname}</td>
                <td className="border p-2">
                  {dayjs(d.invoice_date).format("DD/MM/YYYY")}
                </td>
                <td className="border p-2">{d.spLabel || d.spname || "N/A"}</td>
                <td className="border p-2">{F2(bagQty)}</td>
                <td className="border p-2">{F2(d.salePrice)}</td>
                <td className="border p-2">{F2(d.total_amount)}</td>
                <td className="border p-2">{F2(ret.bag)}</td>
                <td className="border p-2">{F2(ret.amt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {loading && <div className="mt-4 text-center">Loading...</div>}
    </div>
  );
}
