
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import ExpenditureVoucherService from "@/services/ExpenditureVoucherService.js";
import ExpenedDesertForm, {
  normalizeVoucher,
} from "./ExpenedDesertForm";

const service = new ExpenditureVoucherService();

export default function ExpenedDesertUpdate() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [voucher, setVoucher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchVoucher = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await service.getOne(id);

        if (!active) return;

        if (!response) {
          setError("Expenditure voucher not found.");
          return;
        }

        if (response.status !== "draft") {
          toast.error("Only draft vouchers can be updated.");
          navigate(`/old-accounts/expenditure-vouchers/${id}`, {
            replace: true,
          });
          return;
        }

        setVoucher(normalizeVoucher(response));
      } catch (err) {
        if (!active) return;

        setError(
          err.response?.data?.message ||
            "Failed to load expenditure voucher."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchVoucher();

    return () => {
      active = false;
    };
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="p-10 text-center text-slate-500">
        Loading expenditure voucher...
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
          {error}
        </div>

        <button
          onClick={() => navigate("/old-accounts/expenditure-vouchers")}
          className="mt-4 rounded-lg bg-indigo-600 px-5 py-2 text-white"
        >
          Back to List
        </button>
      </div>
    );
  }

  if (!voucher) return null;

  return (
    <ExpenedDesertForm
      key={id}
      editId={id}
      initialData={voucher}
    />
  );
}
