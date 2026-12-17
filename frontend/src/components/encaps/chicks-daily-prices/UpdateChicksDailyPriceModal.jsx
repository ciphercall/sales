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
import ProductService from "@/services/ProductService";
import CategoryService from "@/services/CategoryService";
import ChicksDailyPriceService from "@/services/ChicksDailyPriceService";
import ChicksZoneService from "@/services/ChicksZoneService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateChicksDailyPriceModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [czones, setCZones] = useState([]);

  // Form state
  const [pId, setProductId] = useState("");
  const [cZoneId, setCZoneId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [childCategoryId, setChildCategoryId] = useState("");
  const [pCost, setPCost] = useState("");
  const [mrp, setMrp] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [date, setDate] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");
  const [changeType, setChangeType] = useState("");

  useEffect(() => {
    if (details) {
      setProductId(details.product?.id || "");
      setCategoryId(details.category?.id || "");
      setSubCategoryId(details.subCategory?.id || "");
      setChildCategoryId(details.childCategory?.id || "");
      setCZoneId(details.cZone?.id || "");
      setPCost(details.pCost || "");
      setMrp(details.mrp || "");
      setSalePrice(details.salePrice || "");
      setDate(details.date || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setStatus(details.status || "");
      setChangeType(details.changeType || "");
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
      payload.append("pId", pId);
      payload.append("cZoneId", cZoneId);
      payload.append("categoryId", categoryId);
      payload.append("subCategoryId", subCategoryId);
      payload.append("childCategoryId", childCategoryId);
      payload.append("pCost", pCost);
      payload.append("mrp", mrp);
      payload.append("salePrice", salePrice);
      payload.append("date", date);
      payload.append("status", status);
      payload.append("changeType", changeType);

      const svc = new ChicksDailyPriceService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Chicks Daily Price updated successfully";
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
      const proData = await new ProductService().getApproveProList();
      const cateData = await new CategoryService().getCateList();
      const cZoneData = await new ChicksZoneService().getAll();

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const pros = proData?.map((pro) => ({
        // label: `${pro?.productName}- ${pro?.basePrice} (${pro?.category?.name})`,
        label: `${pro?.shortName}- ${pro?.basePrice} (${pro?.category?.name})`,
        value: pro?.id,
        cateId: pro?.category?.id,
      }));

      const czns = cZoneData?.map((czn) => ({
        label: czn?.zoneName,
        value: czn?.id,
      }));

      setProducts(pros);
      setCategories(cates);
      setCZones(czns);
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
      className="max-w-2xl"
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Daily Price"
      label="Update"
    >
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="flex gap-4">
          <div className="w-1/2">
            <Select
              label="Product"
              placeholder="Select Product"
              options={products?.filter(
                (pro) => pro?.cateId === parseInt(categoryId),
              )}
              value={pId}
              onChange={(e) => setProductId(e.target.value)}
              disabled
            />
            {/* <Select
              label='Category'
              placeholder='Select Category'
              options={categories}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled
            /> */}
            {/* <Select
              label='Chicks Zone'
              placeholder='Select CZone'
              options={czones}
              value={cZoneId}
              onChange={(e) => setCZoneId(e.target.value)}
              disabled
            /> */}
            <Textinput
              label="Date"
              placeholder="Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <Textinput
              label="Sale Price"
              placeholder="Enter Sale Price"
              type="text"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              required
            />
          </div>
          <div className="w-1/2">
            <Textinput
              label="PCost"
              placeholder="Enter PCost"
              type="text"
              value={pCost}
              onChange={(e) => setPCost(e.target.value)}
              readonly
            />

            <Textinput
              label="Mrp"
              placeholder="Mrp"
              type="text"
              value={mrp}
              onChange={(e) => setMrp(e.target.value)}
              readonly
            />
            <Select
              label="Change Type"
              placeholder="select change type"
              options={[
                {
                  label: "Wrong Entry",
                  value: "Wrong Entry",
                },
                { label: "Price Correction", value: "Price Correction" },
                { label: "Other", value: "Other" },
              ]}
              value={changeType}
              onChange={(e) => setChangeType(e.target.value)}
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateChicksDailyPriceModal;
