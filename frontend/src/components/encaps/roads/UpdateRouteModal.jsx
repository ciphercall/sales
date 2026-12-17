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
import RouteService from "@/services/RouteService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateRouteModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);
  // route list
  const [routes, setRoutes] = useState([]);

  // Form state
  const [name, setName] = useState("");
  const [routeDetail, setRouteDetail] = useState("");
  const [sourceLocation, setSourceLocation] = useState("");
  const [destinationLocation, setDestinationLocation] = useState("");
  const [estimatedDistanceKm, setEstimatedDistanceKm] = useState("");
  const [estimatedTimeMinutes, setEstimatedTimeMinutes] = useState("");
  const [routeType, setRouteType] = useState("");
  const [remarks, setRemarks] = useState("");

  useEffect(() => {
    if (details) {
      setName(details.name || "");
      setRouteDetail(details.routeDetail || "");
      setSourceLocation(details.sourceLocation || "");
      setDestinationLocation(details.destinationLocation || "");
      setEstimatedDistanceKm(details.estimatedDistanceKm || "");
      setEstimatedTimeMinutes(details.estimatedTimeMinutes || "");
      setRouteType(details.routeType || "");
      setRemarks(details.remarks || "");
    }
  }, [details]);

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
      payload.append("name", name);
      payload.append("routeDetail", routeDetail);
      payload.append("sourceLocation", sourceLocation);
      payload.append("destinationLocation", destinationLocation);
      payload.append("estimatedDistanceKm", estimatedDistanceKm);
      payload.append("estimatedTimeMinutes", estimatedTimeMinutes);
      payload.append("routeType", routeType);
      payload.append("remarks", remarks);

      const svc = new RouteService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Road updated successfully";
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
      title="Update Road"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Textinput
            label="Road Name"
            placeholder="Enter road name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Textinput
            label="Source Location"
            placeholder="Enter source"
            type="text"
            value={sourceLocation}
            onChange={(e) => setSourceLocation(e.target.value)}
            required
          />
          <Textinput
            label="Destination Location"
            placeholder="Enter destination"
            type="text"
            value={destinationLocation}
            onChange={(e) => setDestinationLocation(e.target.value)}
            required
          />
          <Textinput
            label="Distance (Km)"
            placeholder="Enter estimated distance"
            type="number"
            value={estimatedDistanceKm}
            onChange={(e) => setEstimatedDistanceKm(e.target.value)}
          />
          <Textinput
            label="Time (Minutes)"
            placeholder="Enter estimated time"
            type="number"
            value={estimatedTimeMinutes}
            onChange={(e) => setEstimatedTimeMinutes(e.target.value)}
          />

          <div>
            <Select
              label="Road Type"
              placeholder="e.g.Local..."
              options={[
                {
                  label: "Local",
                  value: "Local",
                },
                { label: "Regional", value: "Regional" },
                {
                  label: "Intercity",
                  value: "Intercity",
                },
              ]}
              value={routeType}
              onChange={(e) => setRouteType(e.target.value)}
            />
          </div>
          <Textarea
            label="Road Detail"
            placeholder="Enter road details"
            value={routeDetail}
            onChange={(e) => setRouteDetail(e.target.value)}
          />
          <Textarea
            label="Remarks"
            placeholder="Any notes..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateRouteModal;
