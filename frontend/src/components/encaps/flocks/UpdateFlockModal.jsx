import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
import dayjs from "dayjs";
import Select2 from "react-select";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import FlockService from "@/services/FlockService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateFlockModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);
  const [flocks, setFlocks] = useState([]);

  // Supplementary form states
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  // Form state
  const [flockName, setFlockName] = useState("");
  const [flockType, setFlockType] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [flockStartDate, setFlockStartDate] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setFlockName(details.flockName || "");
      setSector(
        sectors?.find((sec) => sec?.value === details?.sector?.id) || null,
      );
      setFlockType(details.flockType || "");
      setFlockStartDate(details.flockStartDate || "");
      setNote(details.note || "");
      setStatus(details.status || "");
    }
  }, [details, sectors]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [supLoading, setSupLoading] = useState(false);

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("flockName", flockName);
      payload.append("flockType", flockType);
      payload.append("sectorId", sector?.value);
      payload.append("flockStartDate", flockStartDate);
      payload.append("note", note);
      payload.append("status", status);

      const svc = new FlockService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Flock updated successfully";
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

  // Helper data
  async function getSupplements() {
    try {
      // const secData = await new SectorService().getSecList();
      const secData = await new SectorService().getFarmFilterList();

      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${
        //   !!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'
        // })`,
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      setSectors(secs);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    if (open) {
      onOpen();
      getSupplements();
    }
  }, [open]);

  return (
    <UpdateModal
      className="max-w-xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Flock"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Textinput
            label="Flock Name"
            placeholder="Enter Flock Name"
            type="text"
            value={flockName}
            onChange={(e) => setFlockName(e.target.value)}
            required
          />
          <div className="">
            <label className="form-label">Sector</label>
            <Select2
              className="react-select"
              classNamePrefix="select"
              placeholder="Sector"
              options={sectors}
              value={sector}
              onChange={(selected) => {
                setSector(selected);
                setSectorId(selected?.value);
              }}
              isDisabled={supLoading}
              required
            />
          </div>
          <div>
            <Select
              label="Flock Type"
              placeholder="select flock type"
              options={[
                {
                  label: "Breeder",
                  value: "Breeder",
                },
                { label: "Broiler", value: "Broiler" },
                {
                  label: "Layer",
                  value: "Layer",
                },
                { label: "Sonali", value: "Sonali" },
                {
                  label: "Live Bird",
                  value: "Live Bird",
                },
                {
                  label: "Cull Bird",
                  value: "Cull Bird",
                },
              ]}
              value={flockType}
              onChange={(e) => setFlockType(e.target.value)}
            />
          </div>
          <Textinput
            label="Flock Date"
            placeholder="Flock Date"
            type="date"
            value={flockStartDate}
            onChange={(e) => setFlockStartDate(e.target.value)}
            required
          />
          <Textarea
            label="Note"
            placeholder="Note here"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateFlockModal;
