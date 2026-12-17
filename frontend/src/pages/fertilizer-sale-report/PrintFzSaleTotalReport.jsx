import React, { useState, useEffect, useMemo } from "react";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import FeedDashboardService from "@/services/FeedDashboardService";
import { Link, useSearchParams } from "react-router-dom";
import EmployeeService from "@/services/EmployeeService";

const PrintFzSaleTotalReport = () => {
  const [searchParams] = useSearchParams();

  const [reportData, setReportData] = useState([]); // sales rows (array)
  const [returnsMap, setReturnsMap] = useState({}); // grouped returns
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState([]);

  const filters = {
    sectorId: searchParams.get("sectorId") || "",
    productId: searchParams.get("productId") || "",
    salesPerson: searchParams.get("salesPerson") || "",
    dealerId: searchParams.get("dealerId") || "",
    startDate: searchParams.get("startDate") || "",
    endDate: searchParams.get("endDate") || "",
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const feedService = new FeedDashboardService();
        const employeeService = new EmployeeService();

        const [res, empData] = await Promise.all([
          feedService.getFertilizerOrderSummary({
            ...filters,
            page: 1,
            limit: 1000,
          }),
          employeeService.getSalesEmpList(),
        ]);

        const rows = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.data)
            ? res.data.data
            : Array.isArray(res)
              ? res
              : [];

        setReportData(rows);
        setReturnsMap(res?.returns ?? res?.data?.returns ?? {});

        setEmployees(
          (empData || []).map((e) => ({
            label: e?.employeeName,
            value: e?.employeeId,
          })),
        );
      } catch (e) {
        console.error("Print feed summary load error:", e);
      } finally {
        setLoading(false);
      }
    })();
  }, [searchParams]); // filters derive from searchParams

  const employeeMap = useMemo(() => {
    const m = {};
    employees.forEach((e) => (m[e.value] = e.label));
    return m;
  }, [employees]);

  // --------- Safe rows (array) ----------
  const rows = Array.isArray(reportData) ? reportData : [];

  // --------- Sales totals ----------
  const totalQty = useMemo(
    () =>
      rows.reduce((sum, item) => {
        const w = Number(item.sizeOrWeight);
        const q = Number(item.total_qty);
        return sum + (w > 0 ? q / w : 0);
      }, 0),
    [rows],
  );

  const totalAmount = useMemo(
    () =>
      rows.reduce((sum, item) => {
        const w = Number(item.sizeOrWeight);
        const q = Number(item.total_qty);
        const p = Number(item.salePrice);
        return sum + (w > 0 ? (q / w) * p : 0);
      }, 0),
    [rows],
  );

  const averagePrice = useMemo(
    () => (totalQty > 0 ? (totalAmount / totalQty).toFixed(2) : "0.00"),
    [totalQty, totalAmount],
  );

  // --------- Returns (rows + totals) ----------
  const returnRows = useMemo(() => {
    const list = Object.values(returnsMap || {}).flat() || [];
    return list.map((r) => {
      const size = Number(r?.sizeOrWeight) || 0;
      const bags =
        Number(r?.rBagQty ?? (size > 0 ? Number(r?.rQty) / size : 0)) || 0;
      const price = Number(r?.salePrice) || 0;
      return { ...r, _bags: bags, _amount: bags * price };
    });
  }, [returnsMap]);

  const returnTotals = useMemo(() => {
    let bags = 0,
      amount = 0;
    returnRows.forEach((r) => {
      bags += r._bags;
      amount += r._amount;
    });
    return { bags, amount };
  }, [returnRows]);

  // --------- Net after returns ----------
  const netQty = Math.max(0, totalQty - returnTotals.bags);
  const netAmount = Math.max(0, totalAmount - returnTotals.amount);
  const netAveragePrice = useMemo(
    () => (netQty > 0 ? (netAmount / netQty).toFixed(2) : "0.00"),
    [netQty, netAmount],
  );

  // --------- Grouping for the lower section (optional) ----------
  const productWiseReport = useMemo(() => {
    const grouped = {};
    rows.forEach((item) => {
      const productName = item.productname;
      const date = dayjs(item.invoice_date).format("DD/MM/YYYY");
      grouped[productName] ??= {};
      grouped[productName][date] ??= [];
      grouped[productName][date].push(item);
    });
    return grouped;
  }, [rows]);

  return (
    <div className="print-black">
      <style>{`
        @media print {
          body{color:black!important;background:white!important}
          .print-black{color:black!important}
          table,th,td{color:black!important;border-color:black!important}
        }
      `}</style>

      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => window.print()}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/fz-sale-total-report">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <br />
      <h6 className="print-black">Total Fertilizer Sale Report</h6>
      <br />

      {loading ? (
        <p>Loading...</p>
      ) : (
        <>
          {/* Main table */}
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead className="text-sm">
              <tr>
                <th className="border p-2">SN</th>
                <th className="border p-2">Sector</th>
                <th className="border p-2">Dealer</th>
                <th className="border p-2">Product</th>
                <th className="border p-2">Date</th>
                <th className="border p-2">SP</th>
                <th className="border p-2">Qty(Bags)</th>
                <th className="border p-2">Price</th>
                <th className="border p-2">Total</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {rows.map((item, idx) => (
                <tr key={idx}>
                  <td className="border p-2 text-center">{idx + 1}</td>
                  <td className="border p-2 text-center">
                    {item.salespointname}
                  </td>
                  <td className="border p-2 text-center">{item.dealername}</td>
                  <td className="border p-2 text-center">{item.productname}</td>
                  <td className="border p-2 text-center">
                    {dayjs(item.invoice_date).format("DD/MM/YYYY")}
                  </td>
                  <td className="border p-2 text-center">
                    {employeeMap[item.salesPerson] || "N/A"}
                  </td>
                  <td className="border p-2 text-center">
                    {item.sizeOrWeight > 0
                      ? (item.total_qty / item.sizeOrWeight).toFixed(2)
                      : Number(item.total_qty || 0).toFixed(2)}
                  </td>
                  <td className="border p-2 text-center">
                    {Number(item.salePrice || 0).toFixed(2)}
                  </td>
                  <td className="border p-2 text-center">
                    {item.sizeOrWeight > 0
                      ? (
                          (item.total_qty / item.sizeOrWeight) *
                          Number(item.salePrice)
                        ).toFixed(2)
                      : Number(item.total_qty || 0).toFixed(2)}
                  </td>
                </tr>
              ))}

              {rows.length > 0 && (
                <>
                  {/* Gross Total (text-xs just like your list rows) */}
                  <tr className="text-center text-xs">
                    <td
                      colSpan="6"
                      className="border p-2 text-right font-semibold"
                    >
                      Gross Total:
                    </td>
                    <td className="border p-2 font-semibold">
                      {totalQty.toFixed(2)} bags
                    </td>
                    <td className="border p-2 font-semibold">
                      {averagePrice} Tk
                    </td>
                    <td className="border p-2 font-semibold">
                      {totalAmount.toFixed(2)} Tk
                    </td>
                  </tr>

                  {/* Net After Returns (same small text size) */}
                  <tr className="text-center text-xs">
                    <td
                      colSpan="6"
                      className="border p-2 text-right font-semibold"
                    >
                      Total (After Returns):
                    </td>
                    <td className="border p-2 font-semibold">
                      {netQty.toFixed(2)} bags
                    </td>
                    <td className="border p-2 font-semibold">
                      {netAveragePrice} Tk
                    </td>
                    <td className="border p-2 font-semibold">
                      {netAmount.toFixed(2)} Tk
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>

          {/* Returns section for print */}
          <div className="mt-6">
            <h6 className="mb-2 text-sm font-semibold">
              Returns (deducted from totals)
            </h6>
            <table className="w-full table-auto border-collapse border border-gray-300">
              <thead className="text-xs">
                <tr>
                  <th className="border p-2">Return ID</th>
                  <th className="border p-2">Return Date</th>
                  <th className="border p-2">Dealer</th>
                  <th className="border p-2">Product</th>
                  <th className="border p-2">Invoice Date</th>
                  <th className="border p-2">Qty (bags)</th>
                  <th className="border p-2">Sale P</th>
                  <th className="border p-2">Amount</th>
                </tr>
              </thead>
              <tbody className="text-xs">
                {returnRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="border p-2 text-center">
                      No returns.
                    </td>
                  </tr>
                ) : (
                  returnRows.map((r, i) => (
                    <tr key={i}>
                      <td className="border p-2 text-center">
                        {r.saleReturnId}
                      </td>
                      <td className="border p-2 text-center">
                        {dayjs(r.returnDate).format("DD/MM/YYYY")}
                      </td>
                      <td className="border p-2 text-center">{r.dealername}</td>
                      <td className="border p-2 text-center">
                        {r.productname}
                      </td>
                      <td className="border p-2 text-center">
                        {dayjs(r.invoiceDate).format("DD/MM/YYYY")}
                      </td>
                      <td className="border p-2 text-center">
                        {r._bags.toFixed(2)}
                      </td>
                      <td className="border p-2 text-center">
                        {Number(r.salePrice || 0).toFixed(2)}
                      </td>
                      <td className="border p-2 text-center">
                        {r._amount.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
                {/* Return totals */}
                <tr className="text-xs font-semibold">
                  <td colSpan="5" className="border p-2 text-right">
                    Return Totals:
                  </td>
                  <td className="border p-2 text-center">
                    {returnTotals.bags.toFixed(2)} bags
                  </td>
                  <td className="border p-2 text-center">—</td>
                  <td className="border p-2 text-center">
                    {returnTotals.amount.toFixed(2)} Tk
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Optional: grouped section untouched except it now uses "rows" safely */}
          {Object.entries(productWiseReport).map(
            ([productName, dateGroups], pIdx) => (
              <div key={pIdx} className="mb-6 mt-6">
                <h6 className="mb-2 text-left text-sm font-bold">
                  Product: {productName}
                </h6>

                {Object.entries(dateGroups).map(([date, items], dIdx) => {
                  const dQty = items.reduce((s, i) => {
                    const w = Number(i.sizeOrWeight),
                      q = Number(i.total_qty);
                    return s + (w > 0 ? q / w : 0);
                  }, 0);
                  const dSale = items.reduce((s, i) => {
                    const w = Number(i.sizeOrWeight),
                      q = Number(i.total_qty),
                      p = Number(i.salePrice);
                    return s + (w > 0 ? (q / w) * p : 0);
                  }, 0);
                  const dAvg = dQty > 0 ? (dSale / dQty).toFixed(2) : "0.00";

                  return (
                    <div key={dIdx} className="mb-4">
                      <h6 className="mb-2 text-left text-sm font-semibold">
                        Date: {date}
                      </h6>
                      <table className="mb-2 w-full table-auto border-collapse border border-gray-300">
                        <thead className="text-sm">
                          <tr>
                            <th className="border p-2">Dealer</th>
                            <th className="border p-2">Sales Person</th>
                            <th className="border p-2">Qty (Bag)</th>
                            <th className="border p-2">Sale Price</th>
                            <th className="border p-2">Total Sale</th>
                          </tr>
                        </thead>
                        <tbody className="text-sm">
                          {items.map((it, i) => {
                            const bag =
                              it.sizeOrWeight > 0
                                ? (it.total_qty / it.sizeOrWeight).toFixed(2)
                                : "0.00";
                            const totalTk =
                              it.sizeOrWeight > 0
                                ? (
                                    (it.total_qty / it.sizeOrWeight) *
                                    it.salePrice
                                  ).toFixed(2)
                                : "0.00";
                            return (
                              <tr key={i}>
                                <td className="border p-2 text-center">
                                  {it.dealername}
                                </td>
                                <td className="border p-2 text-center">
                                  {employeeMap[it.salesPerson] || "N/A"}
                                </td>
                                <td className="border p-2 text-center">
                                  {bag} bags
                                </td>
                                <td className="border p-2 text-center">
                                  {Number(it.salePrice || 0).toFixed(2)} Tk
                                </td>
                                <td className="border p-2 text-center">
                                  {totalTk} Tk
                                </td>
                              </tr>
                            );
                          })}
                          <tr className="font-bold">
                            <td colSpan="2" className="border p-2 text-right">
                              Total:
                            </td>
                            <td className="border p-2 text-center">
                              {dQty.toFixed(2)} bags
                            </td>
                            <td className="border p-2 text-center">
                              Avg: {dAvg} Tk
                            </td>
                            <td className="border p-2 text-center">
                              {dSale.toFixed(2)} Tk
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            ),
          )}
        </>
      )}
    </div>
  );
};

export default PrintFzSaleTotalReport;
