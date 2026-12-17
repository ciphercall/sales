import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import PaymentPayableInfoService from "@/services/PaymentPayableInfoService";

const DeletePaymentPayableDialog = ({
  name,
  id,
  onSuccess,
  open: externalOpen,
  setOpen: externalSetOpen,
  hideTrigger = false,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen ?? internalOpen;
  const setOpen = externalSetOpen ?? setInternalOpen;

  async function onConfirm() {
    try {
      const svc = new PaymentPayableInfoService();
      const data = await svc.delete(id);

      await onSuccess();
    } catch (err) {
      console.log(err);
      throw err;
    }
  }

  return (
    <DeleteDialog
      labelClass={hideTrigger ? "!hidden" : undefined}
      open={open}
      setOpen={setOpen}
      title="Delete"
      label="Delete"
      onConfirm={onConfirm}
      message={"Are you sure you want to delete this Payment Payable?"}
    ></DeleteDialog>
  );
};

export default DeletePaymentPayableDialog;
