import React from "react";
import Select2 from "react-select";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import { useFeedOrder } from "../context/WastageOrderProvider";
import WastageWeightScaleTable from "./WastageWeightScaleTable";

const DealerPanel = () => {
  const {
    dealers,
    dealerId,
    handleDealerChange,
    dealerBalance,
    billingAddress,
    setBillingAddress,
    sameAsAddress,
    setSameAsAddress,
    handleCheckboxChange,
    deliveryAddress,
    setDeliveryAddress,
    saleType,
  } = useFeedOrder();

  const isService = saleType === "Service";

  return (
    <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[40%]">
      <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-4">
        <div className="sm:col-span-3">
          <label className="form-label">Dealer</label>

          <Select2
            className="react-select"
            classNamePrefix="select"
            placeholder="Select Dealer"
            options={dealers}
            value={
              dealers.find((d) => String(d.value) === String(dealerId)) || null
            }
            onChange={handleDealerChange}
            isClearable
            required
          />
        </div>

        <div className="sm:col-span-1 sm:max-w-[200px]">
          <label className="form-label" style={{ color: "red" }}>
            Dealer Balance
          </label>

          <Textinput
            placeholder="D Balance"
            type="text"
            readonly
            value={dealerBalance}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Textarea
          label="Billing Address"
          placeholder="Billing Address"
          value={billingAddress}
          onChange={(e) => setBillingAddress(e.target.value)}
        />

        <div className="flex items-center justify-center">
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={sameAsAddress}
              onChange={handleCheckboxChange}
              className="h-4 w-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500"
            />

            <span className="text-sm text-white">SameAsAddress</span>
          </label>
        </div>

        <Textarea
          label="Delivery Address"
          placeholder="Delivery Address"
          value={deliveryAddress}
          onChange={(e) => {
            setSameAsAddress(false);
            setDeliveryAddress(e.target.value);
          }}
        />
      </div>

      {/* Weight Scale only for regular Wastage Sales */}
      {dealerId && !isService && <WastageWeightScaleTable />}
    </div>
  );
};

export default DealerPanel;
