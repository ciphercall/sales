import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import Select from "react-select";

import Button from "@/old/components/ui/Button.jsx";

import FeedDashboardService from "@/services/FeedDashboardService.js";
import SectorService from "@/services/SectorService.js";
import EmployeeService from "@/services/EmployeeService.js";
import DealerService from "@/services/DealerService.js";
import ProductService from "@/services/ProductService.js";

import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";

const svc = new FeedDashboardService();

const ALL = "__ALL__";

const allOption = {
  label: "All",
  value: ALL,
};

const periods = [
  {
    value: "daily",
    label: "Daily",
  },
  {
    value: "weekly",
    label: "Weekly",
  },
  {
    value: "monthly",
    label: "Monthly",
  },
  {
    value: "yearly",
    label: "Yearly",
  },
];

const f2 = (value) => Number(value || 0).toFixed(2);

export default function EggPeriodSaleReport() {
  const dispatch = useDispatch();

  /*
    |--------------------------------------------------------------------------
    | Dropdown options
    |--------------------------------------------------------------------------
    */

  const [sectors, setSectors] = useState([]);

  const [products, setProducts] = useState([]);

  const [employees, setEmployees] = useState([]);

  const [dealers, setDealers] = useState([]);

  /*
    |--------------------------------------------------------------------------
    | Filters
    |--------------------------------------------------------------------------
    */

  const initialFilters = {
    sectorId: "",
    pId: [],
    employeeId: [],
    dealerId: "",
    startDate: "",
    endDate: "",
    periodType: "daily",
  };

  const [filters, setFilters] = useState(initialFilters);

  const [appliedFilters, setAppliedFilters] = useState(initialFilters);

  /*
    |--------------------------------------------------------------------------
    | Result
    |--------------------------------------------------------------------------
    */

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

  const [loading, setLoading] = useState(false);

  const [openRows, setOpenRows] = useState({});

  /*
    |--------------------------------------------------------------------------
    | Collapse
    |--------------------------------------------------------------------------
    */

  const getRowKey = (row) => `${row.periodKey}::${row.pId}`;

  const toggleRow = (row) => {
    const key = getRowKey(row);

    setOpenRows((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  /*
    |--------------------------------------------------------------------------
    | Load dropdown data
    |--------------------------------------------------------------------------
    */

  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [sec, emp, dea, pro] = await Promise.all([
          new SectorService().getSecList(),
          new EmployeeService().getSalesEmpList(),
          new DealerService().getEggDealList(),
          new ProductService().getProListEgg(),
        ]);

        setSectors([
          allOption,

          ...(sec || []).map((item) => ({
            label: item.name,
            value: String(item.id),
          })),
        ]);

        const filteredEmployees = (emp || []).filter(
          (item) => item.departmentName === "Sales & Marketing",
        );

        setEmployees([
          allOption,

          ...filteredEmployees.map((item) => ({
            label: item.employeeName,

            value: String(item.employeeId ?? item.id),
          })),
        ]);

        setDealers([
          allOption,

          ...(dea || []).map((item) => ({
            label: `${item.tradeName ?? item.dealerName ?? ""}${
              item.dealerCode ? ` (${item.dealerCode})` : ""
            }`,

            value: String(item.id ?? item.dealerId),
          })),
        ]);

        setProducts([
          allOption,

          ...(pro || []).map((item) => ({
            label: item.productName ?? item.name,

            value: String(item.id ?? item.productId),
          })),
        ]);
      } catch (error) {
        console.error("Dropdown load failed:", error);
      }
    };

    loadDropdowns();
  }, []);

  /*
    |--------------------------------------------------------------------------
    | Sidebar
    |--------------------------------------------------------------------------
    */

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));

    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  /*
    |--------------------------------------------------------------------------
    | Single select helper
    |--------------------------------------------------------------------------
    */

  const bindSingle = (key, options, placeholder) => ({
    options,

    value: options.find((option) => option.value === filters[key]) || null,

    onChange: (selected) =>
      setFilters((previous) => ({
        ...previous,

        [key]: selected?.value || "",
      })),

    isClearable: true,
    placeholder,

    className: "react-select",
    classNamePrefix: "select",
  });

  /*
    |--------------------------------------------------------------------------
    | Search
    |--------------------------------------------------------------------------
    */

  const handleSearch = async () => {
    try {
      setLoading(true);

      setOpenRows({});

      const submittedFilters = {
        ...filters,

        pId: Array.isArray(filters.pId) ? [...filters.pId] : [],

        employeeId: Array.isArray(filters.employeeId)
          ? [...filters.employeeId]
          : [],
      };

      const payload = {
        startDate: submittedFilters.startDate,

        endDate: submittedFilters.endDate,

        periodType: submittedFilters.periodType,
      };

      if (submittedFilters.sectorId) {
        payload.sectorId = submittedFilters.sectorId;
      }

      if (submittedFilters.pId.length) {
        payload.pId = submittedFilters.pId;
      }

      if (submittedFilters.employeeId.length) {
        payload.employeeId = submittedFilters.employeeId;
      }

      if (submittedFilters.dealerId) {
        payload.dealerId = submittedFilters.dealerId;
      }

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

      setAppliedFilters(submittedFilters);
    } catch (error) {
      console.error("Egg period report error:", error);

      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  /*
    |--------------------------------------------------------------------------
    | Reset
    |--------------------------------------------------------------------------
    */

  const handleReset = () => {
    setFilters(initialFilters);

    setAppliedFilters(initialFilters);

    setRows([]);

    setOpenRows({});

    setGrand({
      qty: 0,
      avgPrice: 0,
      amount: 0,
      returnQty: 0,
      returnAmount: 0,
      netQty: 0,
      netAmount: 0,
    });
  };

  /*
    |--------------------------------------------------------------------------
    | Display period name
    |--------------------------------------------------------------------------
    */

  const periodTitle = useMemo(() => {
    const item = periods.find(
      (period) => period.value === appliedFilters.periodType,
    );

    return item?.label || "Daily";
  }, [appliedFilters.periodType]);

  /*
    |--------------------------------------------------------------------------
    | Render
    |--------------------------------------------------------------------------
    */
  const summaryPrintUrl = useMemo(() => {
    const params = new URLSearchParams();

    if (appliedFilters.sectorId && appliedFilters.sectorId !== ALL) {
      params.append("sectorId", appliedFilters.sectorId);
    }

    if (
      Array.isArray(appliedFilters.pId) &&
      appliedFilters.pId.length &&
      !appliedFilters.pId.includes(ALL)
    ) {
      appliedFilters.pId.forEach((id) => {
        params.append("pId[]", id);
      });
    }

    if (
      Array.isArray(appliedFilters.employeeId) &&
      appliedFilters.employeeId.length &&
      !appliedFilters.employeeId.includes(ALL)
    ) {
      appliedFilters.employeeId.forEach((id) => {
        params.append("employeeId[]", id);
      });
    }

    if (appliedFilters.dealerId && appliedFilters.dealerId !== ALL) {
      params.append("dealerId", appliedFilters.dealerId);
    }

    if (appliedFilters.startDate) {
      params.append("startDate", appliedFilters.startDate);
    }

    if (appliedFilters.endDate) {
      params.append("endDate", appliedFilters.endDate);
    }

    params.append("periodType", appliedFilters.periodType || "daily");

    return `/_print/old-egg-sales-reports/egg-period-sale-summary?${params.toString()}`;
  }, [appliedFilters]);

  const detailPrintUrl = useMemo(() => {
    const params = new URLSearchParams();

    if (appliedFilters.sectorId && appliedFilters.sectorId !== ALL) {
      params.append("sectorId", appliedFilters.sectorId);
    }

    if (
      Array.isArray(appliedFilters.pId) &&
      appliedFilters.pId.length &&
      !appliedFilters.pId.includes(ALL)
    ) {
      appliedFilters.pId.forEach((id) => {
        params.append("pId[]", id);
      });
    }

    if (
      Array.isArray(appliedFilters.employeeId) &&
      appliedFilters.employeeId.length &&
      !appliedFilters.employeeId.includes(ALL)
    ) {
      appliedFilters.employeeId.forEach((id) => {
        params.append("employeeId[]", id);
      });
    }

    if (appliedFilters.dealerId && appliedFilters.dealerId !== ALL) {
      params.append("dealerId", appliedFilters.dealerId);
    }

    if (appliedFilters.startDate) {
      params.append("startDate", appliedFilters.startDate);
    }

    if (appliedFilters.endDate) {
      params.append("endDate", appliedFilters.endDate);
    }

    params.append("periodType", appliedFilters.periodType || "daily");

    return `/_print/old-egg-sales-reports/egg-period-sale-details?${params.toString()}`;
  }, [appliedFilters]);

  return (
    <div className="p-4">
      <h2 className="mb-4 text-xl font-bold">Egg Sales Period Report</h2>

      {/* FILTER */}
      <div className="my-4 grid grid-cols-1 items-start gap-2 rounded-xl border border-primary-500 p-4 md:grid-cols-6">
        <Select {...bindSingle("sectorId", sectors, "Sales Point")} />

        {/* PRODUCT MULTI */}
        <Select
          isMulti
          options={products}
          value={products.filter((option) =>
            filters.pId.includes(option.value),
          )}
          onChange={(selected) => {
            const values = (selected || []).map((item) => item.value);

            const nextValues = values.includes(ALL)
              ? [ALL]
              : values.filter((value) => value !== ALL);

            setFilters((previous) => ({
              ...previous,

              pId: nextValues,
            }));
          }}
          placeholder="Product"
          className="react-select"
          classNamePrefix="select"
        />

        {/* EMPLOYEE MULTI */}
        <Select
          isMulti
          options={employees}
          value={employees.filter((option) =>
            filters.employeeId.includes(option.value),
          )}
          onChange={(selected) => {
            const values = (selected || []).map((item) => item.value);

            const nextValues = values.includes(ALL)
              ? [ALL]
              : values.filter((value) => value !== ALL);

            setFilters((previous) => ({
              ...previous,

              employeeId: nextValues,
            }));
          }}
          placeholder="Sales Person"
          className="react-select"
          classNamePrefix="select"
        />

        <Select {...bindSingle("dealerId", dealers, "Dealer")} />

        {/* START DATE */}
        <input
          type="date"
          className="rounded border bg-transparent p-2"
          value={filters.startDate}
          onChange={(event) =>
            setFilters((previous) => ({
              ...previous,

              startDate: event.target.value,
            }))
          }
        />

        {/* END DATE */}
        <input
          type="date"
          className="rounded border bg-transparent p-2"
          value={filters.endDate}
          onChange={(event) =>
            setFilters((previous) => ({
              ...previous,

              endDate: event.target.value,
            }))
          }
        />

        {/* PERIOD OPTIONS */}
        <div className="col-span-full flex flex-wrap items-center gap-2 pt-1">
          {periods.map((period) => (
            <label
              key={period.value}
              className={`inline-flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-sm ${
                filters.periodType === period.value
                  ? "border-primary-500 bg-primary-500/10 font-semibold"
                  : ""
              }`}
            >
              <input
                type="radio"
                name="periodType"
                value={period.value}
                checked={filters.periodType === period.value}
                onChange={() =>
                  setFilters((previous) => ({
                    ...previous,

                    periodType: period.value,
                  }))
                }
              />

              <span>{period.label}</span>
            </label>
          ))}

          <Button
            onClick={handleSearch}
            text="Search"
            className="btn-sm bg-blue-600 text-white"
            isLoading={loading}
            disabled={loading}
          />

          <Button
            onClick={handleReset}
            text="Reset"
            className="btn-sm bg-purple-600 text-white"
            disabled={loading}
          />
        </div>
      </div>

      {rows.length > 0 && (
        <div className="mb-3 flex justify-end gap-2">
          <Link to={summaryPrintUrl} target="_blank">
            <Button
              text="Print Summary"
              icon="heroicons:printer"
              className="btn-sm bg-success-500"
              textColor="text-black"
            />
          </Link>

          <Link to={detailPrintUrl} target="_blank">
            <Button
              text="Print With Details"
              icon="heroicons:printer"
              className="btn-sm bg-purple-600"
              textColor="text-white"
            />
          </Link>
        </div>
      )}
      {/* APPLIED RANGE */}
      {rows.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border px-3 py-1">
            <strong>Period:</strong> {periodTitle}
          </span>

          {appliedFilters.startDate && (
            <span className="rounded-full border px-3 py-1">
              <strong>From:</strong>{" "}
              {dayjs(appliedFilters.startDate).format("DD/MM/YYYY")}
            </span>
          )}

          {appliedFilters.endDate && (
            <span className="rounded-full border px-3 py-1">
              <strong>To:</strong>{" "}
              {dayjs(appliedFilters.endDate).format("DD/MM/YYYY")}
            </span>
          )}
        </div>
      )}

      {/* GRAND SUMMARY */}
      {rows.length > 0 && (
        <div className="mb-3 rounded border bg-emerald-50 px-4 py-3 font-bold text-emerald-900 dark:bg-emerald-900/20 dark:text-emerald-100">
          <div className="flex flex-wrap items-center gap-2">
            <span>{periodTitle} Summary</span>

            <span className="rounded-full border px-3 py-1 text-xs">
              Qty: {f2(grand.qty)}
            </span>

            <span className="rounded-full border px-3 py-1 text-xs">
              Avg Price: {f2(grand.avgPrice)}
            </span>

            <span className="rounded-full border px-3 py-1 text-xs">
              Amount: {f2(grand.amount)}
            </span>

            <span className="rounded-full border px-3 py-1 text-xs">
              Return Qty: {f2(grand.returnQty)}
            </span>

            <span className="rounded-full border px-3 py-1 text-xs">
              Return Amt: {f2(grand.returnAmount)}
            </span>

            <span className="rounded-full border px-3 py-1 text-xs">
              Net Qty: {f2(grand.netQty)}
            </span>

            <span className="rounded-full border px-3 py-1 text-xs">
              Net Amount: {f2(grand.netAmount)}
            </span>
          </div>
        </div>
      )}

      {/* MAIN TABLE */}
      {rows.length > 0 ? (
        <div className="overflow-x-auto rounded border">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-10 border p-2"></th>

                <th className="w-14 border p-2">SN</th>

                <th className="border p-2">Date / Period</th>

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
              {rows.map((row, index) => {
                const rowKey = getRowKey(row);

                const isOpen = Boolean(openRows[rowKey]);

                return (
                  <React.Fragment key={rowKey}>
                    {/* SUMMARY ROW */}
                    <tr className="text-center">
                      <td className="border p-1">
                        <button
                          type="button"
                          onClick={() => toggleRow(row)}
                          className="mx-auto inline-flex h-7 w-7 items-center justify-center rounded border"
                          title={isOpen ? "Hide details" : "Show details"}
                        >
                          {isOpen ? "▾" : "▸"}
                        </button>
                      </td>

                      <td className="border p-2">{index + 1}</td>

                      <td className="border p-2 font-semibold">
                        {row.periodLabel}
                      </td>

                      <td className="border p-2 text-left">
                        {row.productname}
                      </td>

                      <td className="border p-2">{f2(row.qty)}</td>

                      <td className="border p-2">{f2(row.avgPrice)}</td>

                      <td className="border p-2">{f2(row.amount)}</td>

                      <td className="border p-2">{f2(row.returnQty)}</td>

                      <td className="border p-2">{f2(row.returnAmount)}</td>

                      <td className="border p-2">{f2(row.netQty)}</td>

                      <td className="border p-2">{f2(row.netAmount)}</td>
                    </tr>

                    {/* COLLAPSE DETAILS */}
                    {isOpen && (
                      <tr>
                        <td colSpan={11} className="border p-0">
                          <div className="bg-neutral-50 p-3 dark:bg-neutral-900">
                            <div className="mb-2 text-sm font-semibold">
                              {row.periodLabel} — {row.productname}
                            </div>

                            <div className="overflow-x-auto">
                              <table className="w-full border-collapse text-xs">
                                <thead>
                                  <tr>
                                    <th className="border p-2">Sales Point</th>

                                    <th className="border p-2">Dealer</th>

                                    <th className="border p-2">Product</th>

                                    <th className="border p-2">
                                      Unit Batch No
                                    </th>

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
                                  {(row.details || []).map(
                                    (detail, detailIndex) => (
                                      <tr
                                        key={`${rowKey}-${detailIndex}`}
                                        className="text-center"
                                      >
                                        <td className="border p-2">
                                          {detail.salespointname || "N/A"}
                                        </td>

                                        <td className="border p-2">
                                          {detail.dealername || "N/A"}
                                        </td>

                                        <td className="border p-2">
                                          {detail.productname || "N/A"}
                                        </td>

                                        <td className="border p-2">
                                          {detail.batchNo || "—"}
                                        </td>

                                        <td className="border p-2">
                                          {detail.invoice_date
                                            ? dayjs(detail.invoice_date).format(
                                                "DD/MM/YYYY",
                                              )
                                            : "—"}
                                        </td>

                                        <td className="border p-2">
                                          {detail.spname ||
                                            detail.employeeName ||
                                            "N/A"}
                                        </td>

                                        <td className="border p-2">
                                          {detail.unitName || "N/A"}
                                        </td>

                                        <td className="border p-2">
                                          {f2(detail.total_qty)}
                                        </td>

                                        <td className="border p-2">
                                          {f2(detail.salePrice)}
                                        </td>

                                        <td className="border p-2">
                                          {f2(detail.total_amount)}
                                        </td>

                                        <td className="border p-2">
                                          {f2(detail.return_qty)}
                                        </td>

                                        <td className="border p-2">
                                          {f2(detail.return_amount)}
                                        </td>
                                      </tr>
                                    ),
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {/* TOTAL */}
              <tr className="text-center font-bold">
                <td colSpan={4} className="border p-2 text-right">
                  Grand Total:
                </td>

                <td className="border p-2">{f2(grand.qty)}</td>

                <td className="border p-2">{f2(grand.avgPrice)}</td>

                <td className="border p-2">{f2(grand.amount)}</td>

                <td className="border p-2">{f2(grand.returnQty)}</td>

                <td className="border p-2">{f2(grand.returnAmount)}</td>

                <td className="border p-2">{f2(grand.netQty)}</td>

                <td className="border p-2">{f2(grand.netAmount)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        !loading && (
          <div className="rounded border p-4 text-center text-sm opacity-70">
            Select filters and press Search.
          </div>
        )
      )}
    </div>
  );
}
