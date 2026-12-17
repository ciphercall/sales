import React from "react";
import Select2 from "react-select";
import Button from "@/old/components/ui/Button.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import { useFeedOrder } from "../context/FeedOrderProvider";

const DealerPanel = () => {
  const {
    dealers,
    dealerId,
    handleDealerChange,
    dealerBalance,
    openModal,
    billingAddress,
    setBillingAddress,
    sameAsAddress,
    setSameAsAddress,
    handleCheckboxChange,
    deliveryAddress,
    setDeliveryAddress,
    note,
    setNote,
  } = useFeedOrder();

  return (
    <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[40%]">
      <div className="grid grid-cols-1 items-end gap-2">
        <div>
          <label className="form-label">Dealer</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            placeholder="Select Dealer"
            options={dealers}
            value={dealers.find((d) => d.value === dealerId)}
            onChange={handleDealerChange}
            isClearable
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 items-end gap-2">
        <div>
          <label className="form-label" style={{ color: "red" }}>
            Dealer Balance
          </label>
          <Textinput
            placeholder="Dealer Balance"
            type="text"
            readonly
            value={dealerBalance}
          />
        </div>
        <div className="flex items-end">
          <Button
            className="btn-sm btn-success-500 w-max bg-success-500"
            text="View Dealer Commission"
            onClick={openModal}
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
            // manual edit => uncheck
            setSameAsAddress(false);
            setDeliveryAddress(e.target.value);
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-2">
        <Textarea
          label="Note"
          placeholder="Note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </div>
  );
};

export default DealerPanel;
