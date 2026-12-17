import React, { useEffect, useMemo, useState } from "react";
import FeedDashboardService from "@/services/FeedDashboardService";
import dayjs from "dayjs";
import DealerService from "@/services/DealerService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import ProductService from "@/services/ProductService";
import Select from "react-select";
import Button from "@/components/ui/Button";
import { Link } from "react-router-dom";
// Redux...Auto Sidebar Collapsed
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

const feedService = new FeedDashboardService();

export default function FzSaleReport() {
  // Auto Sidebar Collapsed
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [products, setProducts] = useState([]);

  const [filters, setFilters] = useState({
    sectorId: "",
    productId: "",
    salesPerson: "",
    dealerId: "",
    startDate: "",
    endDate: "",
  });

  const [data, setData] = useState([]); // sales rows
  const [returnsMap, setReturnsMap] = useState({}); // keyed object of returns
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
  });
  const [loading, setLoading] = useState(false);

  const fetchData = async (page = 1) => {
    setLoading(true);
    try {
      const res = await feedService.getFertilizerOrderSummary({
        ...filters,
        page,
        limit: 1000,
      });

      // sales array – handle both shapes (res.data OR res.data.data)
      const sales = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res)
            ? res
            : [];

      setData(sales);

      // pagination – handle both shapes
      setPagination({
        current_page: res?.current_page ?? res?.data?.current_page ?? 1,
        last_page: res?.last_page ?? res?.data?.last_page ?? 1,
      });

      // returns – handle both shapes (root or under data)
      const rmap = res?.returns ?? res?.data?.returns ?? {};
      setReturnsMap(rmap || {});
    } catch (err) {
      console.error("Error loading feed order summary:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getSupplements = async () => {
    try {
      const secData = await new SectorService().getSectorFilterList();
      const empData = await new EmployeeService().getSalesEmpList();
      const dealData = await new DealerService().getFertilizerDealList();
      const proData = await new ProductService().getApprovedFzProducts();

      setSectors(
        secData?.map((sec) => ({
          // label: sectorLabel(sec),
          label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
          value: sec?.id,
        })),
      );

      // const filteredEmp = empData?.filter(
      //   (emp) => emp?.departmentName === "Sales & Marketing",
      // );
      // setEmployees(
      //   filteredEmp?.map((emp) => ({
      //     label: `${emp?.employeeName}`,
      //     value: emp?.employeeId,
      //   })),
      // );

      // Head Office-এর Sales & Marketing এবং Fertilizer Plant 1-এর employee
      const filteredEmp = (empData || []).filter((emp) => {
        const sectorName = String(emp?.sectorName || "")
          .trim()
          .toLowerCase();

        const departmentName = String(emp?.departmentName || "")
          .trim()
          .toLowerCase();

        return (
          (sectorName === "head office" &&
            departmentName === "sales & marketing") ||
          sectorName === "fertilizer plant 1"
        );
      });

      setEmployees(
        filteredEmp.map((emp) => ({
          label: `${emp?.employeeName} (${emp?.sectorName} - ${emp?.departmentName})`,
          value: emp?.employeeId,
        })),
      );

      // setEmployees(
      //   empData?.map((emp) => ({
      //     label: `${emp?.employeeName}`,
      //     value: emp?.employeeId,
      //   })),
      // );
      setDealers(
        dealData?.map((del) => ({
          label: `${del?.tradeName} (${del?.dealerCode})`,
          value: del?.id,
        })),
      );
      setProducts(
        proData?.map((pro) => ({ label: pro?.productName, value: pro?.id })),
      );
    } catch (err) {
      console.log(err);
    }
  };
  // useEffect(() => {
  //   getSupplements();
  // }, []);
  // --------------------------------------Auto Sidebar Collapsed--------------------------------------------
  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const employeeMap = useMemo(() => {
    const map = {};
    employees.forEach((emp) => {
      map[emp.value] = emp.label;
    });
    return map;
  }, [employees]);

  const handleChange = (e) =>
    setFilters({ ...filters, [e.target.name]: e.target.value });
  const handleSubmit = (e) => {
    e.preventDefault();
    fetchData(1);
  };

  // ---------- Totals (Sales) ----------
  const totalQty = useMemo(
    () =>
      data.reduce((sum, item) => {
        const weight = Number(item.sizeOrWeight);
        const qty = Number(item.total_qty);
        return sum + (weight > 0 ? qty / weight : 0);
      }, 0),
    [data],
  );

  const totalAmount = useMemo(
    () =>
      data.reduce((sum, item) => {
        const weight = Number(item.sizeOrWeight);
        const qty = Number(item.total_qty);
        const price = Number(item.salePrice);
        return sum + (weight > 0 ? (qty / weight) * price : 0);
      }, 0),
    [data],
  );

  // ---------- Returns (table + totals) ----------
  const returnRows = useMemo(() => {
    // returnsMap structure: { "<someKey>": [ rows... ], ... }
    const rows = Object.values(returnsMap || {}).flat() || [];
    return rows.map((r) => {
      const size = Number(r?.sizeOrWeight) || 0;
      // prefer rBagQty if present, otherwise derive from rQty/size
      const bags =
        Number(r?.rBagQty ?? (size > 0 ? Number(r?.rQty) / size : 0)) || 0;
      const price = Number(r?.salePrice) || 0;
      const amount = bags * price;
      return { ...r, _bags: bags, _amount: amount };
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

  // ---------- Net (Sale − Return) ----------
  const netQty = Math.max(0, totalQty - returnTotals.bags);
  const netAmount = Math.max(0, totalAmount - returnTotals.amount);
  const averagePrice = useMemo(
    () => (totalQty > 0 ? (totalAmount / totalQty).toFixed(2) : "0.00"),
    [totalQty, totalAmount],
  );
  const netAveragePrice = useMemo(
    () => (netQty > 0 ? (netAmount / netQty).toFixed(2) : "0.00"),
    [netQty, netAmount],
  );

  return (
    <div className="p-4">
      <h2 className="mb-4 text-xl font-bold">Total Fertilizer Sale Report</h2>

      {/* Filters */}
      <form
        onSubmit={handleSubmit}
        className="my-4 grid grid-cols-1 gap-2 rounded-xl border border-primary-500 p-4 shadow-neutral-400 md:grid-cols-6"
      >
        <Select
          className="react-select"
          classNamePrefix="select"
          name="sectorId"
          options={sectors}
          value={sectors.find((opt) => opt.value === filters.sectorId)}
          onChange={(s) =>
            setFilters((p) => ({ ...p, sectorId: s?.value || "" }))
          }
          isClearable
          placeholder="Depot"
        />
        <Select
          className="react-select"
          classNamePrefix="select"
          name="productId"
          options={products}
          value={products.find((opt) => opt.value === filters.productId)}
          onChange={(s) =>
            setFilters((p) => ({ ...p, productId: s?.value || "" }))
          }
          isClearable
          placeholder="Product"
        />
        <Select
          className="react-select"
          classNamePrefix="select"
          name="salesPerson"
          options={employees}
          value={employees.find((opt) => opt.value === filters.salesPerson)}
          onChange={(s) =>
            setFilters((p) => ({ ...p, salesPerson: s?.value || "" }))
          }
          isClearable
          placeholder="SalePerson"
        />
        <Select
          className="react-select"
          classNamePrefix="select"
          name="dealerId"
          options={dealers}
          value={dealers.find((opt) => opt.value === filters.dealerId)}
          onChange={(s) =>
            setFilters((p) => ({ ...p, dealerId: s?.value || "" }))
          }
          isClearable
          placeholder="Dealer"
        />
        <input
          type="date"
          name="startDate"
          value={filters.startDate}
          onChange={handleChange}
          className="rounded border bg-transparent p-2"
        />
        <input
          type="date"
          name="endDate"
          value={filters.endDate}
          onChange={handleChange}
          className="rounded border bg-transparent p-2"
        />

        <button
          type="submit"
          className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-purple-600 to-blue-500 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-bl focus:outline-none focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800"
        >
          Search
        </button>
      </form>

      <div className="my-2 flex justify-end">
        <Link
          to={`/_print/fz-sale-total-report-print?sectorId=${filters.sectorId}&productId=${filters.productId}&salesPerson=${filters.salesPerson}&dealerId=${filters.dealerId}&startDate=${filters.startDate}&endDate=${filters.endDate}`}
        >
          <Button
            text="Print Total Sale Report"
            icon="heroicons:printer"
            className="btn-sm bg-success-500"
            textColor="text-black"
          />
        </Link>
      </div>

      {/* Sales Table */}
      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="text-black overflow-x-auto rounded-md border">
          <table className="text-black w-full border-collapse">
            <thead className="text-sm">
              <tr>
                <th className="border p-2">Depot</th>
                <th className="border p-2">Dealer</th>
                <th className="border p-2">Product</th>
                <th className="border p-2">Date</th>
                <th className="border p-2">SP</th>
                <th className="border p-2">Qty(Bag)</th>
                <th className="border p-2">Sale P</th>
                <th className="border p-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((item, idx) => (
                <tr key={idx} className="text-center text-xs">
                  <td className="border p-2">{item.salespointname}</td>
                  <td className="border p-2">{item.dealername}</td>
                  <td className="border p-2">{item.productname}</td>
                  <td className="border p-2">
                    {dayjs(item.invoice_date).format("DD/MM/YYYY")}
                  </td>
                  <td className="border p-2">
                    {employeeMap[item.salesPerson] || "N/A"}
                  </td>
                  <td className="border p-2">
                    {item.sizeOrWeight > 0
                      ? `${(item.total_qty / item.sizeOrWeight).toFixed(2)} bags`
                      : `${item.total_qty} kg`}
                  </td>
                  <td className="border p-2">
                    {Number(item.salePrice || 0).toFixed(2)}
                  </td>
                  <td className="border p-2">
                    {item.sizeOrWeight > 0
                      ? `${((item.total_qty / item.sizeOrWeight) * Number(item.salePrice)).toFixed(2)}`
                      : `${item.total_qty} kg`}
                  </td>
                </tr>
              ))}

              {data.length > 0 && (
                <>
                  {/* show gross first */}
                  <tr className="text-center text-xs">
                    <td
                      colSpan="5"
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

                  {/* then net after return (this replaces your old "Total") */}
                  <tr className="bg-emerald-50 text-center text-xs">
                    <td
                      colSpan="5"
                      className="border p-2 text-right font-semibold text-emerald-700"
                    >
                      Total (After Returns):
                    </td>
                    <td className="border p-2 font-semibold text-emerald-700">
                      {netQty.toFixed(2)} bags
                    </td>
                    <td className="border p-2 font-semibold text-emerald-700">
                      {netAveragePrice} Tk
                    </td>
                    <td className="border p-2 font-semibold text-emerald-700">
                      {netAmount.toFixed(2)} Tk
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Returns Table (separate + styled) */}
      <div className="mt-8 rounded-xl border-2 border-rose-300 bg-rose-50 text-rose-900 shadow-inner">
        <div className="flex items-center justify-between border-b border-rose-200 px-4 py-3">
          <span className="text-xs font-semibold">
            Returns (deducted from totals)
          </span>
          <div className="text-xs font-semibold">
            <span className="mr-3">
              Qty: {returnTotals.bags.toFixed(2)} bags
            </span>
            <span>Amount: {returnTotals.amount.toFixed(2)} Tk</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead className="bg-rose-100/80 text-xs">
              <tr>
                <th className="border border-rose-200 p-2">Return ID</th>
                <th className="border border-rose-200 p-2">Return Date</th>
                <th className="border border-rose-200 p-2">Dealer</th>
                <th className="border border-rose-200 p-2">Product</th>
                <th className="border border-rose-200 p-2">Invoice Date</th>
                <th className="border border-rose-200 p-2">Qty (bags)</th>
                <th className="border border-rose-200 p-2">Sale P</th>
                <th className="border border-rose-200 p-2">Amount</th>
              </tr>
            </thead>
            <tbody>
              {returnRows.length === 0 ? (
                <tr>
                  <td className="p-3 text-center text-sm" colSpan={8}>
                    No returns.
                  </td>
                </tr>
              ) : (
                returnRows.map((r, i) => (
                  <tr key={i} className="text-xs text-rose-900">
                    <td className="border border-rose-200 p-2">
                      {r.saleReturnId}
                    </td>
                    <td className="border border-rose-200 p-2">
                      {dayjs(r.returnDate).format("DD/MM/YYYY")}
                    </td>
                    <td className="border border-rose-200 p-2">
                      {r.dealername}
                    </td>
                    <td className="border border-rose-200 p-2">
                      {r.productname}
                    </td>
                    <td className="border border-rose-200 p-2">
                      {dayjs(r.invoiceDate).format("DD/MM/YYYY")}
                    </td>
                    <td className="border border-rose-200 p-2">
                      {r._bags.toFixed(2)} bags
                    </td>
                    <td className="border border-rose-200 p-2">
                      {Number(r.salePrice).toFixed(2)}
                    </td>
                    <td className="border border-rose-200 p-2">
                      {r._amount.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* dotted footer strip just to emphasize separation */}
        <div className="border-t border-dashed border-rose-300 p-2 text-center text-xs text-rose-600">
          These returns are subtracted from the Net Total above.
        </div>
      </div>

      {/* Pagination */}
      <div className="mt-6 flex justify-center space-x-4">
        <button
          onClick={() => fetchData(pagination.current_page - 1)}
          disabled={pagination.current_page === 1}
          className="rounded border px-3 py-1 disabled:opacity-50"
        >
          Prev
        </button>
        <span className="px-3 py-1">
          {pagination.current_page} / {pagination.last_page}
        </span>
        <button
          onClick={() => fetchData(pagination.current_page + 1)}
          disabled={pagination.current_page === pagination.last_page}
          className="rounded border px-3 py-1 disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}
