import { useEffect, useState } from "react";
import Select from "@/old/components/ui/Select.jsx";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import StatusUpdateModal from "@/old/components/ui/StatusUpdateDialog.jsx";
import StockAdjustmentService from "@/services/StockAdjustmentService.js";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateStockAdjustmentStatus = ({ details, onSuccess, onOpen, label }) => {
  const [open, setOpen] = useState(false);

  console.log("label", label);

  // Form state
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      //console.log("Details Data", details); // Check what `details` contains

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
  //     setSuccess('');
  //     setError('');

  //     const svc = new StockAdjustmentService();
  //     const data = await svc.updateStatus(details?.id, status);
  //     setOpen(false);

  //     const msg = 'Status updated successfully';
  //     setSuccess(msg);
  //     await onSuccess();
  //     toast.success(msg);
  //   } catch (err) {
  //     setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
  //     console.log(err);
  //     setValMsgs(err?.response?.data?.errors);
  //   }
  //   setLoading(false);
  // }
  async function onConfirm() {
    setLoading(true);
    try {
      const svc = new StockAdjustmentService();
      await svc.updateStatus(details?.adjId, status); // Correct adjId and status
      setOpen(false);
      setSuccess("Status updated successfully");
      toast.success("Status updated successfully");
      onSuccess(status); // Pass the updated status
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) {
      onOpen();
    }
  }, [open]);

  return (
    <StatusUpdateModal
      open={open}
      setOpen={setOpen}
      status={label} // Pass in the label here to get color based on status
      onConfirm={onConfirm}
      loading={loading}
      title="Stock Adjustment Status Update"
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

export default UpdateStockAdjustmentStatus;
