import { useEffect, useState } from "react";
import Select from "../../components/ui/Select";
import Textinput from "../../components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Textarea from "../../components/ui/Textarea";
import Button from "../../components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import DealerService from "@/services/DealerService";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import Checkbox from "@/components/ui/Checkbox";
import ProductService from "@/services/ProductService";
import Select2 from "react-select";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import FlockService from "@/services/FlockService";
import LbProductionService from "@/services/LbProductionService";
import CategoryService from "@/services/CategoryService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const LiveBirdProductionUpdate = () => {
  const navigate = useNavigate();
  const params = useParams();
  const { id } = params;

  const [details, setDetails] = useState(null);

  console.log("details", details);

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);
  const [sector, setSector] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [flocks, setFlocks] = useState([]);

  //   console.log("product", product);

  // Form state
  const [productId, setProductId] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [flockId, setFlockId] = useState("");
  const [flockTotal, setFlockTotal] = useState("");
  const [date, setDate] = useState("");
  const [expDate, setExpDate] = useState("");
  const [qty, setQty] = useState("");
  const [pcsQty, setPcsQty] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setProduct(
        products?.find((pro) => pro?.value === details?.product?.id) || null,
      );
      setSector(
        sectors?.find((sec) => sec?.value === details?.sector?.id) || null,
      );
      setCategoryId(details.category?.id || "");
      setDate(details.productionDate || "");
      setExpDate(details.expDate || "");
      setQty(details.qty || "");
      setPcsQty(details.pcsQty || "");
      setNote(details.note || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setStatus(details.status || "");
    }
  }, [details, products, sectors]);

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
      //   payload.append("_method", "PATCH");
      payload.append("productId", product?.value);
      payload.append("sectorId", sector?.value);
      payload.append("categoryId", categoryId);
      payload.append("batchNo", details.batchNo);
      payload.append("productionDate", date);
      payload.append("expDate", expDate);
      payload.append("qty", qty);
      payload.append("pcsQty", pcsQty);
      payload.append("note", note);
      //   payload.append("crBy", crBy);
      //   payload.append("appBy", appBy);
      //   payload.append("status", status);

      const svc = new LbProductionService();
      const data = await svc.update(details?.id, payload);
      console.log("data", data);

      const msg = "Live Bird production updated successfully";
      setSuccess(msg);
      toast.success(msg);
      navigate("/lb-productions");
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
      const data = await new LbProductionService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setReadLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const proData = await new ProductService().getProList();
      // const secData = await new SectorService().getSectorFilterList();
      // const secData = await new SectorService().getSalesPointFilterList();
      const secData = await new SectorService().getFarmFilterList();
      const cateData = await new CategoryService().getCateList();

      // const pros = proData?.map((pro) => ({
      //   label: pro?.productName,
      //   value: pro?.id,
      // }));
      const pros = (proData || [])
        .filter(
          (pro) => Number(pro.categoryId) === Number(details?.category?.id),
        )
        .map((pro) => ({
          label: pro?.productName,
          value: pro?.id,
        }));

      const secs = secData?.map((sec) => ({
        // label: sectorLabel(sec),
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));
      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));
      setProducts(pros);
      setSectors(secs);
      setCategories(cates);
    } catch (err) {
      console.log(err);
    }
  }

  // useEffect(() => {
  //   getOne(id);
  //   getSupplements();
  // }, []);

  useEffect(() => {
    getOne(id);
  }, [id]);

  useEffect(() => {
    if (details) {
      getSupplements();
    }
  }, [details]);

  if (readLoading) return <Loading />;

  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to="/lb-productions">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      <div>
        <Card title="Update Live & Cull Bird Production">
          <div>
            <div className="conten-box">
              <form onSubmit={handleUpdate}>
                <div>
                  <div className="grid grid-cols-1 gap-5 pt-10 md:grid-cols-5">
                    <Textinput
                      label="Batch No"
                      placeholder="batch no"
                      type="text"
                      value={details?.batchNo}
                      disabled={true}
                    />
                    <Textinput
                      label="Production Id"
                      placeholder="production id"
                      type="text"
                      value={details?.productionId}
                      disabled={true}
                    />

                    <Textinput
                      label="P Date"
                      placeholder="Date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      disabled
                    />
                    <Textinput
                      label="Exp Date"
                      placeholder="Exp Date"
                      type="date"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      required
                      disabled
                    />
                    <div className="">
                      <label className="form-label">Category</label>
                      <Select
                        className="whitespace-nowrap text-xs"
                        classNamePrefix="select"
                        placeholder="Category"
                        options={categories}
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        required
                        styles={{
                          container: (provided) => ({
                            ...provided,
                            width: "100%",
                          }),
                          singleValue: (provided) => ({
                            ...provided,
                            whiteSpace: "nowrap",
                          }),
                        }}
                        disabled
                      />
                    </div>
                    <div>
                      <label className="form-label">Sector</label>
                      <Select2
                        className="react-select"
                        classNamePrefix="select"
                        options={sectors}
                        value={sector}
                        onChange={setSector}
                        isDisabled={true}
                      />
                    </div>

                    <div className="">
                      <label className="form-label">Product</label>
                      <Select2
                        className="react-select"
                        classNamePrefix="select"
                        options={products}
                        value={product}
                        onChange={setProduct}
                      />
                    </div>

                    <Textinput
                      label="Qty(Kg)"
                      placeholder="qty"
                      type="text"
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                    />
                    <Textinput
                      label="Qty(Pcs)"
                      placeholder="pcs qty"
                      type="text"
                      value={pcsQty}
                      onChange={(e) => setPcsQty(e.target.value)}
                    />
                    {/* <Textinput
                      label="Flock Total"
                      placeholder="Flock Total"
                      type="text"
                      value={flockTotal}
                      onChange={(e) => setFlockTotal(e.target.value)}
                    /> */}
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

export default LiveBirdProductionUpdate;
