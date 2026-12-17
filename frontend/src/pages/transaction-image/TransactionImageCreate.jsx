import React, { useState } from "react";

import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

import TransactionImageService from "@/services/TransactionImageService.js";

import TransactionImageForm, {
  emptyTransactionImage,
} from "./TransactionImageForm.jsx";

const service = new TransactionImageService();

// =========================================================
// Current Local Date Time
// =========================================================

const localDateTime = () => {
  const d = new Date();

  const pad = (n) => String(n).padStart(2, "0");

  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};

export default function TransactionImageCreate() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    ...emptyTransactionImage,

    captured_at: localDateTime(),
  });

  // =========================================================
  // Submit
  // =========================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      // ================================================
      // Validate Extra Meta JSON
      // ================================================

      JSON.parse(formData.extra_meta || "{}");

      // ================================================
      // Payload
      // ================================================

      const payload = {
        ...formData,
      };

      // Form থেকে status যাবে না
      delete payload.ingest_status;

      console.log("Transaction Image Payload:", payload);

      /*
       Example:

       {
         transaction_id: 1,
         camera_no: "CAM-01",
         captured_at: "2026-09-20T11:30",
         weighing_id: 1001,
         sector_id: 47,
         mode: "Gross",
         ...
       }

       transaction_id = Weight Transaction DB ID
      */

      const response = await service.create(payload);

      toast.success(
        response?.message || "Transaction image created successfully",
      );

      navigate("/transaction-images");
    } catch (error) {
      // JSON error
      if (error instanceof SyntaxError) {
        toast.error("Extra Meta must be valid JSON.");

        return;
      }

      console.error(error);

      const errors = error?.response?.data?.errors;

      const firstError = errors ? Object.values(errors)?.[0]?.[0] : null;

      toast.error(
        firstError || error?.response?.data?.message || "Create failed",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* =====================================================
          Header
      ====================================================== */}

      <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-700">
        <div>
          <h1 className="text-lg font-semibold">Create Transaction Image</h1>

          <p className="text-[11px] text-slate-400">
            Add weight scale transaction camera image
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/transaction-images")}
          className="rounded bg-slate-600 px-3 py-1.5 text-xs text-white hover:bg-slate-700"
        >
          ← Back
        </button>
      </div>

      {/* =====================================================
          Form
      ====================================================== */}

      <TransactionImageForm
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        loading={loading}
        submitText="Create"
      />
    </div>
  );
}
