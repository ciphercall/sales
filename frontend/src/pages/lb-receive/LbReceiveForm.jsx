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
import LbTransferService from "@/services/LbTransferService";
import LbReceiveService from "@/services/LbReceiveService";
import LabourInfoService from "@/services/LabourInfoService";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { sectorLabel } from "@/services/SectorService";

const BirdPermissionRegister = ({ type, setAllowedBirdTypes }) => {
  useEffect(() => {
    setAllowedBirdTypes((previousTypes) => {
      if (previousTypes.includes(type)) {
        return previousTypes;
      }

      return [...previousTypes, type];
    });
  }, [type, setAllowedBirdTypes]);

  return null;
};
const LbReceiveForm = () => {
  // Supplementary states
  const [totalTransferData, setTotalTransferData] = useState(null);
  const [feedtransfers, setFeedTransfers] = useState([]);
  const [feedtransfer, setFeedTransfer] = useState(null);

  const [allowedBirdTypes, setAllowedBirdTypes] = useState([]);

  const allowedBirdType = allowedBirdTypes.includes("all")
    ? "all"
    : allowedBirdTypes.includes("live") && allowedBirdTypes.includes("cull")
      ? "all"
      : allowedBirdTypes.includes("live")
        ? "live"
        : allowedBirdTypes.includes("cull")
          ? "cull"
          : "";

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
      trPcsQty: "",
      rQty: "",
      rPcsQty: "",
      deviationQty: "",
      deviationPcsQty: "",
      batchNo: "",
      note: "",
    },
  ]);

  console.log("feedReceiveList", feedReceiveList);

  const navigate = useNavigate();

  async function getSupplements() {
    if (!allowedBirdType) return;

    try {
      const transData = await new LbTransferService().getFeedTransferSecList(
        allowedBirdType,
      );
      const proData = await new ProductService().getApproveProList();
      //const secData = await new SectorService().getSecList();
      const secData = await new SectorService().getSectorFilterList();
      const secFData = await new SectorService().getSecList();
      const labData = await new LabourInfoService().getLabInfoList();

      const permittedTransferData = (transData || []).filter((transfer) => {
        const transferNo = String(transfer?.trId || "").toUpperCase();

        if (allowedBirdType === "live") {
          return transferNo.startsWith("LBT");
        }

        if (allowedBirdType === "cull") {
          return transferNo.startsWith("CBT");
        }

        return transferNo.startsWith("LBT") || transferNo.startsWith("CBT");
      });

      setTotalTransferData(permittedTransferData);

      console.log("transData", transData);

      const trans = permittedTransferData.map((etr) => ({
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
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  useEffect(() => {
    if (!allowedBirdType) return;

    setTransferId("");
    setFeedTransfer(null);
    setTransferFrom("");
    setRecStore("");
    setFeedTransfers([]);

    getSupplements();
  }, [allowedBirdType]);

  const hasPreviousUnreceivedTransfers = (selectedDate, selectedTransferId) => {
    // ✅ Convert ID to string safely
    const trId = String(selectedTransferId || "");

    // ✅ Rule only for LBT
    if (!trId.startsWith("LBT")) return false;

    return (totalTransferData || []).some((transfer) => {
      // ✅ Check only LBT transfers
      const previousId = String(transfer.trId || "");
      if (!previousId.startsWith("LBT")) return false;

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

    const hasInvalidQuantity = feedReceiveList.some((item) => {
      const trQty = Number(item.trQty) || 0;
      const trPcsQty = Number(item.trPcsQty) || 0;
      const rQty = Number(item.rQty) || 0;
      const rPcsQty = Number(item.rPcsQty) || 0;

      return (
        rQty < 0 ||
        rQty > trQty ||
        rPcsQty < 0 ||
        rPcsQty > trPcsQty ||
        !Number.isInteger(rPcsQty)
      );
    });

    if (hasInvalidQuantity) {
      toast.error(
        "Receive KG/PCS cannot exceed Transfer KG/PCS, and PCS must be a whole number.",
      );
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
        details: feedReceiveList.map((item) => ({
          productId: item.productId,
          trQty: Number(item.trQty) || 0,
          trPcsQty: Number(item.trPcsQty) || 0,
          rQty: Number(item.rQty) || 0,
          rPcsQty: Number(item.rPcsQty) || 0,
          deviationQty: Number(item.deviationQty) || 0,
          batchNo: item.batchNo || "",
          note: item.note || "",
        })),
      };

      //console.log('ReceiveList:', feedReceiveList);
      console.log("Payload:", payload);

      await new LbReceiveService().create(payload);
      const msg = "Lb Receive created!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/lb-receives");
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
      toast.error("Please select a valid Bird Transfer.");
      return;
    }

    try {
      const transfer = await new LbTransferService().getTransferById(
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
        return {
          productId: feedtransfer?.product?.id || "",
          trQty: feedtransfer?.qty || "",
          trPcsQty: feedtransfer?.pcsQty || "",
          note: feedtransfer?.note || "",
          rQty: feedtransfer?.qty || "",
          rPcsQty: feedtransfer?.pcsQty || "",
          deviationQty: "",
          deviationPcsQty: "",
          batchNo: "",
        };
      });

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
          const deviationQty = Math.max(0, trQty - rQty);

          updatedItem.deviationQty = deviationQty.toFixed(2);
        }

        if (name === "rPcsQty") {
          const rPcsQty = parseInt(value, 10) || 0;
          const trPcsQty = parseInt(item.trPcsQty, 10) || 0;

          updatedItem.rPcsQty = value === "" ? "" : String(rPcsQty);
          updatedItem.deviationPcsQty = String(Math.max(0, trPcsQty - rPcsQty));
        }

        return updatedItem;
      }
      return item;
    });

    setFeedReceiveList(newList);
  };

  // Calculate total quantity
  const totalQty = feedReceiveList.reduce((sum, item) => {
    return sum + (parseFloat(item.rQty) || 0);
  }, 0);

  const totalPcsQty = feedReceiveList.reduce((sum, item) => {
    return sum + (parseInt(item.rPcsQty, 10) || 0);
  }, 0);

  //Declined
  const handleDecline = () => {
    setShowPopup(true);
  };

  const confirmDecline = async () => {
    console.log("Declining Transfer with id:", transferId);

    try {
      // Calling service function to update status
      await new LbTransferService().updateDeclined(transferId, "declined");

      toast.success("Transfer declined successfully.");

      // Close popup and navigate
      setShowPopup(false);
      navigate("/lb-receives");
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
      <Renderer permissions={[permissions.lbReceive.all]}>
        <BirdPermissionRegister
          type="all"
          setAllowedBirdTypes={setAllowedBirdTypes}
        />
      </Renderer>

      <Renderer permissions={[permissions.lbReceive.live]}>
        <BirdPermissionRegister
          type="live"
          setAllowedBirdTypes={setAllowedBirdTypes}
        />
      </Renderer>

      <Renderer permissions={[permissions.lbReceive.cull]}>
        <BirdPermissionRegister
          type="cull"
          setAllowedBirdTypes={setAllowedBirdTypes}
        />
      </Renderer>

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
          <Link to="/lb-receives">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>
        <h4 className="">Create Bird Receive</h4>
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
                    <div>T Pcs Qty(Pcs)</div>
                    <div>R Qty(KG)</div>
                    <div>R Pcs Qty(Pcs)</div>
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
                        <p>
                          {item.trPcsQty ? `${item.trPcsQty} Pcs` : "0 Pcs"}
                        </p>
                      </div>
                      <div className="text-center text-sm">
                        <Textinput
                          placeholder="R Qty (KG)"
                          type="number"
                          step="0.01"
                          min="0"
                          max={item.trQty || undefined}
                          name="rQty"
                          register={() => {}}
                          value={item.rQty}
                          dataIndex={i}
                          onChange={(e) => handleFieldChange(e, i)}
                        />
                      </div>
                      <div>
                        <Textinput
                          placeholder="R Pcs Qty"
                          type="number"
                          step="1"
                          min="0"
                          max={item.trPcsQty || undefined}
                          name="rPcsQty"
                          register={() => {}}
                          value={item.rPcsQty}
                          dataIndex={i}
                          onChange={(e) => handleFieldChange(e, i)}
                        />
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
                    label="Total Receive Qty (KG)"
                    value={totalQty}
                    readOnly
                    className="text-sm font-bold"
                  />
                  <Textinput
                    label="Total Receive Qty (PCS)"
                    value={totalPcsQty}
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

export default LbReceiveForm;
