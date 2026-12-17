import { useEffect, useState } from "react";
import UpdateModal from "../../ui/UpdateModal";
import Textinput from "../../ui/Textinput";
import Fileinput from "../../ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Select from "@/components/ui/Select";
//import SectorService, { formatSectorCode } from "@/services/SectorService";
import SectorService, {
  formatSectorCode,
  normalizeSectorFlag,
} from "@/services/SectorService";
// Alerts
import Alert from "../../ui/Alert";
import { toast } from "react-toastify";
import Textarea from "@/components/ui/Textarea";
import CompanyService from "@/services/CompanyService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateSectorModal = ({ details, onSuccess, onOpen }) => {
  // Supplementary form states
  const [companies, setCompanies] = useState([]);

  const [open, setOpen] = useState(false);

  // Form state
  const [companyId, setCompanyId] = useState("");
  const [name, setName] = useState("");
  const [isFarm, setIsFarm] = useState(false);
  const [isSalesPoint, setIsSalesPoint] = useState(false);
  const [salesPointName, setSalesPointName] = useState("");
  const [feedDepotCost, setFeedDepotCost] = useState("");
  const [chicksDepotCost, setChicksDepotCost] = useState("");
  const [sectorType, setSectorType] = useState("");
  const [inchargeName, setInchargeName] = useState("");
  const [inchargePhone, setInchargePhone] = useState("");
  const [inchargeAddress, setInchargeAddress] = useState("");
  const [storeType, setStoreType] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setCompanyId(details.company?.id || "");
      setName(details.name || "");
      // setIsFarm(parseInt(details.isFarm) === 1);
      // setIsSalesPoint(parseInt(details.isSalesPoint) === 1);
      setIsFarm(normalizeSectorFlag(details.isFarm) === 1);
      setIsSalesPoint(normalizeSectorFlag(details.isSalesPoint) === 1);
      setSalesPointName(details.salesPointName || "");
      setFeedDepotCost(details.feedDepotCost || "");
      setChicksDepotCost(details.chicksDepotCost || "");
      setSectorType(details.sectorType || "");
      setInchargeName(details.inchargeName || "");
      setInchargePhone(details.inchargePhone || "");
      setInchargeAddress(details.inchargeAddress || "");
      setStoreType(details.storeType || "");
      setDescription(details.description || "");
      setStatus(details.status || "");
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
      payload.append("companyId", companyId);
      payload.append("name", name);
      // payload.append("isFarm", isFarm ? 1 : 0);
      // payload.append("isSalesPoint", isSalesPoint ? 1 : 0);
      payload.set("isFarm", normalizeSectorFlag(isFarm));

payload.set(
  "isSalesPoint",
  normalizeSectorFlag(isSalesPoint)
);
      payload.append("salesPointName", salesPointName);
      payload.append("feedDepotCost", feedDepotCost);
      payload.append("chicksDepotCost", chicksDepotCost);
      payload.append("sectorType", sectorType);
      payload.append("inchargeName", inchargeName);
      payload.append("inchargePhone", inchargePhone);
      payload.append("inchargeAddress", inchargeAddress);
      payload.append("storeType", storeType);
      payload.append("description", description);
      payload.append("status", status);

      const svc = new SectorService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Sector updated successfully";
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
      const providers = await new SectorService().getMealProviders();
      const comData = await new CompanyService().getAll();
      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      setCompanies(coms);
      // setMealProviders(providers);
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
      title="Update Sales Point"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Select
              label="Company"
              placeholder="Select company"
              options={companies}
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              required
            />
          </div>
          <div>
            <Textinput
              label="Name"
              placeholder="Enter Name here"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        </div>
        <div className="my-2">
          {/* sectorCode is system-assigned (HRM sync): display only, never posted. */}
          <Textinput
            label="Sector Code"
            type="text"
            value={details ? formatSectorCode(details) : ""}
            readonly
            className="cursor-not-allowed bg-slate-100 dark:bg-slate-700"
            description="System-assigned by the HRM sync. It cannot be edited here."
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* <div>
            <Checkbox
              label="Is Farm"
              type="checkbox"
              value={isFarm}
              onChange={() => setIsFarm(!isFarm)}
              activeClass="outline-1 outline-primary-500 bg-primary-500"
            />
          </div>
          <div>
            <Checkbox
              label="Is Sales Point"
              type="checkbox"
              value={isSalesPoint}
              onChange={() => setIsSalesPoint(!isSalesPoint)}
              activeClass="outline-1 outline-primary-500 bg-primary-500"
            />
          </div> */}
           <div>
    <Checkbox
      label="Is Farm"
      type="checkbox"
      value={isFarm === true}
      onChange={() =>
        setIsFarm((prev) => !prev)
      }
      activeClass="outline-1 outline-primary-500 bg-primary-500"
    />
  </div>

  <div>
    <Checkbox
      label="Is Sales Point"
      type="checkbox"
      value={isSalesPoint === true}
      onChange={() =>
        setIsSalesPoint((prev) => !prev)
      }
      activeClass="outline-1 outline-primary-500 bg-primary-500"
    />
  </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
          <div>
            <Select
              label="SalesPoint Type"
              placeholder="select sales point type"
              options={[
                {
                  label: "Chicks",
                  value: "Chicks",
                },
                { label: "Feed", value: "Feed" },
                { label: "Egg", value: "Egg" },
                {
                  label: "Live Bird",
                  value: "Live Bird",
                },
                {
                  label: "Cull Bird",
                  value: "Cull Bird",
                },
                {
                  label: "Fertilizer",
                  value: "Fertilizer",
                },
                {
                  label: "Feed And Chicks",
                  value: "Feed And Chicks",
                },
              ]}
              value={sectorType}
              onChange={(e) => setSectorType(e.target.value)}
            />
          </div>
          <div>
            <Textinput
              label="Sales PointName"
              placeholder="Enter Name here"
              type="text"
              value={salesPointName}
              onChange={(e) => setSalesPointName(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Textinput
              label="Feed DepotCost"
              placeholder="Enter Feed DepotCost"
              type="text"
              value={feedDepotCost}
              onChange={(e) => setFeedDepotCost(e.target.value)}
            />
          </div>
          <div>
            <Textinput
              label="Chicks DepotCost"
              placeholder="Enter Chicks DepotCost"
              type="text"
              value={chicksDepotCost}
              onChange={(e) => setChicksDepotCost(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
          <div>
            <Textinput
              label="Incharge Name"
              placeholder="Enter Incharge Name"
              type="text"
              value={inchargeName}
              onChange={(e) => setInchargeName(e.target.value)}
            />
          </div>
          <div>
            <Textinput
              label="Incharge Phone"
              placeholder="Enter Incharge Phone"
              type="number"
              value={inchargePhone}
              onChange={(e) => setInchargePhone(e.target.value)}
            />
          </div>
          <div>
            <Textarea
              label="Incharge Address"
              placeholder="Address here"
              type="text"
              value={inchargeAddress}
              onChange={(e) => setInchargeAddress(e.target.value)}
            />
          </div>
          <div>
            <Select
              label="Store"
              placeholder="select store"
              options={[
                {
                  label: "Main Store",
                  value: "Main Store",
                },
                { label: "Sub Store", value: "Sub Store" },
                { label: "No Store", value: "No Store" },
              ]}
              value={storeType}
              onChange={(e) => setStoreType(e.target.value)}
            />
          </div>
          <div>
            <Textarea
              label="Description"
              placeholder="Description Details here"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateSectorModal;
