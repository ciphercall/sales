import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import dayjs from "dayjs";
// For alert
import { toast } from "react-toastify";
import Select2 from "react-select";
import Alert from "@/components/ui/Alert";
import Checkbox from "@/components/ui/Checkbox";

// Services
import { Link, useNavigate, useParams } from "react-router-dom";
import ProductService from "@/services/ProductService";
import SectorService from "@/services/SectorService";
import FeedTransferService from "@/services/FeedTransferService";
import FeedReceiveService from "@/services/FeedReceiveService";
import LabourInfoService from "@/services/LabourInfoService";
import Loading from "../../components/Loading";
import { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";
const FeedReceiveUpdate = () => {
  const navigate = useNavigate();

  // Route params
  const params = useParams();
  const id = params.id;

  // Supplementary states
  const [feedtransfers, setFeedTransfers] = useState([]);
  //transferDetails
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);

  //transferFrom & recStore states
  const [sectors, setSectors] = useState([]);
  const [toStores, setToStores] = useState([]);
  const [labInfos, setLabInfos] = useState([]);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [details, setDetails] = useState(null);

  // Form States
  const [transferId, setTransferId] = useState("");
  const [transferFrom, setTransferFrom] = useState("");
  const [recHead, setRecHead] = useState("");
  const [recStore, setRecStore] = useState("");
  const [chalanNo, setChalanNo] = useState("");
  const [date, setDate] = useState("");
  const [isLabourBill, setIsLabourBill] = useState(false);
  const [unLoadBy, setUnLoadBy] = useState("");
  const [remarks, setRemarks] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  const [feedReceiveList, setFeedReceiveList] = useState([
    {
      productId: "",
      trQty: "",
      rQty: "",
      deviationQty: "",
      batchNo: "",
      note: "",
    },
  ]);

  async function getSupplements() {
    try {
      const transData =
        await new FeedTransferService().getFeedTransferSecList();
      const proData = await new ProductService().getApproveProList();
      // const secData = await new SectorService().getSecList();
      const secData = await new SectorService().getSectorFilterList();
      const secFData = await new SectorService().getSecList();
      //const labData = await new LabourInfoService().getLabInfoList();

      const trans = transData?.map((etr) => ({
        label: `(${etr?.trId}-${etr?.date})From-${etr?.f_store?.name} To-${etr?.t_store?.name}`,
        value: etr?.id,
      }));

      const optProducts = proData?.map((item, i) => ({
        // label: item?.productName,
        label: item?.shortName,
        value: item?.id || i,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      const secsF = secFData?.map((secf) => ({
        label: `${sectorLabel(secf)} (${!!Number(secf?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: secf.id,
        isSalesPoint: secf.isSalesPoint,
        isFarm: secf.isFarm,
      }));
      // const lbs = labData?.map((lab) => ({
      //   // label: lab?.labourName,
      //   label: ` ${lab?.labourName}-${lab?.name}`,
      //   value: lab?.id,
      // }));
      setFeedTransfers(trans);
      setProducts(optProducts);
      setToStores(secs);
      setSectors(secsF);
      // setLabInfos(lbs);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getSupplements();
  }, []);

  //unLoadBy selected
  // useEffect(() => {
  //   const fetchLabInfos = async () => {
  //     try {
  //       const labData = await new LabourInfoService().getLabInfoList();

  //       // Filter labInfos based on recStore (depotId)
  //       const filteredLabInfos = labData?.filter((lab) => {
  //         return String(lab?.depotId) === String(recStore);
  //       });

  //       const lbs = filteredLabInfos?.map((lab) => ({
  //         label: ` ${lab?.labourName}-${lab?.name}`,
  //         value: lab?.id,
  //       }));

  //       setLabInfos(lbs);

  //       if (filteredLabInfos && filteredLabInfos.length > 0) {
  //         setUnLoadBy(filteredLabInfos[0].id);
  //       } else {
  //         setUnLoadBy('');
  //       }
  //     } catch (error) {
  //       console.error('Error fetching labour info:', error);
  //     }
  //   };

  //   if (recStore) {
  //     fetchLabInfos();
  //   } else {
  //     setLabInfos([]);
  //     setUnLoadBy(''); // Clear unLoadBy when recStore is cleared
  //   }
  // }, [recStore]);

  ///
  useEffect(() => {
    const fetchLabInfos = async () => {
      try {
        const labData = await new LabourInfoService().getLabInfoList();

        const filteredLabInfos = labData?.filter(
          (lab) => String(lab?.depotId) === String(recStore),
        );

        const lbs = filteredLabInfos?.map((lab) => ({
          label: `${lab?.labourName}-${lab?.name}`,
          value: lab?.id,
        }));

        setLabInfos(lbs);

        const isLoadByInList = filteredLabInfos?.some(
          (lab) => String(lab?.id) === String(unLoadBy),
        );

        if (isLoadByInList) {
          setIsLabourBill(true);
        } else {
          setUnLoadBy("");
          setIsLabourBill(false);
        }
      } catch (error) {
        console.error("Error fetching labour info:", error);
      }
    };

    if (recStore) {
      fetchLabInfos();
    } else {
      setLabInfos([]);
      setUnLoadBy("");
      setIsLabourBill(false);
    }
  }, [recStore, unLoadBy]);
  ///

  async function handleUpdate(e) {
    e.preventDefault();
    setLoading(true);

    const payload = {
      transferId,
      transferFrom,
      recHead,
      recStore,
      chalanNo,
      date: dayjs(date).format("YYYY-MM-DD"),
      unLoadBy: unLoadBy === "" ? null : Number(unLoadBy),
      isLabourBill: !!isLabourBill,
      remarks,
      status,
      details: feedReceiveList?.map((item) => ({
        productId: item?.productId || "",
        trQty: item?.trQty || 0,
        rQty: item?.rQty || 0,
        deviationQty: item?.deviationQty || 0,
        batchNo: item?.batchNo || "",
        note: item?.note || "",
      })),
      _method: "PUT",
    };

    console.log("Payload check", payload);

    try {
      await new FeedReceiveService().update(id, payload);

      const msg = "Feed Receive Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/feed-receives");
    } catch (err) {
      console.log(err);
      //setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
    } finally {
      setLoading(false); // Stop loading regardless of success or failure
    }
  }

  async function getOne(id) {
    setReadLoading(true);
    try {
      const data = await new FeedReceiveService().getOne(id);

      setDetails(data);

      setTransferId(data?.feedTransfers?.id);
      setTransferFrom(data?.transferFrom?.id);
      setRecHead(data?.recHead);
      setRecStore(data?.recStore?.id);
      setChalanNo(data?.chalanNo);
      setDate(data?.date);
      setIsLabourBill(data.isLabourBill?.toLowerCase() === "true");
      setUnLoadBy(data?.labInfo?.id || "");
      setRemarks(data?.remarks);
      setStatus(data?.status);
      const updatedReceiveList = data?.details?.map((receive) => ({
        ...receive,
        productId: receive?.product?.id || "",
      }));

      setFeedReceiveList(updatedReceiveList || []);
      //setFeedReceiveList(data?.details || []);
    } catch (err) {
      console.log(err);
    } finally {
      setReadLoading(false); // Stop loading after fetching data
    }
  }

  const addNewField = () => {
    setFeedReceiveList([
      ...feedReceiveList,
      {
        productId: "",
        trQty: "",
        rQty: "",
        deviationQty: "",
        batchNo: "",
        note: "",
      },
    ]);
  };

  //
  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;

    const newList = feedReceiveList.map((item, i) => {
      if (i === index) {
        const updatedItem = { ...item, [name]: value || "" };

        if (name === "rQty") {
          const rQty = parseFloat(value) || 0;
          const trQty = parseFloat(item.trQty) || 0;
          const deviationQty = trQty - rQty;

          updatedItem.deviationQty =
            deviationQty > 0 ? deviationQty.toFixed(2) : "0.00";
        }

        return updatedItem;
      }
      return item;
    });

    setFeedReceiveList(newList);
  };

  useEffect(() => {
    getOne(id);
  }, []);

  // Calculate total quantity
  const totalQty = feedReceiveList.reduce((sum, item) => {
    //return sum + (parseFloat(item.rQty) || 0);
    return sum + (parseFloat(item.rBagQty) || 0);
  }, 0);

  if (readLoading) return <Loading />;
  return (
    <form
      className="text-base text-slate-600 dark:text-slate-300"
      onSubmit={handleUpdate}
    >
      <div className="flex justify-end">
        <Link to="/feed-receives">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <h4 className="my-2">Update Feed Receive </h4>
      <div className="my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 text-center shadow-neutral-400 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        <Select
          label="Feed Transfers"
          placeholder="Feed Transfers"
          options={feedtransfers}
          value={transferId}
          onChange={(e) => setTransferId(e.target.value)}
          disabled={true}
        />
        <Select
          label="Transfer From"
          options={sectors}
          value={transferFrom}
          onChange={(e) => setTransferFrom(e.target.value)}
          disabled={true}
        />
        <Select
          label="Rec Head"
          placeholder="Rec Head"
          options={[
            { label: "Sales Point", value: "Sales Point" },
            { label: "Farm", value: "Farm" },
          ]}
          value={recHead}
          onChange={(e) => setRecHead(e.target.value)}
          disabled={true}
        />
        <Select
          label="Rec Store"
          options={toStores}
          value={recStore}
          onChange={(e) => setRecStore(e.target.value)}
          disabled={true}
        />
        <Textinput
          label="Chalan No"
          placeholder="Chalan No"
          type="text"
          value={chalanNo}
          onChange={(e) => setChalanNo(e.target.value)}
        />
        <Textinput
          label="Rec Date"
          placeholder="Feed Receive Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          disabled
        />
        <div className="flex flex-col justify-center">
          <div className="flex h-full items-center">
            <Checkbox
              label="Is Labour Bill"
              type="checkbox"
              value={isLabourBill}
              onChange={() => {
                const newVal = !isLabourBill;
                setIsLabourBill(newVal);
                if (!newVal) {
                  setUnLoadBy("");
                }
              }}
              activeClass="outline-1 outline-primary-500 bg-primary-500"
            />
          </div>
          <p className="ml-2 mt-1 text-xs text-red-500">
            * যদি লেবার বিল না থাকে, তবে এই চেকবক্সটি আনচেক করুন।
          </p>
        </div>
        <Select
          label="UnLoad By"
          placeholder="UnLoad By"
          options={labInfos}
          value={unLoadBy}
          onChange={(e) =>
            setUnLoadBy(e.target.value ? Number(e.target.value) : "")
          }
        />
        <Textarea
          label="Remarks"
          placeholder="Remarks here..."
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </div>

      <div className="flex w-full flex-col gap-1 rounded border border-primary-500 p-3 md:w-[100%]">
        <h5 className="my-2">Add Items</h5>

        {/* Header */}
        <div className="w-full overflow-x-auto">
          <div className="grid min-w-[900px] grid-cols-10 gap-1 border border-primary-500 bg-primary-500 p-2 text-center text-white">
            <div className="col-span-2">Product</div>
            <div>T Qty(KG)</div>
            <div>T Qty(Bag)</div>
            <div>R Qty(KG)</div>
            <div>R Qty(Bag)</div>
            <div>D Qty(KG)</div>
            <div>Batch N</div>
            <div>Note</div>
          </div>

          {/* Rows */}
          {feedReceiveList.map((item, i) => (
            <div
              key={i}
              className="grid min-w-[900px] grid-cols-10 gap-1 border-b border-primary-500 p-2"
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
                    const updatedList = [...feedReceiveList];
                    updatedList[i] = {
                      ...updatedList[i],
                      productId: selectedOption ? selectedOption.value : "",
                    };
                    setFeedReceiveList(updatedList);
                  }}
                  isClearable
                  isDisabled
                />
              </div>

              {/* T Qty (KG) */}
              <div>
                <p className="text-center text-sm">{item.trQty} kg</p>
              </div>

              {/* T Qty (Bag) */}
              <div>
                <p className="text-center text-sm">({item?.bagQty} bags)</p>
              </div>

              {/* R Qty (KG) */}
              <div>
                <p className="text-center text-sm">{item.rQty} kg</p>
              </div>

              {/* R Qty (Bag) */}
              <div>
                <p className="text-center text-sm">({item?.rBagQty} bags)</p>
              </div>

              {/* D Qty (KG) */}
              <div>
                <Textinput
                  placeholder="D Qty"
                  type="number"
                  name="deviationQty"
                  register={() => {}}
                  value={item.deviationQty}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                />
              </div>

              {/* Batch N */}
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

              {/* Note */}
              <div>
                <Textinput
                  placeholder="Note"
                  type="text"
                  name="note"
                  register={() => {}}
                  value={item.note}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Total Qty Summary */}
        <div className="mt-4 flex flex-col justify-end gap-4 sm:flex-row">
          <Textinput
            label="Total Receive Qty"
            value={totalQty}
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

export default FeedReceiveUpdate;
