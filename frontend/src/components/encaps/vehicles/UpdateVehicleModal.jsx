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
import VehicleService from "@/services/VehicleService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateVehicleModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);
  // vehicle list
  const [vehicles, setVehicles] = useState([]);

  // Form state
  const [vehicleNo, setVehicleNo] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [engineNo, setEngineNo] = useState("");
  const [chassisNo, setChassisNo] = useState("");
  const [registrationNo, setRegistrationNo] = useState("");
  const [registrationDate, setRegistrationDate] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [capacityKg, setCapacityKg] = useState("");
  const [boxQty, setBoxQty] = useState("");
  const [fuelType, setFuelType] = useState("");
  const [currentMeterReading, setCurrentMeterReading] = useState("");
  const [remarks, setRemarks] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setVehicleNo(details.vehicleNo || "");
      setVehicleType(details.vehicleType || "");
      setBrand(details.brand || "");
      setModel(details.model || "");
      setEngineNo(details.engineNo || "");
      setChassisNo(details.chassisNo || "");
      setRegistrationNo(details.registrationNo || "");
      setRegistrationDate(details.registrationDate || "");
      setPurchaseDate(details.purchaseDate || "");
      setCapacityKg(details.capacityKg || "");
      setBoxQty(details.boxQty || "");
      setFuelType(details.fuelType || "");
      setCurrentMeterReading(details.currentMeterReading || "");
      setRemarks(details.remarks || "");
      setStatus(details.status || "");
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
      payload.append("vehicleNo", vehicleNo);
      payload.append("vehicleType", vehicleType);
      payload.append("brand", brand);
      payload.append("model", model);
      payload.append("engineNo", engineNo);
      payload.append("chassisNo", chassisNo);
      payload.append("registrationNo", registrationNo);
      payload.append("registrationDate", registrationDate);
      payload.append("purchaseDate", purchaseDate);
      payload.append("capacityKg", capacityKg);
      payload.append("boxQty", boxQty);
      payload.append("fuelType", fuelType);
      payload.append("currentMeterReading", currentMeterReading);
      payload.append("remarks", remarks);
      payload.append("status", status);

      const svc = new VehicleService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Vehicle updated successfully";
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
      title="Update Vehicle"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Textinput
            label="Vehicle No"
            placeholder="Enter Vehicle No"
            type="text"
            value={vehicleNo}
            onChange={(e) => setVehicleNo(e.target.value)}
            required
          />
          <div>
            <Select
              label="Vehicle Type"
              placeholder="select vehicle type"
              options={[
                {
                  label: "Truck",
                  value: "Truck",
                },
                { label: "Pickup", value: "Pickup" },
                {
                  label: "Van",
                  value: "Van",
                },
                { label: "Bike", value: "Bike" },
                {
                  label: "Others",
                  value: "Others",
                },
              ]}
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
            />
          </div>
          <Textinput
            label="Brand"
            placeholder="Enter Brand"
            type="text"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          />
          <Textinput
            label="Model"
            placeholder="Enter Model"
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
          <Textinput
            label="Engine No"
            placeholder="Enter Engine No"
            type="text"
            value={engineNo}
            onChange={(e) => setEngineNo(e.target.value)}
          />
          <Textinput
            label="Chassis No"
            placeholder="Enter Chassis No"
            type="text"
            value={chassisNo}
            onChange={(e) => setChassisNo(e.target.value)}
          />
          <Textinput
            label="Reg No"
            placeholder="Enter Reg No"
            type="text"
            value={registrationNo}
            onChange={(e) => setRegistrationNo(e.target.value)}
            required
          />
          <Textinput
            label="Reg Date"
            placeholder="Reg Date"
            type="date"
            value={registrationDate}
            onChange={(e) => setRegistrationDate(e.target.value)}
            required
          />
          <Textinput
            label="Purchase Date"
            placeholder="Purchase Date"
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            required
          />
          <Textinput
            label="Capacity Kg"
            placeholder="Enter CapacityKg"
            type="text"
            value={capacityKg}
            onChange={(e) => setCapacityKg(e.target.value)}
          />
          <Textinput
            label="Box Qty"
            placeholder="Enter BoxQty"
            type="text"
            value={boxQty}
            onChange={(e) => setBoxQty(e.target.value)}
          />
          <div>
            <Select
              label="Fuel Type"
              placeholder="select fuel type"
              options={[
                {
                  label: "Diesel",
                  value: "Diesel",
                },
                { label: "Petrol", value: "Petrol" },
                {
                  label: "CNG",
                  value: "CNG",
                },
                { label: "Hybrid", value: "Hybrid" },
                {
                  label: "Others",
                  value: "Others",
                },
              ]}
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value)}
            />
          </div>
          <Textinput
            label="currMeterReading"
            placeholder="Enter currMeterReading"
            type="text"
            value={currentMeterReading}
            onChange={(e) => setCurrentMeterReading(e.target.value)}
          />
          <Textarea
            label="Remarks"
            placeholder="Remarks here"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateVehicleModal;
