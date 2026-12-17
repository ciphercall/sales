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
import DailyPriceService from "@/services/DailyPriceService";
import ProductService from "@/services/ProductService";
import CategoryService from "@/services/CategoryService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateDailyPriceModal = ({
  details,
  onSuccess,
  onOpen,
  open: externalOpen,
  setOpen: externalSetOpen,
  hideTrigger = false,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen ?? internalOpen;
  const setOpen = externalSetOpen ?? setInternalOpen;

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  // Form state
  const [productId, setProductId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [availableQty, setAvailableQty] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [currentPrice, setCurrentPrice] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (details) {
      setProductId(details.product?.id || "");
      setCategoryId(details.category?.id || "");
      setAvailableQty(details.availableQty ?? "");
      setOldPrice(details.oldPrice ?? "");
      setCurrentPrice(details.currentPrice ?? "");
      setDate(details.date || "");
      setNote(details.note || "");
      setCrBy(details.crBy || "");
      setAppBy(details.appBy || "");
      setStatus(details.status || "");
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function onConfirm() {
    if (loading || !details?.id) return;
    setLoading(true);
    try {
      setSuccess("");
      setError("");

      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("productId", productId);
      payload.append("categoryId", categoryId);
      payload.append("availableQty", availableQty);
      payload.append("oldPrice", oldPrice);
      payload.append("currentPrice", currentPrice);
      payload.append("date", date);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const svc = new DailyPriceService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = "Daily Price updated successfully";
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

      setProducts(pros);
      setCategories(cates);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    if (open) {
      onOpen?.();
      getSupplements();
    }
  }, [open]);

  return (
    <UpdateModal
      className="max-w-3xl !rounded-2xl"
      themeClass="bg-teal-800 dark:bg-teal-950"
      centered
      labelClass={hideTrigger ? "hidden" : ""}
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title="Update Daily Price"
      label="Update"
    >
      {error && (
        <p role="alert" className="mb-3 text-danger-500">
          {error}
        </p>
      )}
      <form className="text-base text-slate-600 dark:text-slate-300">
        <div className="flex gap-4">
          <div className="w-1/2">
            <Select
              label="Category"
              placeholder="Select Category"
              options={categories}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled
            />
            <Textinput
              label="Current Price"
              placeholder="Enter Current Price"
              type="text"
              value={currentPrice}
              onChange={(e) => setCurrentPrice(e.target.value)}
              required
            />
            <Textinput
              label="Available Qty"
              placeholder="Available Qty"
              type="text"
              value={availableQty}
              onChange={(e) => setAvailableQty(e.target.value)}
            />
            <Textarea
              label="Note"
              placeholder="Note Details here"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div className="w-1/2">
            <Select
              label="Product"
              placeholder="Select Product"
              options={products?.filter(
                (pro) => pro?.cateId === parseInt(categoryId),
              )}
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              disabled
            />
            <Textinput
              label="Old Price"
              placeholder="Enter Old Price"
              type="text"
              value={oldPrice}
              onChange={(e) => setOldPrice(e.target.value)}
              readonly
            />
            <Textinput
              label="Date"
              placeholder="Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>
      </form>
    </UpdateModal>
  );
};

export default UpdateDailyPriceModal;
