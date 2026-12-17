import { useState } from "react";
import DeleteDialog from "../../ui/DeleteDialog";
import FlockService from "@/services/FlockService";

const DeleteFlockDialog = ({ name, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  async function onConfirm() {
    try {
      const svc = new FlockService();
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
      message={"Are you sure you want to delete this Flock?"}
    ></DeleteDialog>
  );
};

export default DeleteFlockDialog;
