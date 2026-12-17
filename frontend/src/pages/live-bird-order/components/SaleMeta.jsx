import React from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Select2 from "react-select";
import Checkbox from "@/components/ui/Checkbox";
import { ChevronLeftIcon, ChevronDownIcon } from "@heroicons/react/24/solid";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { useFeedOrder } from "../context/LiveBirdOrderProvider";

const SaleMeta = () => {
  const {
    salescategories,
    saleCategoryId,
    setSaleCategoryId,
    subcategories,
    subCategoryId,
    setSubCategoryId,
    // childcategories,
    // childCategoryId,
    // setChildCategoryId,

    // labInfos,
    // loadBy,
    // setLoadBy,
    transportBy,
    setTransportBy,
    transportType,
    setTransportType,
    // isLabourBill,
    // setIsLabourBill,

    driverName,
    setDriverName,
    driverPhone,
    setDriverPhone,
    driverPlace,
    setDriverPlace,

    employees,
    employeeCheck,
    setEmployeeCheck,
    supLoading,
    pOverRideBy,
    setPOverRideBy,

    // NEW
    isKgSalable,
    handleKgSalableChange,

    saleType,
    setSaleType,
    invoiceDate,
    setInvoiceDate,
    dueDate,
    setDueDate,
    note,
    setNote,
  } = useFeedOrder();

  return (
    <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[60%]">
      <div className="grid grid-cols-4 gap-2">
        <Select
          label="Category"
          placeholder="Sale Categories"
          options={salescategories}
          value={saleCategoryId}
          onChange={(e) => setSaleCategoryId(e.target.value)}
          required
        />
        <Select
          label="SubCategory"
          placeholder="SubCategory"
          options={subcategories?.filter(
            (s) => s?.cateId === parseInt(saleCategoryId),
          )}
          value={subCategoryId}
          onChange={(e) => setSubCategoryId(e.target.value)}
          required
        />
        {/* <Select
          label="ChildCategory"
          placeholder="ChildCategory"
          options={childcategories?.filter(
            (c) => c?.subCateId === parseInt(subCategoryId),
          )}
          value={childCategoryId}
          onChange={(e) => setChildCategoryId(e.target.value)}
          required
        /> */}
        <Select
          label="Sale Type"
          placeholder=" Sale type"
          options={[
            { label: "Wholesale", value: "Wholesale" },
            { label: "Retail", value: "Retail" },
            { label: "Bulk Sale", value: "Bulk Sale" },
            { label: "Online Sale", value: "Online Sale" },
          ]}
          value={saleType}
          onChange={(e) => setSaleType(e.target.value)}
        />
        <Select
          label="Transport T"
          placeholder="Transport Type"
          options={[
            { label: "By Track", value: "By Track" },
            { label: "By PickUp", value: "By PickUp" },
            { label: "By Van", value: "By Van" },
            { label: "By Own", value: "By Own" },
          ]}
          value={transportType}
          onChange={(e) => setTransportType(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-4 gap-2">
        <Textinput
          label="Invoice D"
          placeholder="Invoice Date"
          type="date"
          value={invoiceDate}
          onChange={(e) => setInvoiceDate(e.target.value)}
          required
        />
        <Textinput
          label="Due Date"
          placeholder="Due Date"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          required
        />
        <Select
          label="TransportBy"
          placeholder="TransportBy"
          options={[
            { label: "Company(PF)", value: "Company" },
            { label: "Dealer", value: "Dealer" },
            { label: "Others", value: "Others" },
          ]}
          value={transportBy}
          onChange={(e) => setTransportBy(e.target.value)}
        />

        <Textarea
          label="Note"
          placeholder="Note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      {/* 
      <div className="grid grid-cols-4 gap-2">
        <div className="flex flex-col justify-center">
          <div className="flex h-full items-center">
            <Checkbox
              label="Is Labour Bill"
              type="checkbox"
              value={isLabourBill}
              onChange={() => {
                const v = !isLabourBill;
                setIsLabourBill(v);
                if (!v) setLoadBy("");
              }}
              activeClass="outline-1 outline-primary-500 bg-primary-500"
            />
          </div>
          <p className="ml-2 mt-1 text-xs text-red-500">
            * যদি লেবার বিল না থাকে, তবে এই চেকবক্সটি আনচেক করুন।
          </p>
        </div>

        <Select
          label="LoadBy"
          placeholder="LoadBy"
          options={labInfos}
          value={labInfos.find((l) => l.value === loadBy) || null}
          onChange={(e) => setLoadBy(e.target.value)}
        />
      </div> */}

      <div className="grid grid-cols-3 gap-2">
        <Textinput
          label="Driver Name "
          placeholder="Driver Name"
          name="driverName"
          register={() => {}}
          value={driverName}
          onChange={(e) => setDriverName(e.target.value)}
        />
        <Textinput
          label="Driver Phone"
          placeholder="+880..."
          type="text"
          name="driverPhone"
          register={() => {}}
          value={driverPhone}
          onChange={(e) => setDriverPhone(e.target.value)}
        />
        <Textarea
          label="Vehicle Details"
          placeholder="Vehicle Details"
          value={driverPlace}
          onChange={(e) => setDriverPlace(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-3 items-end gap-2">
        <Renderer permissions={[permissions.liveBirdOrder.saleAuthorized]}>
          <div className="flex items-center">
            <Checkbox
              label="Checked Authorized"
              type="checkbox"
              value={pOverRideBy}
              onChange={() => setPOverRideBy(!pOverRideBy)}
              activeClass="outline-1 outline-primary-500 bg-primary-500"
            />
          </div>

          {pOverRideBy && (
            <div>
              <label className="form-label">Authorized Person</label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                placeholder="Auth Person"
                options={employees}
                value={employeeCheck}
                onChange={setEmployeeCheck}
                isDisabled={supLoading}
                required
                menuPortalTarget={document.body}
                styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
              />
            </div>
          )}
        </Renderer>

        <div className="flex items-center">
          <Checkbox
            label="KG Salable"
            type="checkbox"
            value={isKgSalable}
            onChange={() => handleKgSalableChange(!isKgSalable)}
            activeClass="outline-1 outline-primary-500 bg-primary-500"
          />
        </div>
      </div>
    </div>
  );
};

export default SaleMeta;
