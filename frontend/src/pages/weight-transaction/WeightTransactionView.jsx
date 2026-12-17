import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import WeightTransactionService from "@/services/WeightTransactionService.js";

const service = new WeightTransactionService();

export default function WeightTransactionView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // =========================================================
  // Load Data
  // =========================================================
  useEffect(() => {
    const load = async () => {
      try {
        const response = await service.getOne(id);
        setData(response);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load record");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  // =========================================================
  // Helpers
  // =========================================================
  const formatNumber = (value) => {
    if (value === null || value === undefined || value === "") {
      return "-";
    }

    return Number(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatDateTime = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (["approved", "active", "completed", "valid"].includes(value)) {
      return "border-emerald-500 text-emerald-500";
    }

    if (["pending", "draft"].includes(value)) {
      return "border-amber-500 text-amber-500";
    }

    if (["declined", "cancelled", "inactive", "rejected"].includes(value)) {
      return "border-red-500 text-red-500";
    }

    return "border-slate-500 text-slate-500";
  };

  // =========================================================
  // Reusable Item
  // =========================================================
  const InfoItem = ({ label, value, highlight = false, className = "" }) => (
    <div
      className={`rounded-lg border border-gray-300 bg-transparent px-4 py-3 dark:border-slate-700/70 ${className}`}
    >
      <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-slate-400">
        {label}
      </p>

      <p
        className={`break-words text-sm font-medium ${
          highlight ? "text-emerald-500" : "text-gray-800 dark:text-slate-100"
        }`}
      >
        {value ?? "-"}
      </p>
    </div>
  );

  // =========================================================
  // Section
  // =========================================================
  const Section = ({ title, subtitle, children }) => (
    <div className="overflow-hidden rounded-xl border border-gray-300 bg-transparent dark:border-slate-700/60">
      <div className="border-b border-gray-300 px-5 py-4 dark:border-slate-700/60">
        <h2 className="text-base font-semibold text-gray-800 dark:text-slate-100">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
            {subtitle}
          </p>
        )}
      </div>

      <div className="p-5">{children}</div>
    </div>
  );

  // =========================================================
  // Loading
  // =========================================================
  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="text-sm text-gray-500 dark:text-slate-400">
          Loading transaction details...
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-lg border border-red-500/40 bg-transparent p-5 text-red-500">
        Record not found.
      </div>
    );
  }

  const grossWeight = Number(data.gross_weight || 0);
  const tareWeight = Number(data.tare_weight || 0);

  const calculatedNet =
    grossWeight || tareWeight ? grossWeight - tareWeight : 0;

  return (
    <div className="space-y-5">
      {/* =====================================================
          Header
      ====================================================== */}
      <div className="rounded-xl border border-gray-300 bg-transparent p-5 dark:border-slate-700/60">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-gray-800 dark:text-slate-100">
                Weight Transaction Details
              </h1>

              <span
                className={`rounded-full border bg-transparent px-3 py-1 text-xs font-semibold capitalize ${getStatusClass(
                  data.status,
                )}`}
              >
                {data.status || "N/A"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 dark:text-slate-400">
              <span>
                Transaction:
                <span className="ml-1 font-medium text-gray-800 dark:text-slate-200">
                  {data.transaction_id || "-"}
                </span>
              </span>

              <span>
                Record ID:
                <span className="ml-1 font-medium text-gray-800 dark:text-slate-200">
                  #{data.id}
                </span>
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate(`/weight-transaction-edit/${data.id}`)}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-amber-600"
            >
              Edit
            </button>

            <button
              type="button"
              onClick={() => navigate("/weight-transactions")}
              className="rounded-lg border border-gray-400 bg-transparent px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 dark:border-slate-600 dark:text-white dark:hover:bg-slate-800/30"
            >
              Back
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================
          Quick Summary
      ====================================================== */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-300 bg-transparent p-4 dark:border-slate-700/60">
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Gross Weight
          </p>

          <p className="mt-1 text-xl font-semibold text-gray-800 dark:text-slate-100">
            {formatNumber(data.gross_weight)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-300 bg-transparent p-4 dark:border-slate-700/60">
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Tare Weight
          </p>

          <p className="mt-1 text-xl font-semibold text-gray-800 dark:text-slate-100">
            {formatNumber(data.tare_weight)}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/50 bg-transparent p-4">
          <p className="text-xs text-emerald-500">Real Net</p>

          <p className="mt-1 text-xl font-semibold text-emerald-500">
            {formatNumber(data.real_net)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-300 bg-transparent p-4 dark:border-slate-700/60">
          <p className="text-xs text-gray-500 dark:text-slate-400">Amount</p>

          <p className="mt-1 text-xl font-semibold text-gray-800 dark:text-slate-100">
            {formatNumber(data.amount)}
          </p>
        </div>
      </div>

      {/* =====================================================
          Transaction Information
      ====================================================== */}
      <Section
        title="Transaction Information"
        subtitle="Basic transaction, vehicle and material information"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <InfoItem
            label="Transaction ID"
            value={data.transaction_id}
            highlight
          />

          <InfoItem label="Weight Type" value={data.weight_type} />

          <InfoItem label="Transfer Type" value={data.transfer_type} />

          <InfoItem label="Select Mode" value={data.select_mode} />

          <InfoItem label="Vehicle Type" value={data.vehicle_type} />

          <InfoItem label="Vehicle No" value={data.vehicle_no} />

          <InfoItem label="Material" value={data.material} />

          <InfoItem label="Product Type" value={data.productType} />
        </div>
      </Section>

      {/* =====================================================
          Weight Information
      ====================================================== */}
      <Section
        title="Weight Information"
        subtitle="Gross, tare and operator information"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <InfoItem
            label="Gross Weight"
            value={formatNumber(data.gross_weight)}
          />

          <InfoItem
            label="Gross Time"
            value={formatDateTime(data.gross_time)}
          />

          <InfoItem label="Gross Operator" value={data.gross_operator} />

          <InfoItem
            label="Tare Weight"
            value={formatNumber(data.tare_weight)}
          />

          <InfoItem label="Tare Time" value={formatDateTime(data.tare_time)} />

          <InfoItem label="Tare Operator" value={data.tare_operator} />

          <InfoItem
            label="Calculated Net"
            value={formatNumber(calculatedNet)}
          />

          <InfoItem
            label="Real Net"
            value={formatNumber(data.real_net)}
            highlight
          />

          <InfoItem label="Volume" value={formatNumber(data.volume)} />
        </div>
      </Section>

      {/* =====================================================
          Party & Reference Information
      ====================================================== */}
      <Section
        title="Party & Reference Information"
        subtitle="Customer, vendor, sale, purchase and sector details"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <InfoItem label="Customer ID" value={data.customer_id} />

          <InfoItem label="Customer Name" value={data.customer_name} />

          <InfoItem label="Vendor ID" value={data.vendor_id} />

          <InfoItem label="Vendor Name" value={data.vendor_name} />

          <InfoItem label="Sale ID" value={data.sale_id} />

          <InfoItem label="Purchase ID" value={data.purchase_id} />

          <InfoItem label="Sector ID" value={data.sector_id} />

          <InfoItem label="Sector Name" value={data.sector_name} />
        </div>
      </Section>

      {/* =====================================================
          Financial Information
      ====================================================== */}
      <Section
        title="Financial Information"
        subtitle="Price, amount, discount and deduction details"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <InfoItem label="Price" value={formatNumber(data.price)} />

          <InfoItem label="Amount" value={formatNumber(data.amount)} />

          <InfoItem label="Discount" value={formatNumber(data.discount)} />

          <InfoItem
            label="Real Net"
            value={formatNumber(data.real_net)}
            highlight
          />

          <InfoItem
            label="Detraction Qty"
            value={formatNumber(data.detractionQty)}
          />

          <InfoItem label="Deduction" value={formatNumber(data.deduction)} />

          <InfoItem label="Detection" value={data.detection} />

          <InfoItem
            label="Outside Posting"
            value={data.isOutSidePosting ? "Yes" : "No"}
          />
        </div>
      </Section>

      {/* =====================================================
          Additional Information
      ====================================================== */}
      <Section title="Additional Information">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-gray-300 bg-transparent p-4 dark:border-slate-700/70">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-slate-400">
              Note
            </p>

            <p className="whitespace-pre-wrap text-sm leading-6 text-gray-800 dark:text-slate-200">
              {data.note || "-"}
            </p>
          </div>

          <div className="rounded-lg border border-gray-300 bg-transparent p-4 dark:border-slate-700/70">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-slate-400">
              Others
            </p>

            <p className="whitespace-pre-wrap text-sm leading-6 text-gray-800 dark:text-slate-200">
              {data.others || "-"}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <InfoItem label="Username" value={data.username} />

          <InfoItem label="Status" value={data.status} />
        </div>
      </Section>
    </div>
  );
}
