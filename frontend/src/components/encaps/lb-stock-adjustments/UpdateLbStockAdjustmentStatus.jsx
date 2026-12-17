import { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import StatusUpdateModal from "@/components/ui/StatusUpdateDialog";
import LbStockAdjustmentService from "@/services/LbStockAdjustmentService";

const UpdateLbStockAdjustmentStatus = ({
  details,
  onSuccess,
  onOpen,
  label,
}) => {
  const [open, setOpen] = useState(false);

  console.log("label", label);

  // Form state
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      console.log("Details Data", details); // Check what `details` contains

      setStatus(details.status || "");
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // async function onConfirm() {
  //   setLoading(true);
  //   try {
  //     const svc = new LbStockAdjustmentService();
  //     await svc.updateStatus(details?.adjId, status); // Correct adjId and status
  //     setOpen(false);
  //     setSuccess("Status updated successfully");
  //     toast.success("Status updated successfully");
  //     onSuccess(status); // Pass the updated status
  //   } catch (err) {
  //     setError("Something went wrong!");
  //     setValMsgs(err?.response?.data?.errors);
  //   } finally {
  //     setLoading(false);
  //   }
  // }

  // useEffect(() => {
  //   if (open) {
  //     onOpen();
  //   }
  // }, [open]);

async function onConfirm() {
  if (loading || !details?.adjId || !status) return;

  setLoading(true);
  setError("");
  setValMsgs({});

  try {
    const svc = new LbStockAdjustmentService();

    await svc.updateStatus(details.adjId, status);

  } catch (err) {
    setError(
      err?.response?.data?.message ||
      "Something went wrong!"
    );

    setValMsgs(err?.response?.data?.errors || {});
    setLoading(false);
    return;
  }

  // Backend succeeded; update the parent table.
  setOpen(false);
  setSuccess("Status updated successfully");

  onSuccess?.(status);

  setLoading(false);
}


useEffect(() => {
  if (open) {
    onOpen?.();
  }
}, [open, onOpen]);

  return (
    <StatusUpdateModal
      open={open}
      setOpen={setOpen}
      status={label} // Pass in the label here to get color based on status
      onConfirm={onConfirm}
      loading={loading}
      title="LB Stock Adjustment Status Update"
      label={label}
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <Select
          label={"Status"}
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

export default UpdateLbStockAdjustmentStatus;
