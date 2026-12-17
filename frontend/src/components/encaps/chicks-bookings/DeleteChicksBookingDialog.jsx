import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import ChicksBookingService from "@/services/ChicksBookingService";

const DeleteChicksBookingDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new ChicksBookingService();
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
      message={"Are you sure you want to delete this Chicks Booking?"}
    ></DeleteDialog>
  );
};

export default DeleteChicksBookingDialog;
