import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  filterActionsClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import React, { useEffect, useState } from "react";

import ReactSelect from "react-select";

import SectorService from "@/services/SectorService";
import WeightTransactionService from "@/services/WeightTransactionService";

// =========================================================
// Normalize Array
// =========================================================

const normalizeArray = (response) => {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.mergedData)) {
    return response.mergedData;
  }

  if (Array.isArray(response?.data?.data)) {
    return response.data.data;
  }

  return [];
};

export default function TransactionImageFilter({
  filters,
  setFilters,
  onSearch,
  onReset,
}) {
  // =========================================================
  // Transaction
  // =========================================================

  const [transactions, setTransactions] = useState([]);

  const [transactionLoading, setTransactionLoading] = useState(false);

  // =========================================================
  // Sector
  // =========================================================

  const [sectors, setSectors] = useState([]);

  const [sectorLoading, setSectorLoading] = useState(false);

  // =========================================================
  // Input Style
  // =========================================================

  const inputClass =
    "form-control h-9 rounded border border-slate-300 bg-white px-3 text-xs text-slate-800 outline-none transition " +
    "focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 " +
    "dark:border-slate-600 dark:bg-slate-900 dark:text-white";

  // =========================================================
  // Update Filter
  // =========================================================

  const update = (field, value) => {
    setFilters((prev) => ({
      ...prev,

      [field]: value,
    }));
  };

  // =========================================================
  // Load Active Weight Transactions
  // =========================================================

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        setTransactionLoading(true);

        const service = new WeightTransactionService();

        const response = await service.getAll();

        console.log("Weight Transaction Filter Response:", response);

        const data = normalizeArray(response);

        // =============================================
        // Active only
        // =============================================

        const activeData = data.filter(
          (item) => String(item?.status || "").toLowerCase() === "active",
        );

        const options = activeData.map((item) => ({
          // Save DB ID
          value: item?.id,

          // Show Transaction Number
          label:
            item?.transaction_id ||
            item?.transactionId ||
            item?.transaction_no ||
            item?.transactionNo ||
            `Transaction ${item?.id}`,
        }));

        setTransactions(options);
      } catch (error) {
        console.error("Failed to load transactions:", error);

        setTransactions([]);
      } finally {
        setTransactionLoading(false);
      }
    };

    loadTransactions();
  }, []);

  // =========================================================
  // Load Sectors
  // =========================================================

  useEffect(() => {
    const loadSectors = async () => {
      try {
        setSectorLoading(true);

        const service = new SectorService();

        const response = await service.getSectorFilterList();

        console.log("Sector Filter Response:", response);

        const sectorData = normalizeArray(response);

        const options = sectorData.map((sector) => ({
          value: sector?.id,

          label:
            sector?.name ||
            sector?.salesPointName ||
            sector?.sectorName ||
            `Sector ${sector?.id}`,
        }));

        setSectors(options);
      } catch (error) {
        console.error("Failed to load sectors:", error);

        setSectors([]);
      } finally {
        setSectorLoading(false);
      }
    };

    loadSectors();
  }, []);

  // =========================================================
  // Selected Transaction
  // =========================================================

  const selectedTransaction =
    transactions.find(
      (item) => String(item?.value) === String(filters?.transaction_id),
    ) || null;

  // =========================================================
  // Selected Sector
  // =========================================================

  const selectedSector =
    sectors.find(
      (item) => String(item?.value) === String(filters?.sector_id),
    ) || null;

  return (
    <SearchFilterCard className="p-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        {/* =================================================
            Transaction Dropdown
        ================================================== */}

        <div>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            isSearchable
            isClearable
            isLoading={transactionLoading}
            options={transactions}
            value={selectedTransaction}
            onChange={(selected) => {
              update("transaction_id", selected?.value || "");
            }}
            placeholder="Select Transaction"
            noOptionsMessage={() => "No active transaction found"}
          />
        </div>

        {/* =================================================
            Camera
        ================================================== */}

        <input
          value={filters.camera_no || ""}
          onChange={(e) => update("camera_no", e.target.value)}
          placeholder="Camera No"
          className={inputClass}
        />

        {/* =================================================
            Weighing
        ================================================== */}

        <input
          type="number"
          value={filters.weighing_id || ""}
          onChange={(e) => update("weighing_id", e.target.value)}
          placeholder="Weighing ID"
          className={inputClass}
        />

        {/* =================================================
            Sector
        ================================================== */}

        <div>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            isSearchable
            isClearable
            isLoading={sectorLoading}
            options={sectors}
            value={selectedSector}
            onChange={(selected) => {
              update("sector_id", selected?.value || "");
            }}
            placeholder="Select Sector"
            noOptionsMessage={() => "No sector found"}
          />
        </div>

        {/* =================================================
            Mode
        ================================================== */}

        <select
          value={filters.mode || ""}
          onChange={(e) => update("mode", e.target.value)}
          className={inputClass}
        >
          <option value="">All Mode</option>

          <option value="Gross">Gross</option>

          <option value="Tare">Tare</option>
        </select>

        {/* =================================================
            Status
        ================================================== */}

        <select
          value={filters.ingest_status || ""}
          onChange={(e) => update("ingest_status", e.target.value)}
          className={inputClass}
        >
          <option value="">All Status</option>

          <option value="pending">Pending</option>

          <option value="stored">Stored</option>

          <option value="failed">Failed</option>
        </select>

        {/* =================================================
            Start Date
        ================================================== */}

        <input
          type="date"
          value={filters.start_date || ""}
          onChange={(e) => update("start_date", e.target.value)}
          className={inputClass}
        />

        {/* =================================================
            End Date
        ================================================== */}

        <input
          type="date"
          value={filters.end_date || ""}
          onChange={(e) => update("end_date", e.target.value)}
          className={inputClass}
        />
      </div>

      {/* =====================================================
          Buttons
      ====================================================== */}

      <div className={`mt-3 flex flex-wrap gap-2 ${filterActionsClass}`}>
        <button
          type="button"
          onClick={onSearch}
          className={`btn btn-sm ${searchButtonClass}`}
        >
          Search
        </button>
        <button
          type="button"
          onClick={onReset}
          className={`btn btn-sm ${secondaryFilterButtonClass}`}
        >
          Reset
        </button>
      </div>
    </SearchFilterCard>
  );
}
