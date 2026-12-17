import React from "react";
import NameValue from "./NameValue";

const CommissionData = ({ data }) => {
  const commissionProducts = data?.products || [];

  //console.log('commission', data);
  //console.log('All', commissionProducts);

  return (
    <div className="relative">
      {commissionProducts.length > 0 ? (
        commissionProducts.map((detail, index) => (
          <div
            key={index}
            className="grid grid-cols-12 border border-gray-300 px-4"
            style={{ fontSize: "smaller" }}
          >
            <NameValue
              name="Product"
              // value={detail.product?.productName}
              value={detail.product?.shortName}
              className={"min-w-50"}
            />
            <NameValue
              name="Percentage PB"
              value={detail.generalCommissionPercentagePerBag}
              className={"min-w-50"}
            />
            <NameValue
              name="Incentive PB"
              value={detail.cashIncentivePerBag}
              className={"min-w-40"}
            />
            <NameValue
              name="MTargetQty"
              value={detail.monthlyTargetQuantity}
              className={"min-w-40"}
            />
            <NameValue
              name="MT PB Am"
              value={detail.monthlyTargetPerBagCashAmount}
              className={"min-w-40"}
            />
            <NameValue
              name="YTargetQty"
              value={detail.yearlyTargetQuantity}
              className={"min-w-40"}
            />
            <NameValue
              name="YT PB Am"
              value={detail.yearlyTargetPerBagCashAmount}
              className={"min-w-40"}
            />
            <NameValue
              name="Transport"
              value={detail.perBagTransportDiscountAmount}
              className={"min-w-40"}
            />
            <NameValue
              name="SpTargetQty"
              value={detail.specialTargetQuantity}
              className={"min-w-40"}
            />
            <NameValue
              name="Sp Dis"
              value={detail.specialTargetPerBagCashAmount}
              className={"min-w-40"}
            />
            <NameValue
              name="I CashBack(+)"
              value={detail.incentiveCashBack}
              className={"min-w-40"}
            />
            <NameValue
              name="Total Price"
              value={detail.currentProductAmount}
              className={"min-w-40"}
            />
          </div>
        ))
      ) : (
        <div>No commission products available.</div>
      )}
    </div>
  );
};

export default CommissionData;
