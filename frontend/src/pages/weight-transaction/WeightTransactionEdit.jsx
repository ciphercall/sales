import React, { useEffect, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { toast } from "react-toastify";

import WeightTransactionService from "@/services/WeightTransactionService.js";

import WeightTransactionForm, {
  emptyWeightTransaction,
} from "./WeightTransactionForm.jsx";

const service = new WeightTransactionService();

const dateTimeLocal = (value) => {
  if (!value) return "";

  return String(value).replace(" ", "T").slice(0, 16);
};

export default function WeightTransactionEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    ...emptyWeightTransaction,
  });

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await service.getOne(id);

        setFormData({
          ...emptyWeightTransaction,
          ...data,

          gross_time: dateTimeLocal(data?.gross_time),

          tare_time: dateTimeLocal(data?.tare_time),

          isOutSidePosting: Boolean(data?.isOutSidePosting),
        });
      } catch (error) {
        console.error(error);

        toast.error("Failed to load weight transaction");
      } finally {
        setPageLoading(false);
      }
    };

    load();
  }, [id]);

  const buildPayload = () => {
    const payload = new FormData();

    Object.entries(formData).forEach(([key, value]) => {
      // id / timestamps update payload-এ পাঠাবো না
      if (["id", "created_at", "updated_at"].includes(key)) {
        return;
      }

      if (key === "isOutSidePosting") {
        payload.append(key, value ? "1" : "0");
        return;
      }

      payload.append(key, value === null || value === undefined ? "" : value);
    });

    return payload;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const response = await service.update(id, buildPayload());

      toast.success(
        response?.message || "Weight transaction updated successfully",
      );

      //   navigate(`/weight-transactions/${id}`);
      navigate(`/weight-transactions`);
    } catch (error) {
      console.error(error);

      const errors = error?.response?.data?.errors;

      if (errors) {
        toast.error(Object.values(errors)?.[0]?.[0] || "Validation failed");
      } else {
        toast.error(error?.response?.data?.message || "Update failed");
      }
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <h1 className="text-2xl font-semibold">Edit Weight Transaction</h1>

        <button
          onClick={() => navigate(`/weight-transactions/${id}`)}
          className="rounded bg-gray-600 px-4 py-2 text-white"
        >
          Back
        </button>
      </div>

      <WeightTransactionForm
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        loading={loading}
        submitText="Update"
      />
    </div>
  );
}
