import React, { useEffect, useState } from "react";
import ReactSelect from "react-select";

import SectorService from "@/services/SectorService";
import WeightTransactionService from "@/services/WeightTransactionService";

export const emptyTransactionImage = {
  transaction_id: "",
  camera_no: "",
  captured_at: "",

  image: null,
  image_path: "",

  storage_backend: "public",
  content_type: "",
  size_bytes: "",
  checksum_sha256: "",

  extra_meta: "{}",

  weighing_id: "",
  sector_id: "",
  mode: "",
};

// =========================================================
// Style
// =========================================================

const inputClass =
  "h-9 w-full rounded border border-slate-300 bg-white px-3 text-xs text-slate-800 outline-none transition " +
  "placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 " +
  "dark:border-slate-600 dark:bg-slate-900/30 dark:text-slate-100 dark:placeholder:text-slate-500";

const selectClass =
  "h-9 w-full rounded border border-slate-300 bg-white px-3 text-xs text-slate-800 outline-none transition " +
  "focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 " +
  "dark:border-slate-600 dark:bg-slate-900 dark:text-white " +
  "[color-scheme:light] dark:[color-scheme:dark]";

const labelClass =
  "mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300";

const panelClass =
  "rounded-lg border border-blue-400/50 bg-transparent p-3 dark:border-blue-500/40";

// =========================================================
// Normal Field
// =========================================================

function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder = "",
  readOnly = false,
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>

      <input
        type={type}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        readOnly={readOnly}
        placeholder={placeholder}
        className={`${inputClass} ${
          readOnly
            ? "cursor-not-allowed bg-slate-100 text-slate-500 dark:bg-slate-800/40"
            : ""
        }`}
      />
    </div>
  );
}

// =========================================================
// Helper - Normalize API Array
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

// =========================================================
// Main Form
// =========================================================

