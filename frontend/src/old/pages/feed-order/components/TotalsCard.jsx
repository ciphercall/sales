import React from "react";
import Card from "@/old/components/ui/Card.jsx";
import Select from "@/old/components/ui/Select.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import { useFeedOrder } from "../context/FeedOrderProvider";
import { convertAmountIntoWords } from "@/old/helpers/convertAmountIntoWords.js";
import { ChevronLeftIcon, ChevronDownIcon } from "@heroicons/react/24/solid";

const TotalsCard = () => {
  const {
    depotCost,
    setDepotCost,
    subTotal,
    vat,
    setVat,
    discountType,
    setDiscountType,
    discount,
    setDiscount,
    transportCost,
    setTransportCost,
    othersMoney,
    setOthersMoney,
    showOthersName,
    setShowOthersName,
    othersName,
    setOthersName,
    dueAmount,
    setDueAmount,
    fDiscount,
    setFDiscount,
    advanceAmount,
    totalAmount,
  } = useFeedOrder();

  return (
    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:gap-10">
      <div className="flex translate-y-2 flex-wrap gap-1">
        <p className="font-semibold">In Words :</p>
        <p>{convertAmountIntoWords(totalAmount)}</p>
      </div>
      <Card>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1">
          <div>
            <Textinput
              label="Depot Cost(View Only)"
              placeholder="Depot Cost"
              type="number"
              value={depotCost}
              onChange={(e) => setDepotCost(e.target.value)}
              readonly
            />
          </div>
          <Textinput
            label="SubTotal Amount"
            placeholder="SubTotal Amount"
            type="number"
            className="text-xl font-bold"
            value={subTotal}
            readonly
          />
        </div>

        <div className="grid grid-cols-2 gap-x-6">
          <Textinput
            label="Vat"
            placeholder="Vat"
            type="number"
            value={vat}
            onChange={(e) => setVat(e.target.value)}
          />
          <Select
            label="Discount Type"
            placeholder="Select Discount"
            options={[
              { label: "Discount(%)", value: "Discount" },
              { label: "Flat Discount", value: "Flat Discount" },
            ]}
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value)}
          />
          <Textinput
            label="Discount"
            placeholder="Discount"
            type="number"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
          />

          <Textinput
            label="Transport Cost"
            placeholder="Transport Cost"
            type="number"
            value={transportCost}
            onChange={(e) => setTransportCost(e.target.value)}
          />

          {/* OthersCost */}
          <div
            className={`mb-2 mt-3 rounded border border-gray-300 px-2 pt-2 ${showOthersName && "pb-2"}`}
          >
            <div style={{ marginBottom: "10px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  marginBottom: "8px",
                }}
              >
                <span
                  style={{ marginRight: "8px", cursor: "pointer" }}
                  onClick={() => setShowOthersName(!showOthersName)}
                >
                  {showOthersName ? (
                    <ChevronDownIcon
                      style={{ width: "20px", height: "20px" }}
                    />
                  ) : (
                    <ChevronLeftIcon
                      style={{ width: "20px", height: "20px" }}
                    />
                  )}
                </span>
                <label className="text-sm">Others Cost</label>
              </div>

              <Textinput
                placeholder="Amount"
                type="number"
                value={othersMoney}
                onChange={(e) => setOthersMoney(e.target.value)}
              />
            </div>

            {showOthersName && (
              <div style={{ marginTop: "10px", transition: "all 0.3s ease" }}>
                <Textinput
                  placeholder="Cost Ex.(Bag)"
                  type="text"
                  value={othersName}
                  onChange={(e) => setOthersName(e.target.value)}
                />
              </div>
            )}
          </div>

          <Textinput
            label="Due Amounts"
            placeholder="Due Amounts"
            type="number"
            value={dueAmount}
            onChange={(e) => setDueAmount(e.target.value)}
          />
          <Textinput
            label="Round Discount"
            placeholder="Round Discount"
            type="number"
            value={fDiscount}
            onChange={(e) => setFDiscount(e.target.value)}
          />

          <Textinput
            label="Advance Booking"
            placeholder="Advance Booking"
            type="number"
            className="text-xl font-bold"
            value={advanceAmount}
            readonly
          />
          <Textinput
            label="Total Amount"
            placeholder="Total Amount"
            type="number"
            className="text-xl font-bold"
            value={totalAmount}
            readonly
          />
        </div>
      </Card>
    </div>
  );
};

export default TotalsCard;
