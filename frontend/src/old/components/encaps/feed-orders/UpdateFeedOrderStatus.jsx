
import { useEffect, useState } from "react";
import Select from "@/old/components/ui/Select.jsx";
import { toast } from "react-toastify";
import StatusUpdateModal from "@/old/components/ui/StatusUpdateDialog.jsx";

import DealerService from "@/services/DealerService.js";
import FeedOrderService from "@/services/FeedOrderService.js";
import PaymentReceiveInfoService from "@/services/PaymentReceiveInfoService.js";

const formatAmount = (value) => {
  return Number(value ?? 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const UpdateFeedOrderStatus = ({
  details,
  onSuccess,
  onOpen,
  label,
}) => {
  const [open, setOpen] = useState(false);

  // Existing status state
  const [status, setStatus] = useState("");

  // Existing dealer balance
  const [dealerBalance, setDealerBalance] = useState("Loading...");

  // New payment receive summary
  const [paymentSummary, setPaymentSummary] = useState({
    pendingAmount: 0,
    authorizedAmount: 0,
    pendingCount: 0,
    authorizedCount: 0,
  });

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  // Existing status update loading
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (details) {
      setStatus(details.status || "");
    }
  }, [details]);

  // Existing dealer balance API
  const fetchDealerBalance = async (dealerId) => {
    try {
      setDealerBalance("Loading...");

      const response = await new DealerService()
        .getDealerBalance(dealerId);

      setDealerBalance(response?.balance ?? "0.00");
    } catch (error) {
      console.error("Failed to fetch dealer balance:", error);

      setDealerBalance("Unavailable");
      toast.error("Failed to fetch dealer balance.");
    }
  };

  // Fetch current dealer payment summary
  useEffect(() => {
    if (!open) return;

    const dealerId = details?.dealer?.id;

    if (!dealerId) {
      setPaymentSummary({
        pendingAmount: 0,
        authorizedAmount: 0,
        pendingCount: 0,
        authorizedCount: 0,
      });
      return;
    }

    let cancelled = false;

    const fetchPaymentSummary = async () => {
      setPaymentLoading(true);
      setPaymentError("");

      try {
        const data = await new PaymentReceiveInfoService()
          .getDealerPaymentStatusSummary(dealerId);

        if (!cancelled) {
          setPaymentSummary({
            pendingAmount: Number(data?.pendingAmount ?? 0),
            authorizedAmount: Number(data?.authorizedAmount ?? 0),
            pendingCount: Number(data?.pendingCount ?? 0),
            authorizedCount: Number(data?.authorizedCount ?? 0),
          });
        }
      } catch (error) {
        console.error("Payment summary fetch failed:", error);

        if (!cancelled) {
          setPaymentError("Unable to load payment receive summary.");
        }
      } finally {
        if (!cancelled) {
          setPaymentLoading(false);
        }
      }
    };

    fetchPaymentSummary();

    return () => {
      cancelled = true;
    };
  }, [open, details?.dealer?.id]);

  // Existing modal open logic
  useEffect(() => {
    if (!open) return;

    onOpen?.();
  }, [open]);

  // Existing dealer balance fetch
  useEffect(() => {
    if (!open) return;

    if (details?.dealer?.id) {
      fetchDealerBalance(details.dealer.id);
    } else {
      setDealerBalance("No Dealer Selected");
    }
  }, [open, details?.dealer?.id]);

  // Existing status update logic (unchanged)
  const onConfirm = async () => {
    setLoading(true);

    try {
      const svc = new FeedOrderService();

      await svc.updateStatus(details?.id, status);

      setOpen(false);

      toast.success("Status updated successfully");

      await onSuccess?.();
    } catch (err) {
      console.error("Error updating status:", err);
      toast.error("Failed to update status.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <StatusUpdateModal
      open={open}
      setOpen={setOpen}
      status={label}
      onConfirm={onConfirm}
      loading={loading}
      title="Feed Order Status Update"
      label={label}
    >
      <form className="text-base text-slate-900 dark:text-slate-300">

        {/* Dealer Balance + Payment Summary */}
        <div className="rounded-lg border border-slate-200 bg-gray-100 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800">

          {/* Existing Dealer Balance */}
          <div className="text-center">
            <h6 className="text-xs font-medium text-slate-500 dark:text-slate-300">
              Dealer Balance
            </h6>

            <div className="mt-1 text-lg font-bold text-green-700 dark:text-green-400">
              {dealerBalance === "Loading..." ||
              dealerBalance === "Unavailable" ||
              dealerBalance === "No Dealer Selected"
                ? dealerBalance
                : `৳${formatAmount(dealerBalance)}`}
            </div>
          </div>

          {/* Divider */}
          <div className="my-3 border-t border-slate-300 dark:border-slate-600" />

          {/* Pending and Authorized */}
          {paymentLoading ? (
            <div className="py-2 text-center text-xs text-slate-500 dark:text-slate-400">
              Loading payment receive summary...
            </div>
          ) : paymentError ? (
            <div className="rounded-md bg-red-50 p-2 text-center text-xs text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {paymentError}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">

              {/* Pending */}
              <div className="rounded-md border border-amber-200 bg-white p-2 text-center dark:border-amber-700/40 dark:bg-slate-900">

                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Pending Receive
                </div>

                <div className="mt-1 text-sm font-bold text-amber-600 dark:text-amber-400">
                  ৳{formatAmount(paymentSummary.pendingAmount)}
                </div>

                <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  {paymentSummary.pendingCount} Voucher(s)
                </div>
              </div>

              {/* Authorized */}
              <div className="rounded-md border border-cyan-200 bg-white p-2 text-center dark:border-cyan-700/40 dark:bg-slate-900">

                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Authorized Receive
                </div>

                <div className="mt-1 text-sm font-bold text-cyan-600 dark:text-cyan-400">
                  ৳{formatAmount(paymentSummary.authorizedAmount)}
                </div>

                <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  {paymentSummary.authorizedCount} Voucher(s)
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Existing Status Dropdown */}
        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            { label: "Approved", value: "approved" },
            { label: "Declined", value: "declined" },
            { label: "Pending", value: "pending" },
          ]}
          className="my-4"
        />
      </form>
    </StatusUpdateModal>
  );
};

export default UpdateFeedOrderStatus;
