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
import { Link, useNavigate } from "react-router-dom";
import ProductService from "@/services/ProductService";
import SectorService from "@/services/SectorService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import FeedTransferService from "@/services/FeedTransferService";
import FeedReceiveService from "@/services/FeedReceiveService";
import LabourInfoService from "@/services/LabourInfoService";
import { sectorLabel } from "@/services/SectorService";

const FeedReceiveForm = () => {
  // Supplementary states
  const [totalTransferData, setTotalTransferData] = useState(null);
  const [feedtransfers, setFeedTransfers] = useState([]);
  const [feedtransfer, setFeedTransfer] = useState(null);

  console.log("transfer", feedtransfer);

  //transferDetails
  const [products, setProducts] = useState([]);
  const [allProduct, setAllProduct] = useState(null);

  console.log("allProduct", allProduct);

  //
  const [sectors, setSectors] = useState([]);
  const [toStores, setToStores] = useState([]);
  const [labInfos, setLabInfos] = useState([]);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [showPopup, setShowPopup] = useState(false);
  const [trId, setTrId] = useState("");

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // Form States
  const [transferId, setTransferId] = useState("");
  const [transferFrom, setTransferFrom] = useState("");
  const [recHead, setRecHead] = useState("");
  const [recStore, setRecStore] = useState("");
  const [chalanNo, setChalanNo] = useState("");
  //const [date, setDate] = useState('');
  const [date, setDate] = useState(dayjs().format("YYYY-MM-DD"));

  const [transferDate, setTransferDate] = useState("");
  const [unLoadBy, setUnLoadBy] = useState("");
  const [labourGroupId, setLabourGroupId] = useState("");
  const [labourBill, setLabourBill] = useState("");
  const [isLabourBill, setIsLabourBill] = useState(false);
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
      numOfBag: "",
      batchNo: "",
      note: "",
    },
  ]);

  console.log("feedReceiveList", feedReceiveList);

  const navigate = useNavigate();

  async function getSupplements() {
    try {
      const transData =
        await new FeedTransferService().getFeedTransferSecList();
      const proData = await new ProductService().getApproveProList();
      //const secData = await new SectorService().getSecList();
      const secData = await new SectorService().getSectorFilterList();
      const secFData = await new SectorService().getSecList();
      const labData = await new LabourInfoService().getLabInfoList();

      setTotalTransferData(transData);

      console.log("transData", transData);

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
      const lbs = labData?.map((lab) => ({
        // label: lab?.labourName,
        label: ` ${lab?.labourName}-${lab?.name}`,
        value: lab?.id,
      }));

      setFeedTransfers(trans);
      setProducts(optProducts);
      setAllProduct(proData);
      setToStores(secs);
      setSectors(secsF);
      setLabInfos(lbs);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  // const hasPreviousUnreceivedTransfers = (selectedDate) => {
  //   return totalTransferData.some((transfer) => {
  //     const transferDate = dayjs(transfer.date);
  //     const selectedTransferDate = dayjs(selectedDate);
  //     return transferDate.isBefore(selectedTransferDate) && !transfer.received;
  //   });
  // };

  const hasPreviousUnreceivedTransfers = (selectedDate, selectedTransferId) => {
    // ✅ Convert ID to string safely
    const trId = String(selectedTransferId || "");

    // ✅ Rule only for CFT
    if (!trId.startsWith("CFT")) return false;

    return totalTransferData.some((transfer) => {
      // ✅ Check only CFT transfers
      const previousId = String(transfer.trId || "");
      if (!previousId.startsWith("CFT")) return false;

      const transferDate = dayjs(transfer.date);
      const selectedTransferDate = dayjs(selectedDate);

      return transferDate.isBefore(selectedTransferDate) && !transfer.received;
    });
  };

  //unLoadBy selected
  useEffect(() => {
    const fetchLabInfos = async () => {
      try {
        const labData = await new LabourInfoService().getLabInfoList();

        // Filter labInfos based on recStore (depotId)
        const filteredLabInfos = labData?.filter((lab) => {
          return String(lab?.depotId) === String(recStore);
        });

        const lbs = filteredLabInfos?.map((lab) => ({
          label: ` ${lab?.labourName}-${lab?.name}`,
          value: lab?.id,
        }));

        setLabInfos(lbs);

        if (filteredLabInfos && filteredLabInfos.length > 0) {
          setUnLoadBy(filteredLabInfos[0].id);
        } else {
          setUnLoadBy("");
        }
      } catch (error) {
        console.error("Error fetching labour info:", error);
      }
    };

    if (recStore) {
      fetchLabInfos();
    } else {
      setLabInfos([]);
      setUnLoadBy(""); // Clear unLoadBy when recStore is cleared
    }
  }, [recStore]);

  //unLoadBy to checkbox
  useEffect(() => {
    if (unLoadBy) {
      // If a labourName is selected, auto-check the checkbox
      setIsLabourBill(true);
    }
  }, [unLoadBy]);

  async function handleCreate(e) {
    e.preventDefault();

    // Check if there are any previous unreceived transfers
    if (hasPreviousUnreceivedTransfers(transferDate, transferId)) {
      toast.error("Need to create previous receivable first");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        transferId,
        transferFrom,
        recHead,
        recStore,
        chalanNo,
        // date: dayjs(date).format('YYYY-MM-DD'),
        date,
        unLoadBy: unLoadBy === "" ? null : Number(unLoadBy),
        isLabourBill: !!isLabourBill,
        remarks,
        details: feedReceiveList,
      };

      //console.log('ReceiveList:', feedReceiveList);
      console.log("Payload:", payload);

      await new FeedReceiveService().create(payload);
      const msg = "Feed Receive created!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/feed-receives");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Something went wrong!",
      );
      console.log(err);
    }
    setLoading(false);
  }

  //transfer data save to get receive page
  const handleTransferSelect = async (e) => {
    const selectedTransferId = e.target.value;
    setTransferId(selectedTransferId);

    if (!selectedTransferId) {
      toast.error("Please select a valid Feed Transfer.");
      return;
    }

    try {
      const transfer = await new FeedTransferService().getTransferById(
        selectedTransferId,
      );
      console.log("Transfer Data:", transfer);

      setTransferFrom(transfer.fromStore?.id || "");
      setRecStore(transfer.tStore?.id || "");
      //setRecHead(transfer?.transferHead);
      setRecHead(transfer?.trType);

      // Store the selected transfer's date
      setTransferDate(transfer.date);

      // Map transfer details to feedReceiveList
      const detailTransferList = transfer?.details?.map((feedtransfer) => {
        // Find the product in allProduct state using productId
        const product = allProduct.find(
          (p) => p.id === feedtransfer?.product?.id,
        );
        const sizeOrWeight = product?.sizeOrWeight || 1; // Default to 1 to avoid division by zero

        return {
          productId: feedtransfer?.product?.id || "",
          trQty: feedtransfer?.qty || "",
          note: feedtransfer?.note || "",
          rQty: feedtransfer?.qty || "",
          numOfBag: feedtransfer?.qty ? feedtransfer?.qty / sizeOrWeight : "",
          deviationQty: "",
          batchNo: "",
        };
      });
      // const detailTransferList = transfer?.details?.map((feedtransfer) => ({
      //   productId: feedtransfer?.product?.id || "",
      //   trQty: feedtransfer?.qty || "",
      //   note: feedtransfer?.note || "",
      //   rQty: feedtransfer?.qty || "",
      //   deviationQty: "",
      //   batchNo: "",
      // }));

      setFeedReceiveList(detailTransferList || []);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load transfer!",
      );
      console.error(err);
    }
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

  // Calculate total quantity
  const totalQty = feedReceiveList.reduce((sum, item) => {
    //return sum + (parseFloat(item.rQty) || 0);
    return sum + (parseFloat(item.numOfBag) || 0);
  }, 0);

  //Declined
  const handleDecline = () => {
    setShowPopup(true);
  };

  const confirmDecline = async () => {
    console.log("Declining Transfer with id:", transferId);

    try {
      // Calling service function to update status
      await new FeedTransferService().updateDeclined(transferId, "declined");

      toast.success("Transfer declined successfully.");

      // Close popup and navigate
      setShowPopup(false);
      navigate("/feed-receives");
    } catch (err) {
      toast.error(
        "Failed to decline transfer. " +
          (err?.message || "Unknown error occurred."),
      );
    }
  };

  const cancelDecline = () => {
    setShowPopup(false);
  };

  return (
    <div className="content-box">
      {/* decline popup */}
      {showPopup && (
        <div className="bg-black fixed left-1/2 top-20 z-50 w-full -translate-x-1/2 transform bg-opacity-50">
          <div className="mx-auto w-full max-w-sm rounded-lg bg-white p-6 shadow-lg">
            <div className="mb-4 text-xl font-semibold text-black-500">
              Confirm Decline
            </div>
            <p className="mb-6 text-black-500">
              Are you sure you want to decline this transfer?
            </p>
            <div className="flex justify-end gap-4">
              <Button
                text="Yes"
                className="btn-sm bg-success-500 text-white hover:bg-success-700"
                onClick={confirmDecline}
              />
              <Button
                text="No"
                className="btn-sm bg-red-500 text-white hover:bg-red-600"
                onClick={cancelDecline}
              />
            </div>
          </div>
        </div>
      )}

      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleCreate}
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
        <h4 className="">Create Feed Receive</h4>
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[100%]">
                <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="">
                    <label className="form-label">Select Transfer ID</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Transfer ID"
                      options={feedtransfers}
                      value={
                        feedtransfers.find(
                          (item) => item.value === transferId,
                        ) || null
                      }
                      onChange={(selectedOption) => {
                        setFeedTransfer(selectedOption);
                        handleTransferSelect({
                          target: { value: selectedOption?.value },
                        });
                      }}
                      isSearchable={true}
                    />
                  </div>

                  <Select
                    label="Receive Store"
                    options={toStores}
                    value={recStore}
                    onChange={(e) => setRecStore(e.target.value)}
                    required
                    disabled={true}
                  />
                  <Select
                    label="Transfer From"
                    options={sectors}
                    value={transferFrom}
                    onChange={(e) => setTransferFrom(e.target.value)}
                    required
                    disabled={true}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[30%]">
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    label="Receive Head"
                    placeholder="Receive Head"
                    options={[
                      { label: "Sales Point", value: "Sales Point" },
                      {
                        label: "Farm",
                        value: "Farm",
                      },
                    ]}
                    value={recHead}
                    onChange={(e) => setRecHead(e.target.value)}
                    required
                    disabled={true}
                  />

                  <Textinput
                    label="Chalan No"
                    placeholder="Chalan No"
                    type="text"
                    value={chalanNo}
                    onChange={(e) => setChalanNo(e.target.value)}
                    required
                  />
                  <Textinput
                    label="Receive Date"
                    placeholder="Feed Receive Date"
                    type="date"
                    value={date}
                    required
                    //onChange={(e) => setDate(e.target.value)}
                  />
                  {/* <Checkbox
                    label='Is Labour Bill'
                    type='checkbox'
                    value={isLabourBill}
                    onChange={() => setIsLabourBill(!isLabourBill)}
                    activeClass='outline-1 outline-primary-500 bg-primary-500'
                  /> */}
                  {/* Is Labour Bill checkbox with note */}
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
                    // value={unLoadBy}
                    value={
                      labInfos.find((lab) => lab.value === unLoadBy) || null
                    }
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
              </div>
              <div className="flex w-full flex-col gap-1 rounded border border-primary-500 p-3 md:w-[70%]">
                <h4 className="my-2">Add Items</h4>

                {/* Scrollable wrapper */}
                <div
                  className="w-full overflow-x-auto"
                  style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                >
                  {/* Hide scrollbar for Chrome, Safari and Opera */}
                  <style>
                    {`
        div::-webkit-scrollbar {
          display: none;
        }
      `}
                  </style>

                  {/* Header */}
                  <div className="grid min-w-[900px] grid-cols-10 gap-1 border border-primary-500 bg-primary-500 p-2 text-center text-white">
                    <div className="col-span-3">Product</div>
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
                      <div className="col-span-3">
                        <Select2
                          className="react-select"
                          classNamePrefix="select"
                          options={products}
                          name="productId"
                          value={
                            products.find((p) => p.value === item.productId) ||
                            null
                          }
                          onChange={(selectedOption) => {
                            const updatedList = [...feedReceiveList];
                            updatedList[i] = {
                              ...updatedList[i],
                              productId: selectedOption
                                ? selectedOption.value
                                : "",
                            };
                            setFeedReceiveList(updatedList);
                          }}
                          isClearable
                          isDisabled={true}
                        />
                      </div>

                      <div className="text-center text-sm">
                        <p>{item.trQty ? `${item.trQty} kg` : "0 kg"}</p>
                      </div>
                      <div className="text-center text-sm">
                        <p>({item.numOfBag || 0} bags)</p>
                      </div>
                      <div className="text-center text-sm">
                        <p>{item.rQty ? `${item.rQty} kg` : "0 kg"}</p>
                      </div>
                      <div className="text-center text-sm">
                        <p>({item.numOfBag || 0} bags)</p>
                      </div>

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

                {/* Total Qty */}
                <div className="mt-4 flex justify-end gap-4">
                  <Textinput
                    label="Total Receive Qty"
                    value={totalQty}
                    readOnly
                    className="text-sm font-bold"
                  />
                </div>
              </div>
            </div>
          </div>
          {success ? (
            <Alert label={success} className="alert-success my-2" />
          ) : null}
          {error ? <Alert label={error} className="alert-danger my-2" /> : null}

          <div className="flex justify-end gap-2">
            <Button
              className="btn-danger my-2"
              onClick={() => {
                console.log("Handle Decline Clicked"); // Debug log
                handleDecline();
              }}
            >
              Decline
            </Button>
            <Button
              className="btn-primary my-2"
              type="submit"
              isLoading={loading}
            >
              Create
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default FeedReceiveForm;
