import React, { useState } from "react";
import Card from "@/components/ui/Card";
import StepBox from "@/components/partials/ecommerce/steps/step-box";
import CartStep from "@/components/partials/ecommerce/steps/cart-step";
import ShippingInfo from "@/components/partials/ecommerce/steps/shipping-info";
import DeliveryInfo from "@/components/partials/ecommerce/steps/delivery-info";
import Payment from "@/components/partials/ecommerce/steps/payment";
import Icons from "@/components/ui/Icon";
import InvoiceCart from "@/components/partials/ecommerce/steps/invoice-cart";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

const Cart = () => {
  const [step, setStep] = useState(0);
  const { items, totalPrice } = useSelector((state) => state.cart);

  const navigate = useNavigate();

  const navigateProduct = () => {
    // 👇️ navigate to /
    navigate("/products");
  };
  const handleNext = () => {
    if (step < stepsArray.length - 1) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  let content;
  switch (step) {
    case 0:
      content = <CartStep />;
      break;
    case 1:
      content = <ShippingInfo />;
      break;
    case 2:
      content = <DeliveryInfo />;
      break;
    case 3:
      content = <Payment />;
      break;
    case 4:
      content = <InvoiceCart />;
      break;
    default:
      content = <CartStep />;
  }

  const stepsArray = [
    {
      step: 1,
      icon: "mdi:cart-outline",
      title: "My Cart",
    },
    {
      step: 2,
      icon: "streamline:shipping-transfer-cart-package-box-fulfillment-cart-warehouse-shipping-delivery",
      title: "Shipping Info",
    },
    {
      step: 3,
      icon: "la:shipping-fast",
      title: "Delivery Info",
    },
    {
      step: 4,
      icon: "fluent:payment-32-regular",
      title: "Payment",
    },
    {
      step: 5,
      icon: "line-md:confirm-circle",
      title: "Confirmation",
    },
  ];

  return (
    <div>
      <Card>
        <div className="grid grid-cols-5 gap-5">
          {stepsArray.map((item, i) => (
            <StepBox item={item} key={i} stepNumber={step} index={i} />
          ))}
        </div>
        <div className="mt-8">
          {content}

          <div className="align-center mt-8 grid grid-cols-12 space-x-6 px-6 py-10 rtl:space-x-reverse">
            <button
              onClick={navigateProduct}
              className="col-span-12 mb-4 flex max-w-[170px] items-center justify-center gap-2 rounded-md border border-slate-400 px-3 py-3 text-sm font-medium text-slate-900 delay-200 ease-in-out hover:bg-slate-800 hover:text-white dark:border-0 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-900/50 md:col-span-6 md:mb-0 md:justify-start"
            >
              <Icons icon="ion:arrow-back-outline" />

              {step === stepsArray.length - 1
                ? "Return to Shop"
                : " Add New Product"}
            </button>
            <div className="col-span-12 flex justify-center space-x-5 md:col-span-6 md:justify-end rtl:space-x-reverse">
              <button
                onClick={handleBack}
                hidden={step === 0 && step === stepsArray.length - 1}
                type="button"
                className="btn btn-dark text-sm font-normal"
              >
                <span className="m-0 flex items-center p-0">Go Back</span>
              </button>

              <button
                onClick={handleNext}
                hidden={step === stepsArray.length - 1}
                disabled={items.length > 0 ? false : true}
                type="button"
                className="btn btn-dark text-sm font-normal disabled:cursor-not-allowed disabled:opacity-50"
              >
                {step === stepsArray.length - 2
                  ? "Submit"
                  : " Continue to Shipping"}
              </button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Cart;
