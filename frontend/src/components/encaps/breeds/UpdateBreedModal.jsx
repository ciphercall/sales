import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";

// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import BreedService from "@/services/BreedService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateBreedModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Form state
  const [breedName, setBreedName] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (details) {
      setBreedName(details.breedName || "");
      setNote(details.note || "");
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("breedName", breedName);
      payload.append("note", note);

      const svc = new BreedService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Breed updated successfully";
      setSuccess(msg);
      await onSuccess();
      toast.success(msg);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (open) {
      onOpen();
    }
  }, [open]);

  return (
    <UpdateModal
      className="max-w-xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Breed"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <Textinput
          label="Breed Name"
          placeholder="Enter Breed Name"
          type="text"
          value={breedName}
          onChange={(e) => setBreedName(e.target.value)}
          required
        />
        <Textarea
          label="Note"
          placeholder="Note Details here"
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </form>
    </UpdateModal>
  );
};

export default UpdateBreedModal;