export default function TransactionImageForm({
  formData,
  setFormData,
  onSubmit,
  loading = false,
  submitText = "Save",
  existingImageUrl = null,
}) {
  const [preview, setPreview] = useState(existingImageUrl);

  // =========================================================
  // Weight Transaction Dropdown
  // =========================================================

  const [transactions, setTransactions] = useState([]);
  const [transactionLoading, setTransactionLoading] = useState(false);

  // =========================================================
  // Sector Dropdown
  // =========================================================

  const [sectors, setSectors] = useState([]);
  const [sectorLoading, setSectorLoading] = useState(false);

  // =========================================================
  // Existing Image
  // =========================================================

  useEffect(() => {
    if (!formData.image) {
      setPreview(existingImageUrl || null);
    }
  }, [existingImageUrl, formData.image]);

  // =========================================================
  // Load Weight Transactions
  // Only Active
  // =========================================================

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        setTransactionLoading(true);

        const transactionService = new WeightTransactionService();

        const response = await transactionService.getAll();

        console.log("Weight Transaction Response:", response);

        const transactionData = normalizeArray(response);

        const activeTransactions = transactionData.filter((item) => {
          return String(item?.status || "").toLowerCase() === "active";
        });

        const options = activeTransactions.map((item) => ({
          // Database primary ID
          value: item?.id,

          // User will see WT260915001
          label:
            item?.transaction_id ||
            item?.transactionId ||
            item?.transaction_no ||
            item?.transactionNo ||
            `Transaction ${item?.id}`,

          // Keep full data for auto fill
          transaction: item,
        }));

        setTransactions(options);
      } catch (error) {
        console.error("Failed to load weight transactions:", error);

        setTransactions([]);
      } finally {
        setTransactionLoading(false);
      }
    };

    loadTransactions();
  }, []);

  // =========================================================
  // Load Sector List
  // =========================================================

  useEffect(() => {
    const loadSectors = async () => {
      try {
        setSectorLoading(true);

        const sectorService = new SectorService();

        const response = await sectorService.getSectorFilterList();

        console.log("Sector Response:", response);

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
  // Normal Change
  // =========================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // =========================================================
  // Transaction Change
  // =========================================================

  const handleTransactionChange = (selectedOption) => {
    if (!selectedOption) {
      setFormData((prev) => ({
        ...prev,
        transaction_id: "",
      }));

      return;
    }

    const transaction = selectedOption?.transaction || {};

    // Different possible API key names supported
    const weighingId =
      transaction?.weighing_id ??
      transaction?.weighingId ??
      transaction?.weighing?.id ??
      "";

    const sectorId =
      transaction?.sector_id ??
      transaction?.sectorId ??
      transaction?.sector?.id ??
      "";

    let mode =
      transaction?.mode ??
      transaction?.weight_type ??
      transaction?.weightType ??
      "";

    // Example: "Gross And Tare" হলে blank রাখছি,
    // কারণ imageটি Gross না Tare সেটা user select করবে।
    if (
      String(mode).toLowerCase() === "gross and tare" ||
      String(mode).toLowerCase() === "grossandtare"
    ) {
      mode = "";
    }

    setFormData((prev) => ({
      ...prev,

      // IMPORTANT:
      // display = WT260915001
      // save = database id
      transaction_id: selectedOption?.value || "",

      weighing_id: weighingId || prev.weighing_id,

      sector_id: sectorId || prev.sector_id,

      mode: mode || prev.mode,
    }));
  };

  // =========================================================
  // Sector Change
  // =========================================================

  const handleSectorChange = (selectedOption) => {
    setFormData((prev) => ({
      ...prev,

      // UI = Sector Name
      // Backend = Sector ID
      sector_id: selectedOption?.value || "",
    }));
  };

  // =========================================================
  // Image Change
  // =========================================================

  const handleImageChange = (e) => {
    const file = e.target.files?.[0] || null;

    setFormData((prev) => ({
      ...prev,
      image: file,
    }));

    if (!file) {
      setPreview(existingImageUrl || null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    setPreview(objectUrl);
  };

  // =========================================================
  // Selected Transaction
  // =========================================================

  const selectedTransaction =
    transactions.find(
      (item) => String(item?.value) === String(formData?.transaction_id),
    ) || null;

  // =========================================================
  // Selected Sector
  // =========================================================

  const selectedSector =
    sectors.find(
      (item) => String(item?.value) === String(formData?.sector_id),
    ) || null;

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        {/* ===================================================
            LEFT
        ==================================================== */}

        <div className="space-y-3 xl:col-span-8">
          {/* =================================================
              Transaction Information
          ================================================== */}

          <div className={panelClass}>
            <div className="mb-3 border-b border-slate-200 pb-2 text-xs font-semibold dark:border-slate-700">
              Transaction Information
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {/* =============================================
                  Transaction Dropdown
              ============================================== */}

              <div>
                <label className={labelClass}>Transaction</label>

                <ReactSelect
                  className="react-select"
                  classNamePrefix="select"
                  isSearchable
                  isClearable
                  isLoading={transactionLoading}
                  options={transactions}
                  value={selectedTransaction}
                  onChange={handleTransactionChange}
                  placeholder="Select Transaction..."
                  noOptionsMessage={() => "No active transaction found"}
                />
              </div>

              {/* Camera */}

              <Field
                label="Camera No"
                name="camera_no"
                value={formData.camera_no}
                onChange={handleChange}
                placeholder="CAM-01"
              />

              {/* Captured At */}

              <Field
                label="Captured At"
                name="captured_at"
                type="datetime-local"
                value={formData.captured_at}
                onChange={handleChange}
              />

              {/* Weighing */}

              <Field
                label="Weighing ID"
                name="weighing_id"
                type="number"
                value={formData.weighing_id}
                onChange={handleChange}
                placeholder="1001"
              />

              {/* =============================================
                  Sector Dropdown
              ============================================== */}

              <div>
                <label className={labelClass}>Sector</label>

                <ReactSelect
                  className="react-select"
                  classNamePrefix="select"
                  isSearchable
                  isClearable
                  isLoading={sectorLoading}
                  options={sectors}
                  value={selectedSector}
                  onChange={handleSectorChange}
                  placeholder="Select Sector..."
                  noOptionsMessage={() => "No sector found"}
                />
              </div>

              {/* =============================================
                  Mode
              ============================================== */}

              <div>
                <label className={labelClass}>Mode</label>

                <select
                  name="mode"
                  value={formData.mode || ""}
                  onChange={handleChange}
                  className={selectClass}
                >
                  <option value="">Select Mode</option>

                  <option value="Gross">Gross</option>

                  <option value="Tare">Tare</option>
                </select>
              </div>
            </div>
          </div>

          {/* =================================================
              Storage Information
          ================================================== */}

          <div className={panelClass}>
            <div className="mb-3 border-b border-slate-200 pb-2 text-xs font-semibold dark:border-slate-700">
              Storage Information
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {/* Storage Backend */}

              <div>
                <label className={labelClass}>Storage Backend</label>

                <select
                  name="storage_backend"
                  value={formData.storage_backend || "public"}
                  onChange={handleChange}
                  className={selectClass}
                >
                  <option value="public">Public</option>

                  <option value="local">Local</option>
                </select>
              </div>

              {/* Existing Image Path */}

              <Field
                label="Existing Image Path"
                name="image_path"
                value={formData.image_path}
                onChange={handleChange}
                placeholder="Optional"
              />
            </div>
          </div>

          {/* =================================================
              Extra Meta
          ================================================== */}

          <div className={panelClass}>
            <label className={labelClass}>Extra Meta (JSON)</label>

            <textarea
              name="extra_meta"
              rows={5}
              value={formData.extra_meta || "{}"}
              onChange={handleChange}
              placeholder={`{
  "vehicle_no": "DHAKA-METRO-TA-1234",
  "operator": "Admin"
}`}
              className="w-full rounded border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-800 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900/30 dark:text-white"
            />
          </div>
        </div>

        {/* ===================================================
            RIGHT
        ==================================================== */}

        <div className="space-y-3 xl:col-span-4">
          {/* =================================================
              Transaction Image
          ================================================== */}

          <div className={panelClass}>
            <div className="mb-3 border-b border-slate-200 pb-2 text-xs font-semibold dark:border-slate-700">
              Transaction Image
            </div>

            <div className="overflow-hidden rounded border border-dashed border-slate-400 bg-slate-50 dark:bg-slate-900/30">
              {preview ? (
                <img
                  src={preview}
                  alt="Transaction"
                  className="h-[240px] w-full object-contain"
                />
              ) : (
                <div className="flex h-[240px] items-center justify-center text-xs text-slate-400">
                  No image selected
                </div>
              )}
            </div>

            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="mt-3 block w-full text-xs"
            />

            <p className="mt-1 text-[10px] text-slate-400">
              Maximum image size: 10 MB
            </p>
          </div>

          {/* =================================================
              Image Metadata
          ================================================== */}

          <div className={panelClass}>
            <div className="mb-3 border-b border-slate-200 pb-2 text-xs font-semibold dark:border-slate-700">
              Image Metadata
            </div>

            <div className="space-y-2">
              <Field
                label="Content Type"
                name="content_type"
                value={formData.content_type}
                onChange={handleChange}
                placeholder="image/jpeg"
              />

              <Field
                label="Size Bytes"
                name="size_bytes"
                type="number"
                value={formData.size_bytes}
                onChange={handleChange}
                placeholder="Automatic"
              />

              <Field
                label="SHA-256 Checksum"
                name="checksum_sha256"
                value={formData.checksum_sha256}
                onChange={handleChange}
                placeholder="Automatic"
              />
            </div>

            <p className="mt-2 text-[10px] text-slate-400">
              Image upload করলে backend Content Type, Size এবং Checksum
              automatically generate করবে।
            </p>
          </div>
        </div>
      </div>

      {/* =====================================================
          Action
      ====================================================== */}

      <div className="flex justify-end border-t border-slate-200 pt-3 dark:border-slate-700">
        <button
          type="submit"
          disabled={loading}
          className="min-w-[120px] rounded bg-blue-600 px-5 py-2 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Saving..." : submitText}
        </button>
      </div>
    </form>
  );
}
