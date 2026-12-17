import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import ChicksDailyPriceService from "@/services/ChicksDailyPriceService";

const DeleteChicksDailyPriceDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new ChicksDailyPriceService();
      const data = await svc.delete(id);

      await onSuccess();
    } catch (err) {
      console.log(err);
      throw err;
    }
  }

  return (
    <DeleteDialog
      open={open}
      setOpen={setOpen}
      title="Delete"
      label="Delete"
      onConfirm={onConfirm}
      message={"Are you sure you want to delete this C Daily Price?"}
    ></DeleteDialog>
  );
};

export default DeleteChicksDailyPriceDialog;
