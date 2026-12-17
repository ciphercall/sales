import React, { useEffect, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { toast } from "react-toastify";

import TransactionImageService from "@/services/TransactionImageService.js";

import TransactionImageForm, {
  emptyTransactionImage,
} from "./TransactionImageForm.jsx";

const service = new TransactionImageService();

// =========================================================
// Convert Date
// =========================================================

const toDateTimeLocal = (value) => {
  if (!value) return "";

  return value.replace(" ", "T").slice(0, 16);
};

export default function TransactionImageEdit() {
  const { id } = useParams();

  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [existingImageUrl, setExistingImageUrl] = useState(null);

  const [formData, setFormData] = useState({
    ...emptyTransactionImage,
  });

  // =========================================================
  // Load
  // =========================================================

  useEffect(() => {
    const load = async () => {
      try {
        const data = await service.getOne(id);

        setExistingImageUrl(data?.image_url || null);

        setFormData({
          transaction_id: data?.transaction_id || "",

          camera_no: data?.camera_no || "",

          captured_at: toDateTimeLocal(data?.captured_at),

          image: null,

          image_path: data?.image_path || "",

          storage_backend: data?.storage_backend || "public",

          content_type: data?.content_type || "",

          size_bytes: data?.size_bytes || "",

          checksum_sha256: data?.checksum_sha256 || "",

          extra_meta: JSON.stringify(data?.extra_meta || {}, null, 2),

          weighing_id: data?.weighing_id || "",

          sector_id: data?.sector_id || "",

          mode: data?.mode || "",
        });
      } catch (error) {
        console.error(error);

        toast.error(
          error?.response?.data?.message || "Failed to load transaction image",
        );
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  // =========================================================
  // Submit
  // =========================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      JSON.parse(formData.extra_meta || "{}");

      const payload = {
        ...formData,
      };

      // Edit form থেকেও status যাবে না
      delete payload.ingest_status;

      const response = await service.update(id, payload);

      toast.success(
        response?.message || "Transaction image updated successfully",
      );

      navigate(`/transaction-images/${id}`);
    } catch (error) {
      if (error instanceof SyntaxError) {
        toast.error("Extra Meta must be valid JSON.");

        return;
      }

      console.error(error);

      const errors = error?.response?.data?.errors;

      const firstError = errors ? Object.values(errors)?.[0]?.[0] : null;

      toast.error(
        firstError || error?.response?.data?.message || "Update failed",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-10 text-center">Loading...</div>;
  }

  return (
    <div className="space-y-3">
      {/* Header */}

      <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-700">
        <div>
          <h1 className="text-lg font-semibold">Update Transaction Image</h1>

          <p className="text-[11px] text-slate-400">
            Update weight scale transaction camera image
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

      {/* Form */}

      <TransactionImageForm
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        loading={saving}
        submitText="Update"
        existingImageUrl={existingImageUrl}
      />
    </div>
  );
}
