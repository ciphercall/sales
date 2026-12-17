import { useState } from "react";
import DeleteDialog from "@/components/ui/DeleteDialog";
import SectorService, {
  sectorLabel,
  toSectorCode,
} from "@/services/SectorService";

const DeleteSectorDialog = ({ name, code, sectorCode, id, onSuccess }) => {
  const [open, setOpen] = useState(false);

  // `sectorCode` is the canonical code; `code` is accepted as an alias so
  // callers can pass either prop. Never fall back to the local row id.
  const label = sectorLabel({
    name,
    sectorCode: toSectorCode(sectorCode ?? code),
  });

  async function onConfirm() {
    try {
      const svc = new SectorService();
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
      labelClass="btn-danger"
      onConfirm={onConfirm}
      message={
        name
          ? `Are you sure you want to delete "${label}"?`
          : "Are you sure you want to delete this Sales Point?"
      }
    ></DeleteDialog>
  );
};

export default DeleteSectorDialog;
