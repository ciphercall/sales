import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import dayjs from "dayjs";
// For alert
import { toast } from "react-toastify";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";

import Select2 from "react-select";
import Alert from "@/components/ui/Alert";
import Checkbox from "@/components/ui/Checkbox";

// Services
import ChicksProductionService from "@/services/ChicksProductionService";
import ProductService from "@/services/ProductService";
import FlockService from "@/services/FlockService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import BreedService from "@/services/BreedService";

import { Link, useNavigate, useParams } from "react-router-dom";
import Loading from "../../components/Loading";
import { getErrorMessage } from "@/lib/errorEnvelope";

const ChicksProductionUpdate = () => {
  const navigate = useNavigate();
  // Route params
  const params = useParams();
  const id = params.id;
  const dispatch = useDispatch();
  const [details, setDetails] = useState(null);

  // Supplementary states
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);
  const [hatcheries, setHatcheries] = useState([]);
  const [hatchery, setHatchery] = useState(null);
  const [breeds, setBreeds] = useState([]);
  const [flocks, setFlocks] = useState([]);

  // State declarations
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Form fields
  const [eggSource, setEggSource] = useState("");
  const [settingId, setSettingId] = useState("");
  const [settingDate, setSettingDate] = useState("");
  const [hatcheryId, setHatcheryId] = useState("");
  const [hatchDate, setHatchDate] = useState("");
  const [breedId, setBreedId] = useState("");
  const [flockId, setFlockId] = useState("");
  const [color, setColor] = useState("");
  const [totalEggSetting, setTotalEggSetting] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");

  const [totalAQty, setTotalAQty] = useState(0);
  const [totalFQty, setTotalFQty] = useState(0);

  const [chicksProList, setChicksProList] = useState([
    {
      productId: "",
      settingId: "",
      breedId: "",
      chicksType: "",
      grade: "",
      approxQty: "",
      finalQty: "",
      batchNo: "",
    },
  ]);

  // Load supplements
  const getSupplements = async () => {
    try {
      const secData = await new SectorService().getSectorTypeFilterList();
      const flockData = await new FlockService().getAll();
      const proData = await new ProductService().getApproveChicksProducts();
      const breedData = await new BreedService().getAll();

      setFlocks(
        flockData?.map((flc) => ({
          label: flc?.flockName,
          value: flc?.id,
        })),
      );

      setHatcheries(
        secData?.map((sec) => ({
          label: sectorLabel(sec),
          value: sec?.id,
        })),
      );

      setProducts(
        proData?.map((pro) => ({
          label: pro?.shortName,
          value: pro?.id,
        })),
      );

      setBreeds(
        breedData?.map((brd) => ({
          label: brd?.breedName,
          value: brd?.id,
        })),
      );
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    const init = async () => {
      await getSupplements();
      await getOne(id);
    };
    init();

    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError("");
    setValMsgs({});

    //
    if (totalAQty > Number(totalEggSetting)) {
      setError("Total Approx Qty cannot be greater than Total Egg Setting.");
      return;
    }
    if (totalFQty > Number(totalEggSetting)) {
      setError("Total Final Qty cannot be greater than Total Egg Setting.");
      return;
    }

    setLoading(true);

    const payload = {
      eggSource,
      settingId,
      settingDate,
      hatcheryId: hatchery?.value,
      hatchDate,
      breedId,
      flockId,
      color,
      totalEggSetting,
      note,
      status,
      details: chicksProList?.map((item) => ({
        productId: item?.productId || "",
        settingId: item?.settingId || "",
        breedId: item?.breedId || "",
        chicksType: item?.chicksType || "",
        grade: item?.grade || "",
        approxQty: item?.approxQty || 0,
        finalQty: item?.finalQty || 0,
        batchNo: item?.batchNo || "",
      })),
      _method: "PUT",
    };

    console.log(payload);
    try {
      await new ChicksProductionService().update(id, payload);
      const msg = "Chicks Production Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/chicks-productions");
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
    } finally {
      setLoading(false);
    }
  };

  async function getOne(id) {
    setReadLoading(true);

    try {
      const data = await new ChicksProductionService().getOne(id);

      setDetails(data);

      console.log("Full details data:", data.details);
      console.log("First item in details:", data.details?.[0]);

      setEggSource(data?.eggSource);
      setSettingId(data?.settingId);
      setSettingDate(data?.settingDate);
      const matchedSector = hatcheries.find(
        (sec) => String(sec.value) === String(data?.hatchery?.id),
      );
      setHatchery(
        matchedSector || {
          label: data?.hatchery?.name,
          value: data?.hatchery?.id,
        },
      );

      setHatchDate(data?.hatchDate);
      setBreedId(data?.breed?.id);
      setFlockId(data?.flock?.id);
      setColor(data?.color);
      setTotalEggSetting(data?.totalEggSetting);
      setNote(data?.note);
      setStatus(data?.status);
      const updatedProList = data?.details?.map((production) => ({
        ...production,
        productId: production?.product?.id || "",
        settingId: production?.settingId || "",
        // breedId: production?.breed?.id || '',
        breedId: data?.breed?.id || "",
        chicksType: production?.chicksType || "",
        grade: production?.grade || "",
        approxQty: production?.approxQty || "",
        finalQty: production?.finalQty || "",
        batchNo: production?.batchNo || "",
      }));
      setChicksProList(updatedProList || []);

      // Total Qty calculation
      calculateTotals(updatedProList || []);
    } catch (err) {
      console.log(err);
    } finally {
      setReadLoading(false); // Stop loading after fetching data
    }
  }

  const addNewField = () => {
    setChicksProList([
      ...chicksProList,
      {
        productId: "",
        settingId: "",
        breedId: "",
        chicksType: "",
        grade: "",
        approxQty: "",
        finalQty: "",
        batchNo: "",
      },
    ]);
  };

  const removeField = (index) => {
    const newList = chicksProList.filter((item, i) => i !== index);
    setChicksProList(newList);
  };

  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;

    const updatedList = [...chicksProList];
    updatedList[index] = {
      ...updatedList[index],
      [name]:
        name === "approxQty" || name === "finalQty"
          ? Number(value || 0)
          : value,
    };

    setChicksProList(updatedList);

    // Recalculate totals
    calculateTotals(updatedList);

    // Validation check
    const totalApprox = updatedList.reduce(
      (sum, item) => sum + Number(item.approxQty || 0),
      0,
    );
    const totalFinal = updatedList.reduce(
      (sum, item) => sum + Number(item.finalQty || 0),
      0,
    );

    if (totalApprox > Number(totalEggSetting)) {
      setError("Total Approx Qty cannot be greater than Total Egg Setting.");
    } else if (totalFinal > Number(totalEggSetting)) {
      setError("Total Final Qty cannot be greater than Total Egg Setting.");
    } else {
      setError("");
    }
  };

  const calculateTotals = (list) => {
    const totalApprox = list.reduce(
      (sum, item) => sum + Number(item.approxQty || 0),
      0,
    );
    const totalFinal = list.reduce(
      (sum, item) => sum + Number(item.finalQty || 0),
      0,
    );
    setTotalAQty(totalApprox);
    setTotalFQty(totalFinal);
  };

  if (readLoading) return <Loading />;

  return (
    <form
      className="text-base text-slate-600 dark:text-slate-300"
      onSubmit={handleUpdate}
    >
      <div className="flex justify-end">
        <Link to="/chicks-productions">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <h4 className="my-2">Update Chicks Production </h4>
      <div className="my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 text-center shadow-neutral-400 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        <Select
          label="Egg Source"
          placeholder="Egg Source"
          options={[
            { label: "Internal", value: "Internal" },
            { label: "External", value: "External" },
          ]}
          value={eggSource}
          onChange={(e) => setEggSource(e.target.value)}
        />
        <Textinput
          label="Setting Id"
          placeholder="Setting Id"
          value={settingId}
          onChange={(e) => setSettingId(e.target.value)}
          readonly
        />

        <Textinput
          type="date"
          label="Setting Date"
          value={settingDate}
          onChange={(e) => setSettingDate(e.target.value)}
          readonly
        />
        <div className="">
          <label className="form-label">Hatchery</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            placeholder="Hatchery"
            options={hatcheries}
            value={hatchery}
            onChange={(selected) => {
              setHatchery(selected);
              setHatcheryId(selected?.value);
            }}
            //isDisabled={supLoading}
            required
            isDisabled={true}
          />
        </div>
        <Textinput
          type="date"
          label="Hatch Date"
          value={hatchDate}
          onChange={(e) => setHatchDate(e.target.value)}
          readonly
        />
        <Select
          label="Breed"
          placeholder="Breed"
          options={breeds}
          value={breedId}
          onChange={(e) => setBreedId(e.target.value)}
        />
        <Select
          label="Flock"
          placeholder="Flock"
          options={flocks}
          value={flockId}
          onChange={(e) => setFlockId(e.target.value)}
        />
        <Select
          label="Color"
          placeholder="Color"
          options={[
            { label: "White", value: "White" },
            { label: "Brown", value: "Brown" },
            { label: "Color", value: "Color" },
          ]}
          value={color}
          onChange={(e) => setColor(e.target.value)}
        />
        <Textinput
          // type='number'
          label="Total Egg Setting"
          value={totalEggSetting}
          onChange={(e) => setTotalEggSetting(e.target.value)}
          disabled
        />
        <Textarea
          label="Note"
          placeholder="Enter any note..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <div className="flex w-full flex-col gap-1 rounded border border-primary-500 p-3 md:w-[100%]">
        <h5 className="my-2">Add Items</h5>

        {/* Header */}
        <div>
          <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-8">
            <div className="col-span-2">Product</div>
            <div>Chicks Type</div>
            <div>Grade</div>
            <div>Approx Qty</div>
            <div>Final Qty</div>
            <div>Batch No</div>
          </div>

          {/* Rows */}
          {chicksProList.map((item, i) => (
            <div
              key={i}
              className="grid grid-cols-2 gap-4 border-b-[1px] border-primary-500 p-2 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-8"
            >
              {/* Product Select */}
              <div className="col-span-2">
                <Select2
                  className="react-select"
                  classNamePrefix="select"
                  options={products}
                  name="productId"
                  value={
                    products.find((p) => p.value === item.productId) || null
                  }
                  onChange={(selectedOption) => {
                    const updatedList = [...chicksProList];
                    updatedList[i] = {
                      ...updatedList[i],
                      productId: selectedOption ? selectedOption.value : "",
                    };
                    setChicksProList(updatedList);
                  }}
                  isClearable
                  // isDisabled
                />
              </div>

              <Select
                placeholder="chicksType"
                value={item?.chicksType}
                options={[
                  { label: "Broiler", value: "Broiler" },
                  { label: "Color", value: "Color" },
                  { label: "Layer", value: "Layer" },
                  { label: "Sonali", value: "Sonali" },
                ]}
                name="chicksType"
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                register={() => {}}
              />
              <Select
                placeholder="Grade"
                value={item?.grade}
                options={[
                  { label: "A Grade", value: "A Grade" },
                  { label: "B Grade", value: "B Grade" },
                  { label: "N Flock", value: "N Flock" },
                  { label: "Cock A", value: "Cock A" },
                ]}
                name="grade"
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                register={() => {}}
              />

              <div>
                <Textinput
                  placeholder="Approx Qty"
                  type="number"
                  name="approxQty"
                  register={() => {}}
                  value={item.approxQty}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                />
              </div>
              <div>
                <Textinput
                  placeholder="Final Qty"
                  type="number"
                  name="finalQty"
                  register={() => {}}
                  value={item.finalQty}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                />
              </div>
              <div>
                <Textinput
                  placeholder="Batch N"
                  type="text"
                  name="batchNo"
                  register={() => {}}
                  value={item.batchNo}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                />
              </div>
              <div className="pt-1">
                <Button
                  onClick={() => removeField(i)}
                  className="btn-xs btn-center rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
                  icon="heroicons-outline:trash"
                />
              </div>
            </div>
          ))}
          <Button
            className="btn-sm btn-success-500 mt-2 bg-success-500"
            text="Add Item"
            onClick={() => addNewField()}
          />
        </div>

        {/* Total Qty Summary */}
        <div className="mt-4 flex flex-col justify-end gap-4 sm:flex-row">
          <Textinput
            label="Total Approx Qty"
            value={totalAQty}
            readOnly
            className="text-sm font-bold"
          />
          <Textinput
            label="Total Final Qty"
            value={totalFQty}
            readOnly
            className="text-sm font-bold"
          />
        </div>
      </div>

      {success ? (
        <Alert label={success} className="alert-success my-2" />
      ) : null}
      {error ? <Alert label={error} className="alert-danger my-2" /> : null}

      <div className="flex justify-end">
        <Button className="btn-primary my-2" type="submit" isLoading={loading}>
          Update
        </Button>
      </div>
    </form>
  );
};

export default ChicksProductionUpdate;
