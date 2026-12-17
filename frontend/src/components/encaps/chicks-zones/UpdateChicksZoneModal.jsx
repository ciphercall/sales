import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
import Select2 from "react-select";

// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import LocationService from "@/services/LocationService";
import ChicksZoneService from "@/services/ChicksZoneService";
import EmployeeService from "@/services/EmployeeService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateChicksZoneModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);
  // sup
  const [district, setDistrict] = useState(null);
  const [selectedDistricts, setSelectedDistricts] = useState([]);
  const [districts, setDistricts] = useState([]);

  const [head, setHead] = useState(null);
  const [selectedHeads, setSelectedHeads] = useState([]);
  const [heads, setHeads] = useState([]);

  const [member, setMember] = useState(null);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [members, setMembers] = useState([]);

  // Form state
  const [zoneName, setZoneName] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (details) {
      setZoneName(details.zoneName || "");
      setDistrict(
        districts?.find((dis) => dis?.value === details?.district?.id) || null,
      );
      setHead(heads?.find((hds) => hds?.value === details?.head?.id) || null);
      setMember(
        members?.find((mem) => mem?.value === details?.member?.id) || null,
      );
      setNote(details.note || "");
    }
  }, [details, districts]);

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

      if (selectedDistricts.length === 0) {
        throw new Error("Please select a district!");
      }
      if (selectedHeads.length === 0) {
        throw new Error("Please select a head!");
      }
      if (selectedMembers.length === 0) {
        throw new Error("Please select a member!");
      }

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("zoneName", zoneName);

      selectedDistricts.forEach((dis) => {
        payload.append("locationIds[]", dis?.value);
      });
      selectedHeads.forEach((hds) => {
        payload.append("headIds[]", hds?.value);
      });
      selectedMembers.forEach((mem) => {
        payload.append("memberIds[]", mem?.value);
      });

      payload.append("note", note);

      const svc = new ChicksZoneService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "CZone updated successfully";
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

  async function getSupplements() {
    try {
      const disData = await new LocationService().getDistricts();
      //const empHeadData = await new EmployeeService().getSalesEmpList();
      const empHeadData = await new EmployeeService().withoutProductionFarm();
      //const empMemData = await new EmployeeService().getSalesEmpList();
      const empMemData = await new EmployeeService().withoutProductionFarm();

      const dis = disData?.map((dis) => ({
        label: dis?.name,
        value: dis?.id,
      }));

      // const heads = empHeadData?.map((hds) => ({
      //   label: `${hds?.employeeName}`,
      //   value: hds?.id,
      // }));

      // const members = empMemData?.map((mem) => ({
      //   label: `${mem?.employeeName}`,
      //   value: mem?.id,
      // }));

      const heads = empHeadData
        ?.filter((hds) => hds?.departmentName === "Sales & Marketing")
        ?.map((hds) => ({
          label: `${hds?.employeeName}`,
          value: hds?.id,
        }));

      const members = empMemData
        ?.filter((mem) => mem?.departmentName === "Sales & Marketing")
        ?.map((mem) => ({
          label: `${mem?.employeeName}`,
          value: mem?.id,
        }));

      setDistricts(dis);
      setHeads(heads);
      setMembers(members);
    } catch (err) {
      console.log(err);
    }
  }

  // populate selected districts from details
  function popSelectedDistricts(data) {
    const tempDistricts = data?.districts?.map((dis) => ({
      value: dis?.id,
      label: dis?.name,
    }));

    setSelectedDistricts(tempDistricts);
  }

  // populate selected heads from details
  function popSelectedHeads(data) {
    const tempHeads = data?.heads?.map((hds) => ({
      value: hds?.id,
      label: hds?.employeeName,
    }));

    setSelectedHeads(tempHeads);
  }

  // populate selected members from details
  function popSelectedMembers(data) {
    const tempMembers = data?.members?.map((mem) => ({
      value: mem?.id,
      label: mem?.employeeName,
    }));

    setSelectedMembers(tempMembers);
  }

  useEffect(() => {
    if (open) {
      onOpen();
      getSupplements();
    }
  }, [open]);

  useEffect(() => {
    popSelectedDistricts(details);
    popSelectedHeads(details);
    popSelectedMembers(details);
  }, [details]);

  return (
    <UpdateModal
      className="max-w-xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Chicks Zone"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <Textinput
          label="Zone"
          placeholder="Enter Zone Name"
          type="text"
          value={zoneName}
          onChange={(e) => setZoneName(e.target.value)}
          required
        />
        <div className="my-2">
          <label className="form-label">Locations</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            options={districts}
            value={selectedDistricts}
            onChange={setSelectedDistricts}
            isMulti
          />
        </div>

        <div className="my-2">
          <label className="form-label">Zonal Head</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            options={heads}
            value={selectedHeads}
            onChange={setSelectedHeads}
            isMulti
          />
        </div>
        <div className="my-2">
          <label className="form-label">Zonal Member</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            options={members}
            value={selectedMembers}
            onChange={setSelectedMembers}
            isMulti
          />
        </div>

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

export default UpdateChicksZoneModal;
