import { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import { toast } from "react-toastify";
import StatusUpdateModal from "@/components/ui/StatusUpdateDialog";
import DealerService from "@/services/DealerService";
import LbOrderService from "@/services/LbOrderService";

const UpdateWastageOrderStatus = ({
  details,
  orderId,
  saleCategoryId,
  saleType,
  currentStatus,
  dealerId,
  onSuccess,
  onOpen,
  label,
}) => {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [dealerBalance, setDealerBalance] = useState("Loading...");
  const [loading, setLoading] = useState(false);

  // =====================================
  // Category identification
  // =====================================
  const rawCategoryId =
    saleCategoryId ?? details?.saleCategoryId ?? details?.saleCategory?.id;

  const numericCategoryId = Number(rawCategoryId);

  const detectedSaleType = String(
    saleType ?? details?.saleType ?? "",
  ).toLowerCase();

  const hasCategoryId =
    rawCategoryId !== undefined &&
    rawCategoryId !== null &&
    rawCategoryId !== "";

  // Prioritize actual category ID.
  // Use saleType only when category ID is missing.
  const isOthers = hasCategoryId
    ? numericCategoryId === 8
    : detectedSaleType === "service";

  const isWastage = hasCategoryId
    ? numericCategoryId === 7
    : detectedSaleType !== "service" && detectedSaleType !== "";

  const selectedOrderId = orderId ?? details?.id;

  const orderStatus = String(
    currentStatus ?? details?.status?.status ?? details?.status ?? "",
  ).toLowerCase();

  // Keep actual database status, not Approved.
  useEffect(() => {
    setStatus(orderStatus);
  }, [selectedOrderId, orderStatus]);

  // =====================================
  // Status Dropdown
  // =====================================
  const statusOptions = isOthers
    ? [
        { label: "Pending", value: "pending" },
        { label: "Approved", value: "approved" },
        { label: "Declined", value: "declined" },
      ]
    : [
        { label: "Delivered", value: "delivered" },
        { label: "Approved", value: "approved" },
        { label: "Declined", value: "declined" },
        { label: "Pending", value: "pending" },
      ];

  // =====================================
  // Load order details on modal open
  // =====================================
  useEffect(() => {
    if (!open) return;

    if (typeof onOpen === "function") {
      onOpen();
    }
  }, [open, selectedOrderId]);

  // =====================================
  // Dealer Balance
  // =====================================
  const selectedDealerId =
    dealerId ??
    (!details?.id || String(details.id) === String(selectedOrderId)
      ? (details?.dealer?.id ?? details?.dealerId)
      : null);

  useEffect(() => {
    if (!open) return;

    if (!selectedDealerId) {
      setDealerBalance("No Dealer Selected");
      return;
    }

    let active = true;

    const loadBalance = async () => {
      try {
        setDealerBalance("Loading...");

        const response = await new DealerService().getDealerBalance(
          selectedDealerId,
        );

        if (!active) return;

        setDealerBalance(
          response?.balance ?? response?.data?.balance ?? "0.00",
        );
      } catch (error) {
        if (!active) return;

        console.error("Dealer balance error:", error);
        setDealerBalance("0.00");
        toast.error("Failed to fetch dealer balance.");
      }
    };

    loadBalance();

    return () => {
      active = false;
    };
  }, [open, selectedDealerId]);

  // =====================================
  // Status Update
  // =====================================
  const onConfirm = async () => {
    if (loading) return;

    if (!selectedOrderId) {
      toast.error("Order ID not found.");
      return;
    }

    if (!isOthers && !isWastage) {
      toast.error("Order category could not be identified.");
      console.error("Invalid category:", {
        orderId: selectedOrderId,
        rawCategoryId,
        saleType,
      });
      return;
    }

    if (!status) {
      toast.error("Please select a status.");
      return;
    }

    // ===================================
    // Others validation
    // ===================================
    if (isOthers) {
      if (orderStatus !== "pending") {
        toast.error("Only pending Others orders can be updated.");
        return;
      }

      if (!["approved", "declined"].includes(status)) {
        toast.error("Please select Approved or Declined.");
        return;
      }
    }

    try {
      setLoading(true);

      const service = new LbOrderService();

      if (isOthers) {
        // Category 8
        // POST Others Status API
        await service.updateOthersStatus(selectedOrderId, status);

        toast.success(
          status === "approved"
            ? "Others order approved successfully."
            : "Others order declined successfully.",
        );
      } else {
        // Category 7
        // Existing Wastage API unchanged
        await service.updateStatus(selectedOrderId, status);
      }

      setOpen(false);

      if (typeof onSuccess === "function") {
        await onSuccess();
      }
    } catch (error) {
      console.error("Status update failed:", error);

      if (isOthers) {
        toast.error(
          error?.response?.data?.message ||
            "Failed to update Others order status.",
        );
      }
      // Existing Wastage service handles its own toast.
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
      title={isOthers ? "Others Order Status Update" : "WS Order Status Update"}
      label={label}
    >
      <form
        className="text-base text-slate-900 dark:text-slate-300"
        onSubmit={(e) => e.preventDefault()}
      >
        {/* Dealer Balance */}
        <div className="rounded-lg bg-gray-100 p-4 text-center shadow-md">
          <h6 className="text-lg font-medium">
            Dealer Balance:
            <span className="ml-2 flex items-center justify-center font-bold text-green-700">
              {dealerBalance}
            </span>
          </h6>
        </div>

        {/* Status Dropdown */}
        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={statusOptions}
          className="my-4"
          disabled={loading}
        />
      </form>
    </StatusUpdateModal>
  );
};

export default UpdateWastageOrderStatus;
