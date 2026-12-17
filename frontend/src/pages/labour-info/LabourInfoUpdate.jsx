import { useEffect, useState } from "react";
import Select from "../../components/ui/Select";
import Textinput from "../../components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Textarea from "../../components/ui/Textarea";
import Button from "../../components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import Checkbox from "@/components/ui/Checkbox";
import Select2 from "react-select";
import LabourInfoService from "@/services/LabourInfoService";
import UnitService from "@/services/UnitService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const LabourInfoUpdate = () => {
  const navigate = useNavigate();
  const params = useParams();
  const { id } = params;

  const [details, setDetails] = useState(null);

  console.log("details", details);

  // Supplementary form states
  const [depots, setDepots] = useState([]);
  const [units, setUnits] = useState([]);

  // Form state
  const [labourName, setLabourName] = useState("");
  const [concernPerson, setConcernPerson] = useState("");
  const [contactNo, setContactNo] = useState("");
  const [location, setLocation] = useState("");
  const [depotId, setDepotId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [contactDate, setContactDate] = useState("");
  const [expDate, setExpDate] = useState("");
  const [fPrice, setFPrice] = useState("");
  const [cPrice, setCPrice] = useState("");
  const [oPrice, setOPrice] = useState("");
  const [paymentCycle, setPaymentCycle] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [paymentInfo, setPaymentInfo] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setLabourName(details.labourName || "");
      setConcernPerson(details.concernPerson || "");
      setContactNo(details.contactNo || "");
      setLocation(details.location || "");
      setDepotId(details.depot?.id);
      setUnitId(details.unit?.id);
      setContactDate(details.contactDate || "");
      setExpDate(details.expDate || "");
      setFPrice(details.fPrice || "");
      setCPrice(details.cPrice || "");
      setOPrice(details.oPrice || "");
      setPaymentCycle(details.paymentCycle || "");
      setPaymentType(details.paymentType || "");
      setPaymentInfo(details.paymentInfo || "");
      setNote(details.note || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setStatus(details.status || "");
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState("");
  const [readLoading, setReadLoading] = useState(false);
  const [uLoading, setULoading] = useState(false);
  const [error, setError] = useState("");
  const [valMsgs, setValMsgs] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleUpdate(e) {
    e.preventDefault();

    setULoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("labourName", labourName);
      payload.append("concernPerson", concernPerson);
      payload.append("contactNo", contactNo);
      payload.append("location", location);
      payload.append("depotId", depotId);
      payload.append("unitId", unitId);
      payload.append("contactDate", contactDate);
      payload.append("expDate", expDate);
      payload.append("fPrice", fPrice);
      payload.append("cPrice", cPrice);
      payload.append("oPrice", oPrice);
      payload.append("paymentCycle", paymentCycle);
      payload.append("paymentType", paymentType);
      payload.append("paymentInfo", paymentInfo);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const svc = new LabourInfoService();
      const data = await svc.update(details?.id, payload);
      console.log("data", data);

      const msg = "Labour Info updated successfully";
      setSuccess(msg);
      toast.success(msg);
      navigate("/lab-infos");
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setULoading(false);
  }

  async function getOne(id) {
    setReadLoading(true);
    try {
      const data = await new LabourInfoService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setReadLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const unData = await new UnitService().getAll();
      //const secData = await new SectorService().getSalesPointList();
      //const secData = await new SectorService().getSecList();
      const secData = await new SectorService().getSectorFilterList();
      //console.log('unit', unData);
      const uns = unData?.map((uni) => ({
        label: uni?.name,
        value: uni?.id,
      }));

      const secs = secData?.map((sec) => ({
        // label: sectorLabel(sec),
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      setUnits(uns);
      setDepots(secs);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getOne(id);
    getSupplements();
  }, []);

  if (readLoading) return <Loading />;

  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to="/lab-infos">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      <div>
        <Card title="Update Lab Info">
          <div>
            <div className="conten-box">
              <form onSubmit={handleUpdate}>
                <div>
                  <div className="grid grid-cols-1 gap-4 pt-10 md:grid-cols-5">
                    <Textinput
                      label="Labour Name"
                      placeholder="Labour Name"
                      type="text"
                      value={labourName}
                      onChange={(e) => setLabourName(e.target.value)}
                    />
                    <Select
                      label="Depot"
                      placeholder="Select Depot"
                      options={depots}
                      value={depotId}
                      onChange={(e) => setDepotId(e.target.value)}
                      required
                    />
                    <Textinput
                      label="Concern Person"
                      placeholder="Concern Person"
                      type="text"
                      value={concernPerson}
                      onChange={(e) => setConcernPerson(e.target.value)}
                    />
                    <Textinput
                      label="Contact No"
                      placeholder="Contact No"
                      type="text"
                      value={contactNo}
                      onChange={(e) => setContactNo(e.target.value)}
                    />
                    <Textinput
                      label="Location"
                      placeholder="Location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />

                    <Select
                      label="Unit"
                      placeholder="Select Unit"
                      options={units}
                      value={unitId}
                      onChange={(e) => setUnitId(e.target.value)}
                      required
                    />
                    <Textinput
                      label="Con Date"
                      placeholder="Con Date"
                      type="date"
                      value={contactDate}
                      onChange={(e) => setContactDate(e.target.value)}
                      required
                    />
                    <Textinput
                      label="Exp Date"
                      placeholder="Exp Date"
                      type="date"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      required
                    />
                    <Textinput
                      label="F Price"
                      placeholder="F Price"
                      type="text"
                      value={fPrice}
                      onChange={(e) => setFPrice(e.target.value)}
                    />
                    <Textinput
                      label="C Price"
                      placeholder="C Price"
                      type="text"
                      value={cPrice}
                      onChange={(e) => setCPrice(e.target.value)}
                    />
                    <Textinput
                      label="O Price"
                      placeholder="o Price"
                      type="text"
                      value={oPrice}
                      onChange={(e) => setOPrice(e.target.value)}
                    />
                    <Select
                      className="my-4"
                      value={paymentCycle}
                      onChange={(e) => setPaymentCycle(e.target.value)}
                      label="Payment Cycle"
                      placeholder="Payment Cycle"
                      options={["Monthly", "Bi-Weekly", "Weekly", "Other"].map(
                        (item) => ({
                          value: item?.toLowerCase(),
                          label: item,
                        }),
                      )}
                    />
                    <Select
                      label="Payment Type"
                      placeholder="Payment Type"
                      options={[
                        { label: "Cash", value: "Cash" },
                        {
                          label: "Online Banking",
                          value: "Online Banking",
                        },
                        { label: "Online Transfer", value: "Online Transfer" },
                        {
                          label: "Mobile Banking",
                          value: "Mobile Banking",
                        },
                        { label: "Pay Order", value: "Pay Order" },
                        { label: "Check", value: "Check" },
                      ]}
                      value={paymentType}
                      onChange={(e) => setPaymentType(e.target.value)}
                    />
                    <Textinput
                      label="Payment Info"
                      placeholder="Payment Info"
                      type="text"
                      value={paymentInfo}
                      onChange={(e) => setPaymentInfo(e.target.value)}
                    />
                    <Textarea
                      label="Note"
                      placeholder="Note Details here"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>
                </div>
                <div className="my-2 flex justify-end">
                  <Button
                    text={"update"}
                    isLoading={uLoading}
                    disabled={uLoading}
                    className="btn-dark"
                    type="submit"
                  />
                </div>
              </form>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
};

export default LabourInfoUpdate;
