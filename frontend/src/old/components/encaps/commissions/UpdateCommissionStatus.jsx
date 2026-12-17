import { useEffect, useState } from "react";
import Select from "@/old/components/ui/Select.jsx";
import { toast } from "react-toastify";
import StatusUpdateModal from "@/old/components/ui/StatusUpdateDialog.jsx";
import FeedCommissionService from "@/services/FeedCommissionService.js";

const UpdateCommissionStatus = ({ details, onSuccess, onOpen, label }) => {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  // Determine if this record is already "old"
  const isOldRecord = details?.status === "old";

  useEffect(() => {
    if (details) {
      setStatus(details.status || "");
    }
  }, [details]);

  useEffect(() => {
    if (open) {
      onOpen();
    }
  }, [open, onOpen]);

  const onConfirm = async () => {
    if (loading) return; // Prevent multiple submissions
    setLoading(true); // Start loading
    try {
      const svc = new FeedCommissionService();
      await svc.updateStatus(details?.id, status);
      setOpen(false);
      toast.success("Status updated successfully");
      await onSuccess();
    } catch (err) {
      console.error("Error updating status:", err);
      toast.error("Failed to update status.");
    } finally {
      setLoading(false); // Stop loading
    }
  };
  
  return (
    <StatusUpdateModal
      open={open}
      setOpen={setOpen}
      status={label}
      onConfirm={onConfirm}
      loading={loading}
      title="Commission Status Update"
      label={label}
      // Optionally, pass a prop to disable confirm button if your modal supports it:
      disableConfirm={isOldRecord}
    >
      {isOldRecord ? (
        <p className="text-red-500">
          This record has an "old" status and cannot be updated.
        </p>
      ) : (
        <form className="text-base text-slate-900 dark:text-slate-300">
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
            disabled={isOldRecord}
          />
        </form>
      )}
    </StatusUpdateModal>
  );
};

export default UpdateCommissionStatus;
