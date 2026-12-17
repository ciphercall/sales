import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import WeightTransactionService from "@/services/WeightTransactionService.js";

import WeightTransactionForm, {
  emptyWeightTransaction,
} from "./WeightTransactionForm.jsx";

const service = new WeightTransactionService();

export default function WeightTransactionCreate() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    ...emptyWeightTransaction,
  });

  const [loading, setLoading] = useState(false);

  const [dropdownData, setDropdownData] = useState({
    sectors: [],
    dealers: [],
    users: [],
  });

  // =========================================================
  // Dropdown Data
  // =========================================================
  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const response = await service.getFormDropdowns();

        setDropdownData({
          sectors: response?.sectors || [],
          dealers: response?.dealers || [],
          users: response?.users || [],
        });
      } catch (error) {
        console.error("Dropdown load error:", error);

        toast.error("Failed to load dropdown data");
      }
    };

    loadDropdowns();
  }, []);

  // =========================================================
  // Payload
  // =========================================================
  const buildPayload = () => {
    const payload = new FormData();

    Object.entries(formData).forEach(([key, value]) => {
      if (key === "isOutSidePosting") {
        payload.append(key, value ? "1" : "0");
        return;
      }

      payload.append(key, value === null || value === undefined ? "" : value);
    });

    return payload;
  };

  // =========================================================
  // Submit
  // =========================================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const response = await service.create(buildPayload());

      toast.success(
        response?.message || "Weight transaction created successfully",
      );

      navigate("/weight-transactions");
    } catch (error) {
      console.error(error);

      const errors = error?.response?.data?.errors;

      if (errors) {
        const firstError = Object.values(errors)?.[0]?.[0];

        toast.error(firstError || "Validation failed");
      } else {
        toast.error(error?.response?.data?.message || "Create failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
        <div>
          <h1 className="text-lg font-semibold leading-tight">
            Create Weight Transaction
          </h1>

          <p className="mt-0.5 text-[11px] text-slate-400">
            Add weight, vehicle, party and transaction information
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/weight-transactions")}
          className="rounded bg-slate-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-600"
        >
          ← Back
        </button>
      </div>

      {/* Form */}
      <WeightTransactionForm
        formData={formData}
        setFormData={setFormData}
        dropdownData={dropdownData}
        onSubmit={handleSubmit}
        loading={loading}
        submitText="Create"
      />
    </div>
  );
}
