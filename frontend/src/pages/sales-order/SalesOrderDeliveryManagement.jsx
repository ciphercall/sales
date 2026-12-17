import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { createPortal } from "react-dom"; // Import createPortal
import Card from "@/components/ui/Card";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import {
  FaEdit,
  FaTrash,
  FaCheck,
  FaTimes,
  FaSpinner,
  FaExclamationTriangle,
} from "react-icons/fa";
import SalesOrderService from "@/services/SalesOrderService";
import OrderDeliveryService from "@/services/OrderDeliveryService";
import dayjs from "dayjs";

const DELIVERY_STATUS_PENDING = "pending";

const SalesOrderDeliveryManagement = () => {
  // -------------------- Global Form States --------------------
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliverToDealer, setDeliverToDealer] = useState(true);

  // Default values for receiver & address fields
  const [defaultReceiverName, setDefaultReceiverName] = useState("");
  const [defaultReceiverPhone, setDefaultReceiverPhone] = useState("");
  const [defaultBillingAddress, setDefaultBillingAddress] = useState("");
  const [defaultDeliveryAddress, setDefaultDeliveryAddress] = useState("");

  // Order-related details
  const [dealerName, setDealerName] = useState("");
  const [dealerCode, setDealerCode] = useState("");
  const [sectorName, setSectorName] = useState("");
  const [companyName, setCompanyName] = useState("");

  // -------------------- Order & Delivery Data --------------------
  const [orderOptions, setOrderOptions] = useState([]);
  const orderOptionsFetched = useRef(false);
  const [orderDetails, setOrderDetails] = useState(null);
  const [remainingQuantities, setRemainingQuantities] = useState({});

  // Delivery records array (Staging Area)
  const [deliveries, setDeliveries] = useState([]);

  // Toggle between adding all remaining vs selecting specific items.
  const [selectSpecificItemsMode, setSelectSpecificItemsMode] = useState(false);

  // For the Main Order Details table (used in selectSpecificItemsMode)
  const [rowSelections, setRowSelections] = useState({});
  const [qtySelections, setQtySelections] = useState({});
  const [allRowsSelected, setAllRowsSelected] = useState(false);

  // -------------------- Inline Editing States for Delivery Records --------------------
  const [editingRowIndex, setEditingRowIndex] = useState(null);
  const [editData, setEditData] = useState({});

  // -------------------- Loading & Error States --------------------
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // -------------------- Modal State --------------------
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalContent, setModalContent] = useState({
    title: "",
    message: "",
    onConfirm: null,
    onCancel: null,
  });

  // -------------------- Instantiate Services --------------------
  const salesOrderService = useMemo(() => new SalesOrderService(), []);
  const orderDeliveryService = useMemo(() => new OrderDeliveryService(), []);

  // -------------------- Modal Helper --------------------
  const openConfirmationModal = (
    title,
    message,
    onConfirm,
    onCancel = null,
  ) => {
    setModalContent({ title, message, onConfirm, onCancel });
    setIsModalOpen(true);
  };

  const handleModalConfirm = () => {
    if (modalContent.onConfirm) {
      modalContent.onConfirm();
    }
    setIsModalOpen(false);
  };

  const handleModalCancel = () => {
    if (modalContent.onCancel) {
      modalContent.onCancel();
    }
    setIsModalOpen(false);
  };

  // -------------------- Fetch Order Options --------------------
  const getOrderOptions = useCallback(async () => {
    if (orderOptionsFetched.current) return;
    setIsLoadingOrders(true);
    try {
      const orderData = await salesOrderService.getOrderList();
      const orders =
        orderData?.map((order) => ({
          label: `(${order.saleId}) (${order.dealer.dealerCode}) ${order.dealer.tradeName}-${order.dealer.phone}-${order.dealer.zoneName}`,
          value: order.id,
        })) || [];
      setOrderOptions(orders);
      orderOptionsFetched.current = true;
    } catch (err) {
      console.error("Failed to fetch order options:", err);
      toast.error("Failed to fetch order options");
    } finally {
      setIsLoadingOrders(false);
    }
  }, [salesOrderService]);

  useEffect(() => {
    getOrderOptions();
  }, [getOrderOptions]);

  // -------------------- Fetch Order Details --------------------
  const fetchOrderDetails = useCallback(
    async (orderId) => {
      setIsLoadingDetails(true);
      setOrderDetails(null);
      setDeliveries([]);
      resetDeliveryFormStates();
      try {
        const orderData = await salesOrderService.getOrderById(orderId);
        setOrderDetails(orderData);
        setCompanyName(orderData.company ? orderData.company.nameEn : "N/A");

        if (orderData.dealer) {
          const name = orderData.dealer.tradeName || "N/A";
          const code = orderData.dealer.dealerCode || "N/A";
          const phone = orderData.dealer.phone || "";
          setDealerName(name);
          setDealerCode(code);
          setDefaultReceiverName(name);
          setDefaultReceiverPhone(phone);
          if (deliverToDealer) {
            setReceiverName(name);
            setReceiverPhone(phone);
          }
        } else {
          setDealerName("N/A");
          setDealerCode("N/A");
          setDefaultReceiverName("");
          setDefaultReceiverPhone("");
          if (deliverToDealer) {
            setReceiverName("");
            setReceiverPhone("");
          }
        }

        setSectorName(orderData.sector ? orderData.sector.name : "N/A");

        const billAddr = orderData.billingAddress || "";
        const delAddr = orderData.deliveryAddress || billAddr;
        setDefaultBillingAddress(billAddr);
        setDefaultDeliveryAddress(delAddr);
        if (deliverToDealer) {
          setBillingAddress(billAddr);
          setDeliveryAddress(delAddr);
        }

        if (orderData.sales_details) {
          const initialRem = {};
          const initialQtySel = {};
          orderData.sales_details.forEach((item, idx) => {
            const qty = Number(item.qty);
            initialRem[idx] = qty;
            initialQtySel[idx] = qty;
          });
          setRemainingQuantities(initialRem);
          setQtySelections(initialQtySel);
        } else {
          setRemainingQuantities({});
          setQtySelections({});
        }
        setRowSelections({});
        setAllRowsSelected(false);
      } catch (error) {
        console.error("Failed to fetch order details:", error);
        toast.error("Failed to fetch order details.");
      } finally {
        setIsLoadingDetails(false);
      }
    },
    [salesOrderService, deliverToDealer],
  );

  // -------------------- Reset States --------------------
  const resetDeliveryFormStates = () => {
    setBillingAddress(defaultBillingAddress);
    setDeliveryAddress(defaultDeliveryAddress);
    setReceiverName(defaultReceiverName);
    setReceiverPhone(defaultReceiverPhone);
    setRemainingQuantities({});
    setQtySelections({});
    setRowSelections({});
    setAllRowsSelected(false);
    setEditingRowIndex(null);
    setEditData({});
  };

  const resetFullPage = () => {
    setSelectedOrder(null);
    setOrderDetails(null);
    setDeliveries([]);
    setDealerName("");
    setDealerCode("");
    setSectorName("");
    setCompanyName("");
    setDefaultBillingAddress("");
    setDefaultDeliveryAddress("");
    setDefaultReceiverName("");
    setDefaultReceiverPhone("");
    resetDeliveryFormStates();
    setDriverName("");
    setDriverPhone("");
    setVehicleNumber("");
    setVehicleType("");
    setDeliverToDealer(true);
    setSelectSpecificItemsMode(false);
  };

  // -------------------- Order Change Handler --------------------
  const handleOrderChange = (newValue) => {
    if (deliveries.length > 0) {
      openConfirmationModal(
        "Confirm Order Change",
        "Changing the order will discard all currently staged delivery records. Are you sure you want to continue?",
        () => {
          setSelectedOrder(newValue);
          if (newValue && newValue.value) {
            fetchOrderDetails(newValue.value);
          } else {
            resetFullPage();
          }
        },
      );
    } else {
      setSelectedOrder(newValue);
      if (newValue && newValue.value) {
        fetchOrderDetails(newValue.value);
      } else {
        resetFullPage();
      }
    }
  };

  // -------------------- Handle Deliver to Dealer Checkbox --------------------
  const handleDeliverToDealerChange = (e) => {
    const checked = e.target.checked;
    setDeliverToDealer(checked);
    if (checked) {
      setReceiverName(defaultReceiverName);
      setReceiverPhone(defaultReceiverPhone);
      setBillingAddress(defaultBillingAddress);
      setDeliveryAddress(defaultDeliveryAddress);
    } else {
      setReceiverName("");
      setReceiverPhone("");
      setBillingAddress("");
      setDeliveryAddress("");
    }
  };

  // -------------------- Compute Main Order Rows (Memoized) --------------------
  const mainOrderRows = useMemo(() => {
    if (!orderDetails || !orderDetails.sales_details) return [];

    return orderDetails.sales_details.map((item, idx) => {
      const originalQty = Number(item.qty);
      const deliveredQty = deliveries
        .filter((d) => d.itemIndex === idx)
        .reduce((sum, d) => sum + Number(d.qty), 0);
      const pendingQty =
        selectSpecificItemsMode && rowSelections[idx]
          ? Number(qtySelections[idx] || 0)
          : 0;
      const availableQty = originalQty - deliveredQty - pendingQty;

      return {
        sl: `P${idx + 1}`,
        productName: item.product.productName,
        unit: item.unit.name,
        remainingQty: Math.max(0, originalQty - deliveredQty),
        currentlyAvailableForSelection: Math.max(0, availableQty),
      };
    });
  }, [
    orderDetails,
    deliveries,
    rowSelections,
    qtySelections,
    selectSpecificItemsMode,
  ]);

  // -------------------- Add Delivery Record --------------------
  const addDelivery = () => {
    if (!orderDetails || !orderDetails.sales_details) {
      toast.warn("Please select an order first.");
      return;
    }
    if (!driverName || !driverPhone || !vehicleNumber || !vehicleType) {
      toast.warn("Please fill in all Driver and Vehicle details.");
      return;
    }
    if (
      !receiverName ||
      !receiverPhone ||
      !billingAddress ||
      !deliveryAddress
    ) {
      toast.warn("Please fill in all Receiver and Address details.");
      return;
    }

    let itemsToAdd = [];

    if (selectSpecificItemsMode) {
      if (!Object.values(rowSelections).some((sel) => sel)) {
        toast.error(
          "Please select at least one item or switch mode to 'Add All Remaining'.",
        );
        return;
      }
      orderDetails.sales_details.forEach((item, idx) => {
        if (rowSelections[idx]) {
          const qtyToDeliver = Number(qtySelections[idx] || 0);
          const maxAllowed =
            remainingQuantities[idx] !== undefined
              ? remainingQuantities[idx]
              : 0;

          if (qtyToDeliver > 0 && qtyToDeliver <= maxAllowed) {
            itemsToAdd.push({ item, idx, qtyToDeliver });
          } else if (qtyToDeliver > maxAllowed) {
            toast.warn(
              `Quantity for ${item.product.productName} exceeds remaining available (${maxAllowed}). Adjusting to max.`,
            );
            itemsToAdd.push({ item, idx, qtyToDeliver: maxAllowed });
            setQtySelections((prev) => ({ ...prev, [idx]: maxAllowed }));
          }
        }
      });
      if (itemsToAdd.length === 0) {
        toast.info("Selected items have zero quantity or exceed availability.");
        return;
      }
    } else {
      orderDetails.sales_details.forEach((item, idx) => {
        const qtyToDeliver =
          remainingQuantities[idx] !== undefined ? remainingQuantities[idx] : 0;
        if (qtyToDeliver > 0) {
          itemsToAdd.push({ item, idx, qtyToDeliver });
        }
      });
      if (itemsToAdd.length === 0) {
        toast.info("No remaining quantities available to add for any item.");
        return;
      }
    }

    let updatedDeliveries = [...deliveries];
    let itemsAddedCount = 0;

    itemsToAdd.forEach(({ item, idx, qtyToDeliver }) => {
      const existingIndex = updatedDeliveries.findIndex(
        (rec) =>
          rec.itemIndex === idx &&
          rec.receiverName === receiverName &&
          rec.driverName === driverName &&
          rec.vehicleNumber === vehicleNumber,
      );

      if (existingIndex >= 0) {
        const existingRecord = updatedDeliveries[existingIndex];
        const newQty = existingRecord.qty + qtyToDeliver;
        updatedDeliveries[existingIndex] = {
          ...existingRecord,
          qty: newQty,
          totalPrice: newQty * (Number(item.salePrice) || 0),
        };
      } else {
        updatedDeliveries.push({
          saleId: orderDetails.saleId,
          orderItemId: item.id,
          itemIndex: idx,
          product: { ...item.product, salePrice: item.salePrice },
          unit: item.unit,
          qty: qtyToDeliver,
          totalPrice: qtyToDeliver * (Number(item.salePrice) || 0),
          receiverName,
          receiverPhone,
          billingAddress,
          deliveryAddress,
          driverName,
          driverPhone,
          vehicleNumber,
          vehicleType,
        });
      }
      itemsAddedCount++;
    });

    setDeliveries(updatedDeliveries);
    toast.success(
      `${itemsAddedCount} item(s) added/updated in the delivery records.`,
    );

    if (selectSpecificItemsMode) {
      setRowSelections({});
      const newQtySel = { ...qtySelections };
      itemsToAdd.forEach(({ idx }) => {
        newQtySel[idx] = 0;
      });
      setQtySelections(newQtySel);
      setAllRowsSelected(false);
    }
  };

  // -------------------- Update Remaining Quantities (Based on Staged Deliveries) --------------------
  useEffect(() => {
    if (!orderDetails || !orderDetails.sales_details) return;
    const newRemaining = {};
    orderDetails.sales_details.forEach((item, idx) => {
      const originalQty = Number(item.qty);
      const deliveredSum = deliveries
        .filter((record) => record.itemIndex === idx)
        .reduce((sum, record) => sum + Number(record.qty), 0);
      newRemaining[idx] = Math.max(0, originalQty - deliveredSum);
    });
    setRemainingQuantities(newRemaining);
  }, [deliveries, orderDetails]);

  // -------------------- Delivery Records Editing --------------------
  const handleEdit = (deliveryRecordIndex) => {
    const record = deliveries[deliveryRecordIndex];
    setEditingRowIndex(deliveryRecordIndex);
    setEditData({ qty: record.qty });
  };

  const handleConfirmEdit = () => {
    if (editingRowIndex === null) return;
    const recordBeingEdited = deliveries[editingRowIndex];
    const editedQty = Number(editData.qty);
    const originalItemQty = Number(
      orderDetails.sales_details[recordBeingEdited.itemIndex].qty,
    );
    const qtyStagedExcludingCurrent = deliveries
      .filter(
        (rec, index) =>
          index !== editingRowIndex &&
          rec.itemIndex === recordBeingEdited.itemIndex,
      )
      .reduce((sum, rec) => sum + Number(rec.qty), 0);
    const maxAllowedQty = originalItemQty - qtyStagedExcludingCurrent;

    if (editedQty < 0) {
      toast.error("Quantity cannot be negative.");
      return;
    }
    let finalQty = editedQty;
    if (editedQty > maxAllowedQty) {
      toast.warn(
        `Quantity exceeds available (${maxAllowedQty}). Adjusting to maximum allowed.`,
      );
      finalQty = maxAllowedQty;
    }

    const updatedRecords = deliveries.map((record, index) => {
      if (index === editingRowIndex) {
        return {
          ...record,
          qty: finalQty,
          totalPrice: finalQty * (Number(record.product?.salePrice) || 0),
        };
      }
      return record;
    });
    setDeliveries(updatedRecords);
    setEditingRowIndex(null);
    setEditData({});
    toast.success("Record updated");
  };

  const handleDelete = (indexToDelete) => {
    const record = deliveries[indexToDelete];
    openConfirmationModal(
      "Confirm Delete",
      `Remove item "${record.product?.productName}" (Qty: ${record.qty}) from this delivery group?`,
      () => {
        setDeliveries((prev) => prev.filter((_, i) => i !== indexToDelete));
        toast.info("Delivery record removed");
        setEditingRowIndex(null);
        setEditData({});
      },
    );
  };

  const handleDeleteGroup = (receiverKey) => {
    openConfirmationModal(
      "Confirm Delete Group",
      `Remove all staged items for receiver "${receiverKey}"?`,
      () => {
        const newDeliveries = deliveries.filter(
          (r) =>
            (r.receiverName?.trim() ||
              dealerName?.trim() ||
              "Default Dealer") !== receiverKey,
        );
        setDeliveries(newDeliveries);
        toast.info(`Delivery group for ${receiverKey} removed.`);
        setEditingRowIndex(null);
        setEditData({});
      },
    );
  };

  const handleCancelEdit = () => {
    setEditingRowIndex(null);
    setEditData({});
  };

  const handleEditChange = (field, value) => {
    if (field === "qty") {
      const numValue = Number(value);
      if (isNaN(numValue) && value !== "") return;
      setEditData((prev) => ({
        ...prev,
        [field]: value === "" ? "" : Math.max(0, numValue),
      }));
    } else {
      setEditData((prev) => ({ ...prev, [field]: value || "" }));
    }
  };

  // -------------------- Submit Handler --------------------
  const handleSubmit = async () => {
    if (!deliveries || deliveries.length === 0) {
      toast.warn("No delivery records have been added yet.");
      return;
    }
    let finalDeliveries = [...deliveries];
    let incompleteItemsExist = false;
    if (orderDetails && orderDetails.sales_details) {
      incompleteItemsExist = orderDetails.sales_details.some((item, idx) => {
        const originalQty = Number(item.qty);
        const stagedTotalQty = finalDeliveries
          .filter((d) => d.itemIndex === idx)
          .reduce((sum, d) => sum + Number(d.qty), 0);
        return stagedTotalQty < originalQty;
      });
    }

    if (incompleteItemsExist) {
      openConfirmationModal(
        "Incomplete Delivery",
        "Some quantities remain unstaged. Automatically add the remaining quantities to the primary dealer and submit?",
        () => {
          allocateRemainingToDealerAndSubmit();
        },
        () => {
          toast.error(
            "Submission cancelled. Please stage all quantities or confirm allocation.",
          );
        },
      );
    } else {
      openConfirmationModal(
        "Confirm Submission",
        `You are about to submit ${finalDeliveries.length} delivery record(s). Proceed?`,
        () => {
          performSubmit(finalDeliveries);
        },
      );
    }
  };

  // Helper function to allocate remaining items and then submit
  const allocateRemainingToDealerAndSubmit = () => {
    let updatedDeliveries = [...deliveries];
    const dealerReceiverName = defaultReceiverName || dealerName || "Dealer";
    orderDetails.sales_details.forEach((item, idx) => {
      const originalQty = Number(item.qty);
      const stagedTotalQty = updatedDeliveries
        .filter((d) => d.itemIndex === idx)
        .reduce((sum, d) => sum + Number(d.qty), 0);
      const remainingQtyToAdd = originalQty - stagedTotalQty;
      if (remainingQtyToAdd > 0) {
        const existingIndex = updatedDeliveries.findIndex(
          (rec) =>
            rec.itemIndex === idx && rec.receiverName === dealerReceiverName,
        );
        if (existingIndex >= 0) {
          updatedDeliveries[existingIndex].qty += remainingQtyToAdd;
          updatedDeliveries[existingIndex].totalPrice =
            updatedDeliveries[existingIndex].qty *
            (Number(item.salePrice) || 0);
        } else {
          updatedDeliveries.push({
            saleId: orderDetails.saleId,
            orderItemId: item.id,
            itemIndex: idx,
            product: { ...item.product, salePrice: item.salePrice },
            unit: item.unit,
            qty: remainingQtyToAdd,
            totalPrice: remainingQtyToAdd * (Number(item.salePrice) || 0),
            receiverName: dealerReceiverName,
            receiverPhone: defaultReceiverPhone || "",
            billingAddress: defaultBillingAddress || "",
            deliveryAddress: defaultDeliveryAddress || "",
            driverName,
            driverPhone,
            vehicleNumber,
            vehicleType,
          });
        }
      }
    });
    setDeliveries(updatedDeliveries);
    toast.success("Remaining quantities allocated to dealer. Submitting...");
    performSubmit(updatedDeliveries);
  };

  // Helper function for the actual API call
  const performSubmit = async (payloadData) => {
    setIsSubmitting(true);
    const payload = payloadData.map((record) => ({
      saleId: record.saleId,
      productId: record.product?.id,
      qty: record.qty,
      dealerCode: dealerCode,
      driverName: record.driverName,
      driverPhone: record.driverPhone,
      vehicleNo: record.vehicleNumber,
      vehicleType: record.vehicleType,
      receiverName: record.receiverName,
      receiverPhone: record.receiverPhone,
      billingAddress: record.billingAddress,
      deliveryAddress: record.deliveryAddress,
      status: DELIVERY_STATUS_PENDING,
      orderItemId: record.orderItemId,
    }));
    console.log("Submitting Payload:", payload);
    try {
      const result = await orderDeliveryService.store(payload);
      console.log("Store result:", result);
      toast.success("Delivery records submitted successfully!");
      resetFullPage();
    } catch (err) {
      console.error("Error storing delivery records:", err);
      toast.error(`Submission failed: ${err.message || "Unknown error"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // -------------------- Render Grouped Deliveries --------------------
  const groupedDeliveries = useMemo(() => {
    return deliveries.reduce((acc, record, index) => {
      const key =
        record.receiverName?.trim() || dealerName?.trim() || "Default Dealer";
      if (!acc[key]) {
        acc[key] = {
          receiverInfo: {
            name: record.receiverName,
            phone: record.receiverPhone,
            billing: record.billingAddress,
            shipping: record.deliveryAddress,
          },
          driverInfo: { name: record.driverName, phone: record.driverPhone },
          transportInfo: {
            number: record.vehicleNumber,
            type: record.vehicleType,
          },
          records: [],
        };
      }
      acc[key].records.push({ ...record, originalIndex: index });
      return acc;
    }, {});
  }, [deliveries, dealerName]);

  // -------------------- Render --------------------
  return (
    <div className="space-y-6 p-4 md:p-6">
      {" "}
      {/* Main container */}
      {/* Page Title */}
      <h4 className="text-xl font-semibold text-slate-700 dark:text-slate-200">
        Sales Order Delivery Management
      </h4>
      {/* Card 1: Order Selection */}
      <Card title="1. Select Sales Order" className="shrink-0">
        <div className="grid grid-cols-1 items-start gap-6 p-6 lg:grid-cols-2">
          {/* Order Selector */}
          <div className="space-y-2">
            <label className="form-label">Choose Order</label>
            <ReactSelect
              className="react-select-container"
              classNamePrefix="react-select"
              options={orderOptions}
              value={selectedOrder}
              onChange={handleOrderChange}
              placeholder={
                isLoadingOrders
                  ? "Loading orders..."
                  : "Search by Sale ID, Dealer Code, Name..."
              }
              isLoading={isLoadingOrders}
              isDisabled={isLoadingOrders || isLoadingDetails}
              isClearable
            />
          </div>
          {/* Order Details Box */}
          {isLoadingDetails ? (
            <div className="flex h-full items-center justify-center rounded-md border border-slate-200 bg-slate-50 p-6 dark:border-slate-700 dark:bg-slate-800">
              <FaSpinner className="animate-spin text-xl text-slate-500" />{" "}
              <span className="ml-2 text-slate-500">
                Loading Order Details...
              </span>
            </div>
          ) : orderDetails ? (
            <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-800">
              <p>
                <strong>Company:</strong> {companyName}
              </p>
              <p>
                <strong>Dealer:</strong> {dealerName}{" "}
                <span className="text-slate-500">(Code: {dealerCode})</span>
              </p>
              <p>
                <strong>Sector:</strong> {sectorName}
              </p>
              <p>
                <strong>Order Date:</strong>{" "}
                {dayjs(orderDetails.saleDate).format("DD-MMM-YYYY")}
              </p>
            </div>
          ) : selectedOrder ? (
            <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-slate-500 dark:border-slate-600 dark:bg-slate-800">
              Select an order to see details.
            </div>
          ) : null}
        </div>
      </Card>
      {/* Card 2: Delivery Details */}
      {orderDetails && (
        <Card title="2. Delivery & Transport Details" className="shrink-0">
          <div className="space-y-6 p-6">
            {/* Receiver & Address */}
            <div className="space-y-4">
              <h6 className="text-base font-medium text-slate-600 dark:text-slate-300">
                Receiver Information
              </h6>
              <label className="flex cursor-pointer items-center space-x-2">
                <input
                  type="checkbox"
                  checked={deliverToDealer}
                  onChange={handleDeliverToDealerChange}
                  className="form-checkbox rounded text-primary-600"
                  disabled={isLoadingDetails}
                />
                <span>Deliver directly to Dealer (uses Dealer info)</span>
              </label>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Textinput
                  label="Receiver's Name *"
                  type="text"
                  placeholder="Enter Receiver's Name"
                  value={receiverName || ""}
                  onChange={(e) => setReceiverName(e.target.value)}
                  disabled={deliverToDealer || isLoadingDetails}
                  isReadonly={deliverToDealer}
                />
                <Textinput
                  label="Receiver's Phone *"
                  type="text"
                  placeholder="Enter Receiver's Phone"
                  value={receiverPhone || ""}
                  onChange={(e) => setReceiverPhone(e.target.value)}
                  disabled={deliverToDealer || isLoadingDetails}
                  isReadonly={deliverToDealer}
                />
                <Textinput
                  label="Billing Address *"
                  type="textarea"
                  placeholder="Enter Billing Address"
                  value={billingAddress || ""}
                  onChange={(e) => setBillingAddress(e.target.value)}
                  disabled={deliverToDealer || isLoadingDetails}
                  isReadonly={deliverToDealer}
                />
                <Textinput
                  label="Delivery Address *"
                  type="textarea"
                  placeholder="Enter Delivery Address"
                  value={deliveryAddress || ""}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  disabled={isLoadingDetails || deliverToDealer}
                  isReadonly={deliverToDealer}
                />
              </div>
            </div>
            {/* Driver & Vehicle */}
            <div className="space-y-4">
              <h6 className="text-base font-medium text-slate-600 dark:text-slate-300">
                Driver & Vehicle Information
              </h6>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Textinput
                  label="Driver's Name *"
                  type="text"
                  placeholder="Enter Driver's Name"
                  value={driverName || ""}
                  onChange={(e) => setDriverName(e.target.value)}
                  disabled={isLoadingDetails}
                />
                <Textinput
                  label="Driver's Phone *"
                  type="text"
                  placeholder="Enter Driver's Phone"
                  value={driverPhone || ""}
                  onChange={(e) => setDriverPhone(e.target.value)}
                  disabled={isLoadingDetails}
                />
                <Textinput
                  label="Vehicle Number *"
                  type="text"
                  placeholder="Enter Vehicle Number"
                  value={vehicleNumber || ""}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  disabled={isLoadingDetails}
                />
                <Textinput
                  label="Vehicle Type *"
                  type="text"
                  placeholder="e.g., Truck, Van"
                  value={vehicleType || ""}
                  onChange={(e) => setVehicleType(e.target.value)}
                  disabled={isLoadingDetails}
                />
              </div>
            </div>
          </div>
        </Card>
      )}
      {/* Card 3: Stage Items */}
      {orderDetails && (
        <Card title="3. Stage Items for Delivery" className="shrink-0">
          <div className="space-y-6 p-6">
            <h6 className="mb-4 text-base font-medium text-slate-600 dark:text-slate-300">
              Available Order Items (
              {selectSpecificItemsMode
                ? "Select items and quantities"
                : "All remaining items will be added"}
              )
            </h6>
            {/* Main Order Items Table */}
            {mainOrderRows && mainOrderRows.length > 0 ? (
              <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-700">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                  <thead className="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      {selectSpecificItemsMode && (
                        <>
                          <th
                            scope="col"
                            className="w-12 px-3 py-3 text-center text-xs font-medium uppercase tracking-wider text-slate-500"
                          >
                            <input
                              type="checkbox"
                              className="form-checkbox rounded text-primary-600"
                              checked={allRowsSelected}
                              disabled={
                                isLoadingDetails ||
                                mainOrderRows.every((r) => r.remainingQty <= 0)
                              }
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setAllRowsSelected(checked);
                                const newSelections = {};
                                const newQtySel = { ...qtySelections };
                                mainOrderRows.forEach((_, idx) => {
                                  if (remainingQuantities[idx] > 0) {
                                    newSelections[idx] = checked;
                                    if (checked) {
                                      newQtySel[idx] = remainingQuantities[idx];
                                    } else {
                                      newQtySel[idx] = 0;
                                    }
                                  }
                                });
                                setRowSelections(newSelections);
                                setQtySelections(newQtySel);
                              }}
                            />
                          </th>
                          <th
                            scope="col"
                            className="w-40 px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                          >
                            Select Qty
                          </th>
                        </>
                      )}
                      <th
                        scope="col"
                        className="w-16 px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                      >
                        Sl
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                      >
                        Product Name
                      </th>
                      <th
                        scope="col"
                        className="w-20 px-3 py-3 text-center text-xs font-medium uppercase tracking-wider text-slate-500"
                      >
                        Unit
                      </th>
                      <th
                        scope="col"
                        className="w-28 px-3 py-3 text-center text-xs font-medium uppercase tracking-wider text-slate-500"
                      >
                        Remaining Qty
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900">
                    {mainOrderRows.map((row, idx) => {
                      const maxQtyForItem =
                        remainingQuantities[idx] !== undefined
                          ? remainingQuantities[idx]
                          : 0;
                      const isRowSelected = rowSelections[idx] || false;
                      const currentSelectedQty =
                        qtySelections[idx] !== undefined
                          ? qtySelections[idx]
                          : "";
                      const isDisabledBasedOnQty = maxQtyForItem <= 0;
                      return (
                        <tr
                          key={idx}
                          className={`${isDisabledBasedOnQty ? "bg-slate-50 opacity-50 dark:bg-slate-800" : ""} ${isRowSelected ? "bg-primary-50 dark:bg-primary-900/10" : ""}`}
                        >
                          {selectSpecificItemsMode && (
                            <>
                              <td className="whitespace-nowrap px-3 py-3 text-center">
                                <input
                                  type="checkbox"
                                  className="form-checkbox rounded text-primary-600"
                                  checked={isRowSelected}
                                  disabled={
                                    isDisabledBasedOnQty || isLoadingDetails
                                  }
                                  onChange={(e) => {
                                    const isChecking = e.target.checked;
                                    setRowSelections((prev) => ({
                                      ...prev,
                                      [idx]: isChecking,
                                    }));
                                    setQtySelections((prev) => ({
                                      ...prev,
                                      [idx]: isChecking ? maxQtyForItem : 0,
                                    }));
                                    if (!isChecking) setAllRowsSelected(false);
                                    else {
                                      const allSelectedCheck =
                                        mainOrderRows.every(
                                          (r, i) =>
                                            i === idx ||
                                            rowSelections[i] ||
                                            remainingQuantities[i] <= 0,
                                        );
                                      if (allSelectedCheck)
                                        setAllRowsSelected(true);
                                    }
                                  }}
                                />
                              </td>
                              <td className="whitespace-nowrap px-3 py-3">
                                <input
                                  type="number"
                                  value={
                                    isRowSelected ? currentSelectedQty : ""
                                  }
                                  disabled={
                                    !isRowSelected ||
                                    isDisabledBasedOnQty ||
                                    isLoadingDetails
                                  }
                                  onChange={(e) => {
                                    let value =
                                      e.target.value === ""
                                        ? ""
                                        : Number(e.target.value);
                                    if (value !== "") {
                                      if (value < 0) value = 0;
                                      if (value > maxQtyForItem) {
                                        value = maxQtyForItem;
                                        toast.info(
                                          `Max remaining quantity is ${maxQtyForItem}`,
                                        );
                                      }
                                    }
                                    setQtySelections((prev) => ({
                                      ...prev,
                                      [idx]: value,
                                    }));
                                  }}
                                  min="0"
                                  max={maxQtyForItem}
                                  className={`form-input w-24 py-1 text-sm ${!isRowSelected ? "cursor-not-allowed bg-slate-100 dark:bg-slate-700" : ""}`}
                                  placeholder={
                                    isRowSelected ? "Enter Qty" : "-"
                                  }
                                />
                              </td>
                            </>
                          )}
                          <td className="whitespace-nowrap px-3 py-3 text-sm text-slate-500">
                            {row.sl}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-sm font-medium text-slate-900 dark:text-slate-200">
                            {row.productName}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-center text-sm text-slate-500">
                            {row.unit}
                          </td>
                          <td
                            className={`whitespace-nowrap px-3 py-3 text-center text-sm font-medium ${maxQtyForItem > 0 ? "text-green-600" : "text-red-500"}`}
                          >
                            {maxQtyForItem}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="py-4 text-center text-slate-500">
                No order items available or order not loaded.
              </p>
            )}
            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-4 pt-4">
              <Button
                className="btn-secondary btn-sm"
                onClick={() => setSelectSpecificItemsMode((prev) => !prev)}
                disabled={isLoadingDetails}
              >
                {selectSpecificItemsMode
                  ? "Switch to Add All Remaining"
                  : "Switch to Select Specific Items"}
              </Button>
              <Button
                className="btn-primary btn-sm"
                onClick={addDelivery}
                disabled={
                  isLoadingDetails ||
                  (selectSpecificItemsMode &&
                    !Object.values(rowSelections).some(Boolean)) ||
                  (!selectSpecificItemsMode &&
                    mainOrderRows.every((r) => r.remainingQty <= 0))
                }
                text={
                  selectSpecificItemsMode
                    ? "Add Selected Items to Delivery"
                    : "Add All Remaining Items to Delivery"
                }
              />
            </div>
          </div>
        </Card>
      )}
      {/* Staged Delivery Records Card */}
      {deliveries.length > 0 && (
        <Card title="4. Staged Delivery Records" className="shrink-0">
          <div className="space-y-6 p-6">
            {Object.entries(groupedDeliveries).map(
              ([receiverKey, groupData], groupIndex) => (
                <div
                  key={`group-${groupIndex}`}
                  className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
                >
                  {/* Group Header */}
                  <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 p-3 dark:border-slate-700 dark:bg-slate-800">
                    <h6 className="font-semibold text-slate-700 dark:text-slate-200">
                      Delivery For: {receiverKey}
                    </h6>
                    <Button
                      className="btn-danger btn-sm"
                      onClick={() => handleDeleteGroup(receiverKey)}
                      disabled={isSubmitting || editingRowIndex !== null}
                      icon={FaTrash}
                      text="Delete Group"
                    />
                  </div>

                  {/* Group Table */}
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                      <thead className="bg-slate-50 dark:bg-slate-700/50">
                        <tr>
                          <th
                            scope="col"
                            className="w-16 px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                          >
                            Sl
                          </th>
                          <th
                            scope="col"
                            className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                          >
                            Product
                          </th>
                          <th
                            scope="col"
                            className="w-24 px-3 py-2 text-center text-xs font-medium uppercase tracking-wider text-slate-500"
                          >
                            Qty
                          </th>
                          <th
                            scope="col"
                            className="w-28 px-3 py-2 text-center text-xs font-medium uppercase tracking-wider text-slate-500"
                          >
                            Action
                          </th>
                          {/* === ADDED DEALER HEADER === */}
                          <th
                            scope="col"
                            className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                          >
                            Dealer Details
                          </th>
                          {/* ============================ */}
                          <th
                            scope="col"
                            className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                          >
                            Receiver Details
                          </th>
                          <th
                            scope="col"
                            className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                          >
                            Driver Details
                          </th>
                          <th
                            scope="col"
                            className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                          >
                            Transport Details
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900">
                        {groupData.records.map((record, recordIndex) => {
                          const isEditing =
                            editingRowIndex === record.originalIndex;
                          const originalItemQty = Number(
                            orderDetails?.sales_details[record.itemIndex]
                              ?.qty || 0,
                          );
                          const qtyStagedExcludingCurrent = deliveries
                            .filter(
                              (r, i) =>
                                i !== record.originalIndex &&
                                r.itemIndex === record.itemIndex,
                            )
                            .reduce((sum, r) => sum + Number(r.qty), 0);
                          const maxEditableQty =
                            originalItemQty - qtyStagedExcludingCurrent;

                          return (
                            <tr
                              key={`delivery-${record.originalIndex}`}
                              className={`${isEditing ? "bg-yellow-50 dark:bg-yellow-900/10" : ""}`}
                            >
                              {/* Item Specific Columns */}
                              <td className="whitespace-nowrap px-3 py-2 text-sm text-slate-500">{`P${record.itemIndex + 1}`}</td>
                              <td className="whitespace-nowrap px-3 py-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                                {record.product?.productName}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-center text-sm">
                                {isEditing ? (
                                  /* ... Edit Input ... */ <input
                                    type="number"
                                    value={
                                      editData.qty !== undefined
                                        ? editData.qty
                                        : ""
                                    }
                                    onChange={(e) =>
                                      handleEditChange("qty", e.target.value)
                                    }
                                    className="form-input w-20 py-1 text-center text-sm"
                                    min="0"
                                    max={maxEditableQty}
                                    autoFocus
                                  />
                                ) : (
                                  record.qty
                                )}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 text-center text-sm">
                                {isEditing ? (
                                  /* ... Edit Actions ... */ <div className="flex items-center justify-center space-x-2">
                                    <Button
                                      className="btn-success btn-sm p-1"
                                      onClick={handleConfirmEdit}
                                      tooltip="Confirm Edit"
                                      disabled={
                                        editData.qty === "" ||
                                        Number(editData.qty) > maxEditableQty ||
                                        Number(editData.qty) < 0
                                      }
                                    >
                                      <FaCheck size={12} />
                                    </Button>
                                    <Button
                                      className="btn-secondary btn-sm p-1"
                                      onClick={handleCancelEdit}
                                      tooltip="Cancel Edit"
                                    >
                                      <FaTimes size={12} />
                                    </Button>
                                  </div>
                                ) : (
                                  /* ... Default Actions ... */ <div className="flex items-center justify-center space-x-2">
                                    <Button
                                      className="btn-warning btn-sm p-1"
                                      onClick={() =>
                                        handleEdit(record.originalIndex)
                                      }
                                      tooltip="Edit Quantity"
                                      disabled={
                                        editingRowIndex !== null || isSubmitting
                                      }
                                    >
                                      <FaEdit size={12} />
                                    </Button>
                                    <Button
                                      className="btn-danger btn-sm p-1"
                                      onClick={() =>
                                        handleDelete(record.originalIndex)
                                      }
                                      tooltip="Delete Item"
                                      disabled={
                                        editingRowIndex !== null || isSubmitting
                                      }
                                    >
                                      <FaTrash size={12} />
                                    </Button>
                                  </div>
                                )}
                              </td>

                              {/* Common Details - Render only for the first row in the group using rowSpan */}
                              {recordIndex === 0 && (
                                <>
                                  {/* === ADDED DEALER CELL === */}
                                  <td
                                    className="px-3 py-2 align-top text-sm text-slate-600 dark:text-slate-400"
                                    rowSpan={groupData.records.length}
                                  >
                                    <div className="max-w-xs space-y-1">
                                      {" "}
                                      {/* Consistent styling */}
                                      <p>
                                        <strong>{dealerName}</strong>
                                      </p>
                                      <p className="text-xs">
                                        (Code: {dealerCode})
                                      </p>
                                    </div>
                                  </td>
                                  {/* ========================== */}
                                  <td
                                    className="px-3 py-2 align-top text-sm text-slate-600 dark:text-slate-400"
                                    rowSpan={groupData.records.length}
                                  >
                                    <div className="max-w-xs space-y-1">
                                      <p>
                                        <strong>
                                          {groupData.receiverInfo.name}
                                        </strong>
                                      </p>
                                      <p className="text-xs">
                                        {groupData.receiverInfo.phone}
                                      </p>
                                      <p className="mt-1 break-words text-xs">
                                        <strong>Bill:</strong>{" "}
                                        {groupData.receiverInfo.billing}
                                      </p>
                                      <p className="break-words text-xs">
                                        <strong>Ship:</strong>{" "}
                                        {groupData.receiverInfo.shipping}
                                      </p>
                                    </div>
                                  </td>
                                  <td
                                    className="px-3 py-2 align-top text-sm text-slate-600 dark:text-slate-400"
                                    rowSpan={groupData.records.length}
                                  >
                                    <div className="space-y-1">
                                      <p>
                                        <strong>
                                          {groupData.driverInfo.name}
                                        </strong>
                                      </p>
                                      <p className="text-xs">
                                        {groupData.driverInfo.phone}
                                      </p>
                                    </div>
                                  </td>
                                  <td
                                    className="px-3 py-2 align-top text-sm text-slate-600 dark:text-slate-400"
                                    rowSpan={groupData.records.length}
                                  >
                                    <div className="space-y-1">
                                      <p>
                                        <strong>
                                          {groupData.transportInfo.number}
                                        </strong>
                                      </p>
                                      <p className="text-xs">
                                        ({groupData.transportInfo.type})
                                      </p>
                                    </div>
                                  </td>
                                </>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ),
            )}
          </div>
        </Card>
      )}
      {/* Final Submit Button */}
      {deliveries.length > 0 && (
        <div className="flex justify-end pt-6">
          <Button
            className="btn-success btn-lg"
            onClick={handleSubmit}
            disabled={isSubmitting || editingRowIndex !== null}
            isLoading={isSubmitting}
          >
            {isSubmitting
              ? "Submitting..."
              : "Confirm and Submit All Staged Deliveries"}
          </Button>
        </div>
      )}
      {/* --- MODAL SECTION USING PORTAL --- */}
      {isModalOpen &&
        createPortal(
          <div
            className="bg-black fixed inset-0 z-[999] flex items-center justify-center bg-opacity-60 p-4 backdrop-blur-sm transition-opacity duration-300 ease-out"
            aria-labelledby="modal-title"
            role="dialog"
            aria-modal="true"
          >
            {/* Modal panel */}
            <div className="animate-modal-scale-in mx-auto max-h-[90vh] w-full max-w-md scale-95 transform overflow-y-auto rounded-lg bg-white p-6 opacity-0 shadow-xl transition-all duration-300 ease-out dark:bg-slate-800">
              {/* Sticky Modal Header */}
              <div className="sticky top-0 z-10 -mx-6 -mt-6 mb-4 flex items-start justify-between rounded-t-lg border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-700 dark:bg-slate-800">
                <h3
                  className="flex items-center text-lg font-semibold text-slate-800 dark:text-slate-100"
                  id="modal-title"
                >
                  <FaExclamationTriangle
                    className="mr-2 flex-shrink-0 text-warning-500"
                    size={20}
                  />
                  <span className="flex-1">
                    {modalContent.title || "Confirm Action"}
                  </span>
                </h3>
                <button
                  onClick={handleModalCancel}
                  className="ml-3 flex-shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  aria-label="Close modal"
                >
                  <FaTimes size={18} />
                </button>
              </div>
              {/* Modal Body */}
              <div className="pb-6 pt-2">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {modalContent.message || "Are you sure you want to proceed?"}
                </p>
              </div>
              {/* Sticky Modal Footer */}
              <div className="sticky bottom-0 z-10 -mx-6 -mb-6 flex justify-end space-x-3 rounded-b-lg border-t border-slate-200 bg-white px-6 pb-6 pt-4 dark:border-slate-700 dark:bg-slate-800">
                <Button className="btn-secondary" onClick={handleModalCancel}>
                  Cancel
                </Button>
                <Button className="btn-primary" onClick={handleModalConfirm}>
                  Confirm
                </Button>
              </div>
            </div>
            {/* Animation styles */}
            <style>{`
                         @keyframes modal-scale-in { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
                         .animate-modal-scale-in { animation: modal-scale-in 0.2s ease-out forwards; }
                         .overflow-y-auto::-webkit-scrollbar { width: 6px; }
                         .overflow-y-auto::-webkit-scrollbar-track { background: transparent; }
                         .overflow-y-auto::-webkit-scrollbar-thumb { background-color: rgba(156, 163, 175, 0.5); border-radius: 3px; }
                         .dark .overflow-y-auto::-webkit-scrollbar-thumb { background-color: rgba(100, 116, 139, 0.5); }
                     `}</style>
          </div>,
          document.body, // Target node for portal
        )}
      {/* --- PORTAL ENDS --- */}
    </div> // End of main component container
  );
};

export default SalesOrderDeliveryManagement;
