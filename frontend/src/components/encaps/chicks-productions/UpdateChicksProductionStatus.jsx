import { useEffect, useRef, useState } from "react";
import Select from "@/components/ui/Select";
import { toast } from "react-toastify";
import StatusUpdateModal from "@/components/ui/StatusUpdateDialog";
import ChicksProductionService from "@/services/ChicksProductionService";
import Textinput from "@/components/ui/Textinput";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateChicksProductionStatus = ({
  details,
  onSuccess,
  onOpen,
  label,
}) => {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [detailsList, setDetailsList] = useState([]);
  const [loading, setLoading] = useState(false);

  const submitLockRef = useRef(false);

  const [valMsgs, setValMsgs] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [totalApproxQty, setTotalApproxQty] = useState(0);
  const [totalFinalQty, setTotalFinalQty] = useState(0);
  const totalEggSetting = details?.totalEggSetting || 0;

  useEffect(() => {
    if (details) {
      setStatus(details.status || "");
      setDetailsList(details.details || []);
    }
  }, [details]);

  useEffect(() => {
    if (open) {
      onOpen();
    }
  }, [open]);

  // Auto-calculate totals
  useEffect(() => {
    const approxSum = detailsList.reduce(
      (sum, item) => sum + (parseFloat(item.approxQty) || 0),
      0,
    );
    const finalSum = detailsList.reduce(
      (sum, item) => sum + (parseFloat(item.finalQty) || 0),
      0,
    );
    setTotalApproxQty(approxSum);
    setTotalFinalQty(finalSum);
  }, [detailsList]);

  const handleFinalQtyChange = (index, value) => {
    const updated = [...detailsList];
    updated[index].finalQty = value;
    setDetailsList(updated);
  };

  const onConfirm = async () => {
    if (submitLockRef.current || loading) return;

    submitLockRef.current = true;
    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const validationErrors = {};

      // ✅ Only run validation if status is "finalized"
      // if (status === 'finalized') {
      //   detailsList.forEach((item, index) => {
      //     if (!item.finalQty || Number(item.finalQty) <= 0) {
      //       validationErrors[index] = 'Final Qty must be greater than 0';
      //     }
      //   });

      //   if (Object.keys(validationErrors).length > 0) {
      //     setValMsgs(validationErrors);
      //     toast.error('Please fix validation errors before submitting.');
      //     setLoading(false);
      //     return;
      //   }

      //   if (
      //     Number(totalApproxQty) > Number(totalEggSetting) ||
      //     Number(totalFinalQty) > Number(totalEggSetting)
      //   ) {
      //     toast.error(
      //       `Approx Qty (${totalApproxQty}) or Final Qty (${totalFinalQty}) cannot exceed Total Egg Setting (${totalEggSetting})`
      //     );
      //     setLoading(false);
      //     return;
      //   }
      // }

      // ✅ Validation if status is "finalized" OR "approx"
      if (status === "finalized" || status === "approx") {
        detailsList.forEach((item, index) => {
          if (status === "finalized") {
            if (!item.finalQty || Number(item.finalQty) <= 0) {
              validationErrors[index] = "Final Qty must be greater than 0";
            }
          }
        });

        if (Object.keys(validationErrors).length > 0) {
          setValMsgs(validationErrors);
          toast.error("Please fix validation errors before submitting.");
          setLoading(false);
          return;
        }

        if (
          Number(totalApproxQty) > Number(totalEggSetting) ||
          Number(totalFinalQty) > Number(totalEggSetting)
        ) {
          toast.error(
            `Approx Qty (${totalApproxQty}) or Final Qty (${totalFinalQty}) cannot exceed Total Egg Setting (${totalEggSetting})`,
          );
          setLoading(false);
          return;
        }
      }

      const payload = {
        status,
        details: detailsList.map((item) => ({
          id: item.id,
          approxQty: item.approxQty,
          finalQty: item.finalQty,
        })),
      };

      const svc = new ChicksProductionService();
      await svc.updateStatus(details?.id, payload);

      setOpen(false);
      toast.success("Status updated successfully");
      await onSuccess();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.error(err);
      setValMsgs(err?.response?.data?.errors || {});
      toast.error(err?.response?.data?.message || "Something went wrong!");
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
    //setLoading(false);
  };

  return (
    <StatusUpdateModal
      open={open}
      setOpen={setOpen}
      status={label}
      onConfirm={onConfirm}
      loading={loading}
      title="Farm Chicks Production Status Update"
      label={label}
      className="w-full max-w-2xl"
    >
      <form className="space-y-4 text-base text-slate-600 dark:text-slate-300">
        {detailsList.map((item, index) => (
          <div key={item.id} className="grid grid-cols-12 gap-4">
            <div className="col-span-12 md:col-span-4">
              <Textinput
                label="Product"
                value={item.product?.productName || ""}
                type="text"
                disabled
              />
            </div>
            <div className="col-span-12 md:col-span-3">
              <Textinput
                label="Batch No"
                value={item.batchNo || ""}
                type="text"
                disabled
              />
            </div>
            <div className="col-span-6 md:col-span-2">
              <Textinput
                label="Approx Qty"
                value={item.approxQty}
                type="text"
                disabled
              />
            </div>
            <div className="col-span-6 md:col-span-3">
              <Textinput
                label="Final Qty"
                value={item.finalQty}
                type="number"
                onChange={(e) => handleFinalQtyChange(index, e.target.value)}
                error={valMsgs[index]}
              />
            </div>
          </div>
        ))}
        {/* Totals Summary */}
        <div className="mt-2 flex justify-between border-t pt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
          <div>
            AppQty: <span className="font-bold">{totalApproxQty}</span>
          </div>
          <div>
            FQty: <span className="font-bold">{totalFinalQty}</span>
          </div>
          <div>
            EggSetting: <span className="font-bold">{totalEggSetting}</span>
          </div>
        </div>
        {/* Status select below the details */}
        <div className="flex items-center justify-center gap-3">
          <label className="text-md -translate-y-[2px] font-semibold text-slate-700 dark:text-slate-300">
            Status
          </label>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { label: "Pending", value: "pending" },
              { label: "Finalized", value: "finalized" },
              { label: "Declined", value: "declined" },
              { label: "Approx", value: "approx" },
            ]}
            className="w-40 text-sm"
            selectClassName="py-1 px-2 text-sm"
            label=""
          />
        </div>
      </form>
    </StatusUpdateModal>
  );
};

export default UpdateChicksProductionStatus;
