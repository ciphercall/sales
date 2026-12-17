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

import { Link, useNavigate } from "react-router-dom";
// Services
import ProductService from "@/services/ProductService";
import UnitService from "@/services/UnitService";
import DealerService from "@/services/DealerService";
import ChicksSaleService from "@/services/ChicksSaleService";
import ChicksZoneService from "@/services/ChicksZoneService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import ChicksBookingService from "@/services/ChicksBookingService";
import EmployeeService from "@/services/EmployeeService";
import ChicksSalesReturnService from "@/services/ChicksSalesReturnService";

// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

const ChicksSalesReturnForm = () => {
  // Supplementary states
  const [saleOrders, setSaleOrders] = useState([]);
  const [saleOrder, setSaleOrder] = useState(null);
  const [dealers, setDealers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [czones, setCZones] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [employees, setEmployees] = useState([]);
  //const [employee, setEmployee] = useState(null);

  //saleReturnDetails
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);
  const [units, setUnits] = useState([]);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Form States
  const [saleId, setSaleId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [cZoneId, setCZoneId] = useState("");
  const [salesPointId, setSalesPointId] = useState("");
  const [returnBy, setReturnBy] = useState("");
  const [returnType, setReturnType] = useState("");
  const [reasonSummary, setReasonSummary] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [returnDate, setReturnDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [totalReturnQty, setTotalReturnQty] = useState("");
  const [totalReturnAmount, setTotalReturnAmount] = useState("");
  const [detectionAmount, setDetectionAmount] = useState("");
  const [remarks, setRemarks] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const [returnList, setReturnList] = useState([
    {
      productId: "",
      unitId: "",
      batchNo: "",
      salePrice: "",
      sQty: "",
      rQty: "",
      unitPrice: "",
      remarks: "",
    },
  ]);
  console.log("returnList", returnList);

  const navigate = useNavigate();

  useEffect(() => {
    let totalQty = 0;
    let totalDetection = 0;
    let totalAmount = 0;

    returnList.forEach((item) => {
      const rQty = parseFloat(item.rQty) || 0;
      const salePrice = parseFloat(item.salePrice) || 0;
      const unitPrice = parseFloat(item.unitPrice) || 0;

      totalQty += rQty;
      totalDetection += rQty * unitPrice;
      totalAmount += rQty * salePrice;
    });

    setTotalReturnQty(Math.round(totalQty));
    setDetectionAmount(Math.round(totalDetection));
    setTotalReturnAmount(Math.round(totalAmount));
  }, [returnList]);

  async function getSupplements() {
    try {
      const secData = await new SectorService().getSectorTypeFilterList();
      //const orderData = await new ChicksSaleService().getChicksOrderList();
      const orderData = await new ChicksSaleService().getCReOrderList();
      const bookData = await new ChicksBookingService().getChicksBookList();
      const dealData = await new DealerService().getFeedDealList();
      const cZoneData = await new ChicksZoneService().getAll();
      const proData = await new ProductService().getApproveProList();

      const empData = await new EmployeeService().withoutProductionFarm();

      const secs = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      // const orders = orderData?.map((sr) => ({
      //   label: `(${sr?.chicksId}-${sr?.invoiceDate}) (${sr?.dealer?.dealerCode}) ${sr?.dealer?.tradeName}-${sr?.dealer?.phone}-${sr?.dealer?.zoneName} `,
      //   value: sr?.id,
      // }));

      const orders = orderData?.map((sr) => ({
        value: sr?.id,
        label: sr?.hasApprovedReturn
          ? `❌ (Approved Return) (${sr?.chicksId}-${sr?.invoiceDate}) ${sr?.dealer?.tradeName}(${sr?.dealer?.dealerCode})-${sr?.dealer?.phone}-${sr?.dealer?.zoneName}`
          : `(${sr?.chicksId}-${sr?.invoiceDate}) ${sr?.dealer?.tradeName}(${sr?.dealer?.dealerCode})-${sr?.dealer?.phone}-${sr?.dealer?.zoneName}`,
        isDisabled: sr?.hasApprovedReturn,
        customColor: sr?.hasApprovedReturn ? "red" : "black",
      }));

      const cbooks = bookData?.map((cbok) => ({
        label: `(${cbok?.cBookingId}) (${cbok?.dealer?.dealerCode}) ${cbok?.dealer?.tradeName}-${cbok?.dealer?.zoneName} `,
        value: cbok?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const czns = cZoneData?.map((czn) => ({
        label: czn?.zoneName,
        value: czn?.id,
      }));

      const optProducts = proData?.map((item, i) => ({
        //label: item?.productName,
        label: item?.shortName,
        value: item?.id || i,
        cateId: item?.category?.id,
      }));

      const filteredEmp = empData?.filter(
        (emp) => emp?.departmentName === "Sales & Marketing",
      );

      const emps = filteredEmp?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.id,
        //value: emp?.employeeId,
      }));

      setSectors(secs);
      setSaleOrders(orders);
      setBookings(cbooks);
      setDealers(deals);
      setCZones(czns);
      setProducts(optProducts);
      setEmployees(emps);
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

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      const payload = {
        saleId,
        dealerId,
        bookingId,
        cZoneId,
        salesPointId,
        returnBy,
        returnType,
        reasonSummary,
        totalReturnQty,
        totalReturnAmount,
        detectionAmount,
        invoiceDate: dayjs(invoiceDate).format("YYYY-MM-DD"),
        returnDate,
        remarks,
        sales_return_details: returnList?.filter(
          (item) => item?.rQty && item.salePrice,
        ),
      };

      //console.log('return List:', returnList);
      //console.log('Payload:', payload);

      await new ChicksSalesReturnService().create(payload);
      const msg = "Chicks Sales Return created!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/chicks-sales-returns");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Something went wrong!",
      );
      console.log(err);
    }
    setLoading(false);
  }

  //order data save to get return page
  const handleOrderSelect = async (e) => {
    const selectedSaleId = e.target.value;
    setSaleId(selectedSaleId);

    if (!selectedSaleId) {
      toast.error("Please select a valid Sales Order.");
      return;
    }

    try {
      const sale = await new ChicksSaleService().getChicksOrderById(
        selectedSaleId,
      );
      console.log("Order Data:", sale);

      setDealerId(sale.dealer?.id || "");
      setSalesPointId(sale.sector?.id || "");
      setBookingId(sale.booking?.id || "");
      setCZoneId(sale.cZone?.id || "");
      setInvoiceDate(sale?.invoiceDate);

      // if (employees.length > 0) {
      //   const matchedEmployee = employees.find(
      //     (emp) => String(emp.value) === String(sale?.returnBy),
      //   );
      //   setEmployee(matchedEmployee || null);
      // }

      const detailOrderList = sale?.chicks_details?.map((orderreturn) => ({
        ...orderreturn,
        productId: orderreturn?.product?.id || "",
        unitId: orderreturn?.unit?.id || "",
        unitName: orderreturn?.unit?.name || "",
        batchNo: orderreturn?.batchNo || "",
        salePrice: orderreturn?.salePrice || "",
        sQty: orderreturn?.saleQty || "",
        dQty: orderreturn?.dQty || "",
        rQty: "", // Empty return quantity
        unitPrice: "", // Optional, user may input
        remarks: "", // Optional
      }));

      setReturnList(detailOrderList || []);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Failed to load order!",
      );
      console.error(err);
    }
  };

  //with validation
  // const handleFieldChange = (e, index) => {
  //   const { name, value } = e.target;
  //   const newList = returnList.map((item, i) => {
  //     if (i === index) {
  //       if (name === "rQty" && parseFloat(value) > parseFloat(item.sQty)) {
  //         toast.error("Return quantity cannot be greater than sold quantity!");
  //         return { ...item, [name]: item.sQty }; // Keep rQty as qty if exceeded
  //       }
  //       return { ...item, [name]: value };
  //     }
  //     return item;
  //   });
  //   setReturnList(newList);
  // };

  //with validation + auto rBoxQty calculation
  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;
    const newList = returnList.map((item, i) => {
      if (i === index) {
        let updatedItem = { ...item, [name]: value };

        // validation: rQty cannot exceed sQty
        if (name === "rQty" && parseFloat(value) > parseFloat(item.sQty)) {
          toast.error("Return quantity cannot be greater than sold quantity!");
          updatedItem.rQty = item.sQty;
        }

        // auto-calculate rBoxQty when rQty changes
        if (name === "rQty") {
          const sizeOrWeight = item?.product?.sizeOrWeight || 0;
          updatedItem.rBoxQty =
            sizeOrWeight > 0
              ? (parseFloat(updatedItem.rQty) || 0) / sizeOrWeight
              : 0;
        }

        return updatedItem;
      }
      return item;
    });
    setReturnList(newList);
  };

  return (
    <form
      className="text-base text-slate-600 dark:text-slate-300"
      onSubmit={handleCreate}
    >
      <div className="flex justify-end">
        <Link to="/chicks-sales-returns">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      <h4 className="">Create Chicks Sales Return</h4>
      <div className="my-4 grid grid-cols-6 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400">
        <div className="">
          <label className="form-label">Select Order ID</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            placeholder="Select O ID"
            options={saleOrders}
            value={saleOrders.find((item) => item.value === saleId) || null}
            onChange={(selectedOption) => {
              setSaleOrder(selectedOption);
              handleOrderSelect({
                target: { value: selectedOption?.value },
              });
            }}
            isSearchable={true}
          />
        </div>
        <div className="">
          <label className="form-label">SalesPoint</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            placeholder="SalesPoint"
            options={sectors}
            value={sectors.find((s) => s.value === salesPointId)}
            onChange={(selectedOption) => {
              setSalesPointId(selectedOption ? selectedOption.value : "");
            }}
            isClearable
            isDisabled={true}
            required
          />
        </div>
        <div className="">
          <label className="form-label">Booking</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            placeholder="Booking"
            options={bookings}
            value={bookings.find((b) => b.value === bookingId)}
            onChange={(selectedOption) => {
              setBookingId(selectedOption ? selectedOption.value : "");
            }}
            isClearable
            isDisabled={true}
            required
          />
        </div>
        <div className="">
          <label className="form-label">Dealer</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            placeholder="Dealer"
            options={dealers}
            value={dealers.find((d) => d.value === dealerId)}
            onChange={(selectedOption) => {
              setDealerId(selectedOption ? selectedOption.value : "");
            }}
            isClearable
            isDisabled={true}
            required
          />
        </div>
        <div className="">
          <label className="form-label">CZone</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            placeholder="CZone"
            options={czones}
            value={czones.find((c) => c.value === cZoneId)}
            onChange={(selectedOption) => {
              setCZoneId(selectedOption ? selectedOption.value : "");
            }}
            isClearable
            isDisabled={true}
            required
          />
        </div>
        <div className="">
          <label className="form-label">Return By</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            placeholder="Return By"
            options={employees}
            value={employees.find((emp) => emp.value === returnBy) || null}
            onChange={(selectedOption) => {
              setReturnBy(selectedOption ? selectedOption.value : "");
            }}
            isClearable
            isDisabled={supLoading}
            required
          />
        </div>
        <Select
          label="Return Type"
          placeholder="Return Type"
          options={[
            { label: "Damaged", value: "Damaged" },
            { label: "Mortality ", value: "Mortality" },
            { label: "Dead on Arrival", value: "Dead on Arrival" },
            { label: "Wrong Posting", value: "Wrong Posting" },
            { label: "Excess Quantity", value: "Excess Quantity" },
            { label: "Customer Cancelled", value: "Customer Cancelled" },
            { label: "Other", value: "Other" },
          ]}
          value={returnType}
          onChange={(e) => setReturnType(e.target.value)}
        />
        <Textinput
          label="Invoice Date"
          placeholder="Invoice Date"
          type="date"
          value={invoiceDate}
          onChange={(e) => setInvoiceDate(e.target.value)}
          required
          readonly
        />
        <Textinput
          label="Return Date"
          placeholder="Return Date"
          type="date"
          value={returnDate}
          // onChange={(e) => setReturnDate(e.target.value)}
          required
        />
        <Textarea
          label="Reason Summary"
          placeholder="reasonSummary"
          value={reasonSummary}
          onChange={(e) => setReasonSummary(e.target.value)}
        />
        <Textarea
          label="Remarks"
          placeholder="Remarks"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </div>
      <h4 className="my-2">Add Return Items</h4>
      <div>
        <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-11">
          <div className="col-span-2">Product</div>
          {/* <div className="">Unit</div> */}
          <div className="">S Price</div>
          <div className="">S Qty(Pcs)</div>
          <div className="">D Qty(Pcs)</div>
          <div className="">R Qty(Pcs)</div>
          <div className="">R Qty(Box)</div>
          <div className="">Detection</div>
          <div className="">Tl Price</div>
          <div className="">Batch No</div>
          <div className="">Remarks</div>
        </div>

        {returnList.map((item, i) => (
          <div
            className="grid grid-cols-2 gap-2 border-b-[1px] border-primary-500 p-2 sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-11"
            key={i}
          >
            <div className="col-span-2">
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={products}
                name="productId"
                value={products.find((p) => p.value === item.productId) || null}
                onChange={(selectedOption) => {
                  const updatedList = [...returnList];
                  updatedList[i] = {
                    ...updatedList[i],
                    productId: selectedOption ? selectedOption.value : "",
                  };
                  setReturnList(updatedList);
                }}
                isClearable
                //disabled={supLoading}
                isDisabled={true}
                required
              />
            </div>
            {/* <div>
              <Textinput
                placeholder="Unit"
                type="text"
                //name='unitId'
                name="unitName"
                register={() => {}}
                dataIndex={i}
                // value={item.unitId}
                value={item?.unitName}
                onChange={(e) => handleFieldChange(e, i)}
                required
                readonly
              />
            </div> */}

            <div>
              <Textinput
                placeholder="S Price"
                type="number"
                name="salePrice"
                register={() => {}}
                value={item.salePrice}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                readonly
                required
              />
            </div>
            <div>
              <Textinput
                placeholder="S Qty"
                type="number"
                name="sQty"
                register={() => {}}
                value={item.sQty}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                required
                readonly
              />
            </div>
            <div>
              <Textinput
                placeholder="dQty"
                type="number"
                name="dQty"
                register={() => {}}
                value={item.dQty}
                dataIndex={i}
                readOnly
              />
            </div>
            <div>
              <Textinput
                placeholder="R Qty"
                type="number"
                name="rQty"
                register={() => {}}
                value={item.rQty}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                required
              />
            </div>

            <div className="text-center text-sm">
              <p>({item?.rBoxQty ? item.rBoxQty.toFixed(2) : 0} Box)</p>
            </div>
            <div>
              <Textinput
                placeholder="Detection"
                type="number"
                name="unitPrice"
                register={() => {}}
                value={item.unitPrice}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
              />
            </div>
            <div>
              <Textinput
                placeholder="Tl Price"
                name="totalPrice"
                register={() => {}}
                value={item?.salePrice * item?.rQty}
                dataIndex={i}
              />
            </div>
            <div>
              <Textinput
                placeholder="Batch No"
                type="text"
                name="batchNo"
                register={() => {}}
                value={item.batchNo}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                readonly
              />
            </div>

            <div>
              <Textinput
                placeholder="Remarks"
                type="text"
                name="remarks"
                register={() => {}}
                value={item.remarks}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
              />
            </div>
          </div>
        ))}
      </div>
      <br></br>
      <div className="flex justify-end gap-4">
        <div className="">
          <Textinput
            label="Detection Amount"
            placeholder="DetectionAmount"
            type="text"
            className="text-xl font-bold"
            value={detectionAmount}
            readonly
          />
          <Textinput
            label="Total Return Qty"
            placeholder="Total Return Qty"
            type="text"
            className="text-xl font-bold"
            value={totalReturnQty}
            readonly
          />
          <Textinput
            label="Total Return Amount"
            placeholder="Total Return Amount"
            type="text"
            className="text-xl font-bold"
            value={totalReturnAmount}
            readonly
          />
        </div>
      </div>
      {success ? (
        <Alert label={success} className="alert-success my-2" />
      ) : null}
      {error ? <Alert label={error} className="alert-danger my-2" /> : null}

      <div className="flex justify-end">
        <Button className="btn-primary my-2" type="submit" isLoading={loading}>
          Create Chicks Sales Return
        </Button>
      </div>
    </form>
  );
};

export default ChicksSalesReturnForm;
