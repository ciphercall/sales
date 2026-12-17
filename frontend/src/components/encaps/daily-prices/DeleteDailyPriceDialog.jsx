import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import DailyPriceService from "@/services/DailyPriceService";

const DeleteDailyPriceDialog = ({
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
      const svc = new DailyPriceService();
      const data = await svc.delete(id);

      await onSuccess();
    } catch (err) {
      console.log(err);
      throw err;
    }
  }

  return (
    <DeleteDialog
      centered
      labelClass={hideTrigger ? "hidden" : ""}
      open={open}
      setOpen={setOpen}
      title="Delete"
      label="Delete"
      onConfirm={onConfirm}
      message={"Are you sure you want to delete this Daily Price?"}
    ></DeleteDialog>
  );
};

export default DeleteDailyPriceDialog;
