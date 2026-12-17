import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import WeightTransactionService from "@/services/WeightTransactionService.js";

const service = new WeightTransactionService();

export default function WeightTransactionIndex() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);

  // =========================================================
  // Filters
  // limit fixed 100
  // =========================================================
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    startDate: "",
    endDate: "",
    limit: 100,
    page: 1,
  });

  const [pagination, setPagination] = useState({
    total: 0,
    current_page: 1,
    last_page: 1,
    per_page: 100,
  });

  // =========================================================
  // Fetch Data
  // =========================================================
  // const fetchData = async (extra = {}) => {
  //   try {
  //     setLoading(true);

  //     const params = {
  //       ...filters,
  //       ...extra,
  //     };

  //     Object.keys(params).forEach((key) => {
  //       if (
  //         params[key] === "" ||
  //         params[key] === null ||
  //         params[key] === undefined
  //       ) {
  //         delete params[key];
  //       }
  //     });

  //     const response = await service.getAll(params);

  //     setRows(response?.data || []);

  //     setPagination({
  //       total: response?.total || 0,
  //       current_page: response?.current_page || 1,
  //       last_page: response?.last_page || 1,
  //       per_page: response?.per_page || 100,
  //     });
  //   } catch (error) {
  //     console.error(error);

  //     toast.error(
  //       error?.response?.data?.message || "Failed to load weight transactions",
  //     );
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const fetchData = async (extra = {}) => {
    try {
      setLoading(true);

      const params = {
        ...filters,
        ...extra,
      };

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

      console.log("Weight Transaction Response:", response);

      const rowData = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.data?.data)
            ? response.data.data
            : [];

      setRows(rowData);

      setPagination({
        total: Number(
          response?.total ?? response?.data?.total ?? rowData.length,
        ),

        current_page: Number(
          response?.current_page ?? response?.data?.current_page ?? 1,
        ),

        last_page: Number(
          response?.last_page ?? response?.data?.last_page ?? 1,
        ),

        per_page: Number(
          response?.per_page ?? response?.data?.per_page ?? params.limit ?? 100,
        ),
      });
    } catch (error) {
      console.error(error);

      setRows([]);

      toast.error(
        error?.response?.data?.message || "Failed to load weight transactions",
      );
    } finally {
      setLoading(false);
    }
  };
  // =========================================================
  // Pagination Load
  // =========================================================
  useEffect(() => {
    fetchData();
  }, [filters.page]);

  // =========================================================
  // Search
  // =========================================================
  const handleSearch = () => {
    setFilters((prev) => ({
      ...prev,
      page: 1,
    }));

    fetchData({
      page: 1,
    });
  };

  // =========================================================
  // Reset
  // =========================================================
  const handleReset = () => {
    const reset = {
      search: "",
      status: "",
      startDate: "",
      endDate: "",
      limit: 100,
      page: 1,
    };

    setFilters(reset);

    fetchData(reset);
  };

  // =========================================================
  // Delete
  // =========================================================
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?",
    );

    if (!confirmed) return;

    try {
      const response = await service.delete(id);

      toast.success(
        response?.message || "Weight transaction deleted successfully",
      );

      fetchData();
    } catch (error) {
      console.error(error);

      toast.error(error?.response?.data?.message || "Delete failed");
    }
  };

  // =========================================================
  // Status Change
  // Table Status Dropdown
  // =========================================================
  const handleStatusChange = async (id, newStatus) => {
    try {
      const response = await service.updateStatus(id, newStatus);

      setRows((prevRows) =>
        prevRows.map((row) =>
          row.id === id
            ? {
                ...row,
                status: newStatus,
              }
            : row,
        ),
      );

      toast.success(response?.message || "Status updated successfully");
    } catch (error) {
      console.error("Status update error:", error);

      toast.error(error?.response?.data?.message || "Status update failed");
    }
  };

  // =========================================================
  // Number Format
  // =========================================================
  const money = (value) =>
    Number(value || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="space-y-4">
      {/* =====================================================
          Header
      ====================================================== */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Weight Transactions</h1>

        {/* <button
          type="button"
          onClick={() => navigate("/weight-transactions-create")}
          className={`btn btn-sm ${createFilterButtonClass}`}
        >
          + New Weight Transaction
        </button> */}

        <div className="flex items-center gap-2">
          {/* Print */}
          <button
            type="button"
            onClick={() => {
              const params = new URLSearchParams();

              if (filters.search) {
                params.set("search", filters.search);
              }

              if (filters.status) {
                params.set("status", filters.status);
              }

              if (filters.startDate) {
                params.set("startDate", filters.startDate);
              }

              if (filters.endDate) {
                params.set("endDate", filters.endDate);
              }

              const queryString = params.toString();

              const printUrl = queryString
                ? `/_print/weight-transactions-print?${queryString}`
                : `/_print/weight-transactions-print`;

              window.open(printUrl, "_blank", "noopener,noreferrer");
            }}
            className={`btn btn-sm ${secondaryFilterButtonClass}`}
          >
            Print
          </button>

          {/* Create */}
          <button
            type="button"
            onClick={() => navigate("/weight-transactions-create")}
            className="rounded bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
          >
            + New Weight Transaction
          </button>
        </div>
      </div>

      {/* =====================================================
          Filter
          Search + Status + Start + End
          Limit dropdown removed
      ====================================================== */}
      <SearchFilterCard className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {/* Search */}
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                search: e.target.value,
              }))
            }
            placeholder="Search..."
            className="rounded border bg-transparent px-3 py-2 outline-none focus:border-blue-500"
          />

          {/* Status Filter Dropdown */}
          <select
            value={filters.status}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                status: e.target.value,
              }))
            }
            className="rounded border bg-white px-3 py-2 text-slate-800 outline-none focus:border-blue-500 dark:bg-slate-900 dark:text-white"
          >
            <option
              value=""
              className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
            >
              All Status
            </option>

            <option
              value="pending"
              className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
            >
              Pending
            </option>

            <option
              value="active"
              className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
            >
              Active
            </option>

            <option
              value="completed"
              className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
            >
              Completed
            </option>

            <option
              value="cancelled"
              className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
            >
              Cancelled
            </option>
          </select>

          {/* Start Date */}
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                startDate: e.target.value,
              }))
            }
            className="rounded border bg-transparent px-3 py-2 outline-none focus:border-blue-500"
          />

          {/* End Date */}
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                endDate: e.target.value,
              }))
            }
            className="rounded border bg-transparent px-3 py-2 outline-none focus:border-blue-500"
          />
        </div>

        {/* Search Action */}
        <div className="mt-3 flex justify-start gap-2">
          <button
            type="button"
            onClick={handleSearch}
            className={`btn btn-sm ${searchButtonClass}`}
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            className={`btn btn-sm ${secondaryFilterButtonClass}`}
          >
            Reset
          </button>
        </div>
      </SearchFilterCard>

      {/* =====================================================
          Table
      ====================================================== */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="min-w-full text-sm">
          <thead className="bg-emerald-700 text-white">
            <tr>
              <th className="px-3 py-2">ID</th>

              <th className="px-3 py-2">Transaction</th>

              <th className="px-3 py-2">Weight Type</th>

              <th className="px-3 py-2">Transfer Type</th>

              <th className="px-3 py-2">Vehicle</th>

              <th className="px-3 py-2">Material</th>

              <th className="px-3 py-2">Gross</th>

              <th className="px-3 py-2">Tare</th>

              <th className="px-3 py-2">Real Net</th>

              <th className="px-3 py-2">Sector</th>

              <th className="px-3 py-2">Status</th>

              <th className="px-3 py-2">Action</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="12" className="px-3 py-8 text-center">
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan="12" className="px-3 py-8 text-center">
                  No records found
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="px-3 py-2">{row.id}</td>

                  <td className="px-3 py-2">{row.transaction_id || "-"}</td>

                  <td className="px-3 py-2">{row.weight_type || "-"}</td>

                  <td className="px-3 py-2">{row.transfer_type || "-"}</td>

                  {/* Vehicle */}
                  <td className="px-3 py-2">
                    <div>{row.vehicle_no || "-"}</div>

                    <small>{row.vehicle_type || ""}</small>
                  </td>

                  {/* Material */}
                  <td className="px-3 py-2">
                    <div>{row.material || "-"}</div>

                    <small>{row.productType || ""}</small>
                  </td>

                  <td className="px-3 py-2 text-right">
                    {money(row.gross_weight)}
                  </td>

                  <td className="px-3 py-2 text-right">
                    {money(row.tare_weight)}
                  </td>

                  <td className="px-3 py-2 text-right">
                    {money(row.real_net)}
                  </td>

                  <td className="px-3 py-2">{row.sector_name || "-"}</td>

                  {/* =================================================
                      STATUS CHANGE DROPDOWN
                  ================================================== */}
                  <td className="px-3 py-2">
                    <select
                      value={row.status || "pending"}
                      onChange={(e) =>
                        handleStatusChange(row.id, e.target.value)
                      }
                      className={`min-w-[105px] rounded border px-2 py-1 text-xs font-medium outline-none ${
                        row.status === "active"
                          ? "border-emerald-500 bg-emerald-500/10 text-emerald-500"
                          : row.status === "completed"
                            ? "border-blue-500 bg-blue-500/10 text-blue-500"
                            : row.status === "cancelled"
                              ? "border-red-500 bg-red-500/10 text-red-500"
                              : "border-amber-500 bg-amber-500/10 text-amber-500"
                      }`}
                    >
                      <option
                        value="pending"
                        className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
                      >
                        Pending
                      </option>

                      <option
                        value="active"
                        className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
                      >
                        Active
                      </option>

                      <option
                        value="completed"
                        className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
                      >
                        Completed
                      </option>

                      <option
                        value="cancelled"
                        className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
                      >
                        Cancelled
                      </option>
                    </select>
                  </td>

                  {/* Actions */}
                  <td className="whitespace-nowrap px-3 py-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/weight-transactions/${row.id}`)}
                      className="mr-1 rounded bg-blue-600 px-2 py-1 text-white hover:bg-blue-700"
                    >
                      View
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/weight-transaction-edit/${row.id}`)
                      }
                      className="mr-1 rounded bg-amber-500 px-2 py-1 text-white hover:bg-amber-600"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(row.id)}
                      className="rounded bg-red-600 px-2 py-1 text-white hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* =====================================================
          Pagination
          No limit dropdown here
      ====================================================== */}
      <div className="flex items-center justify-between">
        <div>Total: {pagination.total}</div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pagination.current_page <= 1}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                page: prev.page - 1,
              }))
            }
            className="rounded border px-3 py-1 disabled:opacity-40"
          >
            Previous
          </button>

          <span>
            Page {pagination.current_page} of {pagination.last_page}
          </span>

          <button
            type="button"
            disabled={pagination.current_page >= pagination.last_page}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                page: prev.page + 1,
              }))
            }
            className="rounded border px-3 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
