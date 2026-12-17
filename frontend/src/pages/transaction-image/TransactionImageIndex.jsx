import React, { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

import TransactionImageService from "@/services/TransactionImageService.js";

import TransactionImageFilter from "./TransactionImageFilter.jsx";

const service = new TransactionImageService();

export default function TransactionImageIndex() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);

  const [changingStatusId, setChangingStatusId] = useState(null);

  const [rows, setRows] = useState([]);

  // =========================================================
  // Filters
  // =========================================================

  const [filters, setFilters] = useState({
    transaction_id: "",
    camera_no: "",
    weighing_id: "",
    sector_id: "",
    mode: "",
    ingest_status: "",
    start_date: "",
    end_date: "",
    page: 1,
    limit: 100,
  });

  // =========================================================
  // Pagination
  // =========================================================

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 100,
  });

  // =========================================================
  // Fetch
  // =========================================================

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

      setRows(response?.data || []);

      setPagination({
        current_page: response?.meta?.current_page || 1,

        last_page: response?.meta?.last_page || 1,

        total: response?.meta?.total || 0,

        per_page: response?.meta?.per_page || 100,
      });
    } catch (error) {
      console.error(error);

      toast.error(
        error?.response?.data?.message || "Failed to load transaction images",
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // Page Change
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
      transaction_id: "",
      camera_no: "",
      weighing_id: "",
      sector_id: "",
      mode: "",
      ingest_status: "",
      start_date: "",
      end_date: "",
      page: 1,
      limit: 100,
    };

    setFilters(reset);

    fetchData(reset);
  };

  // =========================================================
  // Delete
  // =========================================================

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this transaction image?",
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await service.delete(id);

      toast.success(response?.message || "Deleted successfully");

      fetchData();
    } catch (error) {
      console.error(error);

      toast.error(error?.response?.data?.message || "Delete failed");
    }
  };

  // =========================================================
  // STATUS CHANGE
  // ONLY FROM TABLE
  // =========================================================

  const handleStatusChange = async (id, newStatus) => {
    const oldRow = rows.find((row) => row.id === id);

    if (!oldRow) return;

    const oldStatus = oldRow.ingest_status;

    // Same status হলে API call লাগবে না
    if (oldStatus === newStatus) {
      return;
    }

    try {
      setChangingStatusId(id);

      const response = await service.updateStatus(id, newStatus);

      // API success হলে row update
      setRows((prevRows) =>
        prevRows.map((row) =>
          row.id === id
            ? {
                ...row,
                ingest_status: newStatus,
              }
            : row,
        ),
      );

      toast.success(response?.message || "Status updated successfully");
    } catch (error) {
      console.error("Status update error:", error);

      toast.error(error?.response?.data?.message || "Status update failed");

      // Error হলে fresh data reload
      fetchData();
    } finally {
      setChangingStatusId(null);
    }
  };

  // =========================================================
  // Print
  // =========================================================

  const handlePrint = () => {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value && !["page", "limit"].includes(key)) {
        params.set(key, value);
      }
    });

    const query = params.toString();

    const url = query
      ? `/_print/transaction-images?${query}`
      : "/_print/transaction-images";

    window.open(url, "_blank", "noopener,noreferrer");
  };

  // =========================================================
  // Status Style
  // =========================================================

  const getStatusClass = (status) => {
    switch (status) {
      case "stored":
        return "border-emerald-500 bg-emerald-500/10 text-emerald-500";

      case "failed":
        return "border-red-500 bg-red-500/10 text-red-500";

      case "pending":
      default:
        return "border-amber-500 bg-amber-500/10 text-amber-500";
    }
  };

  return (
    <div className="space-y-3">
      {/* =====================================================
            Header
        ====================================================== */}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Transaction Images</h1>

          <p className="text-[11px] text-slate-400">
            Weight scale camera transaction image management
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="rounded bg-blue-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
          >
            Print
          </button>

          <button
            type="button"
            onClick={() => navigate("/transaction-images-create")}
            className="rounded bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-emerald-700"
          >
            + New Image
          </button>
        </div>
      </div>

      {/* =====================================================
            Filter
        ====================================================== */}

      <TransactionImageFilter
        filters={filters}
        setFilters={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      {/* =====================================================
            Table
        ====================================================== */}

      <div className="overflow-x-auto rounded-lg border border-slate-300 dark:border-slate-700">
        <table className="min-w-full text-xs">
          <thead className="bg-emerald-700 text-white">
            <tr>
              <th className="px-3 py-2 text-left">ID</th>

              <th className="px-3 py-2 text-left">Image</th>

              <th className="px-3 py-2 text-left">Transaction</th>

              <th className="px-3 py-2 text-left">Camera</th>

              <th className="px-3 py-2 text-left">Captured At</th>

              <th className="px-3 py-2 text-left">Weighing</th>

              <th className="px-3 py-2 text-left">Sector</th>

              <th className="px-3 py-2 text-left">Mode</th>

              <th className="px-3 py-2 text-left">Status</th>

              <th className="px-3 py-2 text-left">Storage</th>

              <th className="px-3 py-2 text-left">Action</th>
            </tr>
          </thead>

          <tbody>
            {/* Loading */}

            {loading ? (
              <tr>
                <td colSpan={11} className="py-8 text-center">
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-8 text-center text-slate-400">
                  No records found
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-slate-200 transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-900/30"
                >
                  {/* ID */}

                  <td className="px-3 py-2">{row.id}</td>

                  {/* Image */}

                  <td className="px-3 py-2">
                    {row.image_url ? (
                      <a href={row.image_url} target="_blank" rel="noreferrer">
                        <img
                          src={row.image_url}
                          alt="Transaction"
                          className="h-12 w-16 rounded border border-slate-300 object-cover dark:border-slate-600"
                        />
                      </a>
                    ) : (
                      <div className="flex h-12 w-16 items-center justify-center rounded border border-slate-300 text-[9px] text-slate-400 dark:border-slate-600">
                        No Image
                      </div>
                    )}
                  </td>

                  {/* Transaction */}

                  <td className="px-3 py-2 font-medium">
                    {row.transaction_id || "-"}
                  </td>

                  {/* Camera */}

                  <td className="px-3 py-2">{row.camera_no || "-"}</td>

                  {/* Captured */}

                  <td className="whitespace-nowrap px-3 py-2">
                    {row.captured_at || "-"}
                  </td>

                  {/* Weighing */}

                  <td className="px-3 py-2">{row.weighing_id || "-"}</td>

                  {/* Sector */}

                  <td className="px-3 py-2">{row.sector_id || "-"}</td>

                  {/* Mode */}

                  <td className="px-3 py-2">{row.mode || "-"}</td>

                  {/* =========================================
                        STATUS DROPDOWN
                        এখান থেকেই DB status change হবে
                    ========================================== */}

                  <td className="px-3 py-2">
                    <select
                      value={row.ingest_status || "pending"}
                      disabled={changingStatusId === row.id}
                      onChange={(e) =>
                        handleStatusChange(row.id, e.target.value)
                      }
                      className={`min-w-[100px] rounded border px-2 py-1.5 text-xs font-medium capitalize outline-none transition disabled:cursor-wait disabled:opacity-50 ${getStatusClass(
                        row.ingest_status,
                      )}`}
                    >
                      <option
                        value="pending"
                        className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
                      >
                        Pending
                      </option>

                      <option
                        value="stored"
                        className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
                      >
                        Stored
                      </option>

                      <option
                        value="failed"
                        className="bg-white text-slate-800 dark:bg-slate-900 dark:text-white"
                      >
                        Failed
                      </option>
                    </select>
                  </td>

                  {/* Storage */}

                  <td className="px-3 py-2 capitalize">
                    {row.storage_backend || "-"}
                  </td>

                  {/* Actions */}

                  <td className="whitespace-nowrap px-3 py-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/transaction-images/${row.id}`)}
                      className="mr-1 rounded bg-blue-600 px-2.5 py-1.5 text-white transition hover:bg-blue-700"
                    >
                      View
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/transaction-images-edit/${row.id}`)
                      }
                      className="mr-1 rounded bg-amber-500 px-2.5 py-1.5 text-white transition hover:bg-amber-600"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(row.id)}
                      className="rounded bg-red-600 px-2.5 py-1.5 text-white transition hover:bg-red-700"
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
        ====================================================== */}

      <div className="flex items-center justify-between text-xs">
        <div>
          Total: <strong>{pagination.total}</strong>
        </div>

        <div className="flex items-center gap-2">
          {/* Previous */}

          <button
            type="button"
            disabled={pagination.current_page <= 1}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                page: prev.page - 1,
              }))
            }
            className="rounded border border-slate-300 px-3 py-1.5 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            Previous
          </button>

          <span>
            Page {pagination.current_page} of {pagination.last_page}
          </span>

          {/* Next */}

          <button
            type="button"
            disabled={pagination.current_page >= pagination.last_page}
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                page: prev.page + 1,
              }))
            }
            className="rounded border border-slate-300 px-3 py-1.5 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
