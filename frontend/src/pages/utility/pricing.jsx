import React, { useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";

// import images
import img1 from "@/assets/images/all-img/big-shap1.png";
import img2 from "@/assets/images/all-img/big-shap2.png";
import img3 from "@/assets/images/all-img/big-shap3.png";
import img4 from "@/assets/images/all-img/big-shap4.png";

const tables = [
  {
    title: "Advanced",
    price_Yearly: "$96",
    price_Monthly: "$26",
    button: "Buy now",
    bg: "bg-warning-500",
    img: img1,
  },
  {
    title: "Business",
    price_Yearly: "$196",
    price_Monthly: "$20",
    button: "Buy now",
    bg: "bg-info-500",
    ribon: "Most popular",
    img: img2,
  },
  {
    title: "Basic",
    price_Yearly: "$26",
    price_Monthly: "$16",
    button: "Try it free",
    bg: "bg-success-500",
    img: img3,
  },
  {
    title: "Got a large team?",
    price_Yearly: "$126",
    price_Monthly: "$16",
    button: "Request a quote",
    bg: "bg-primary-500",
    img: img4,
  },
];
const tables2 = [
  {
    title: "Advanced",
    price_Yearly: "$96",
    price_Monthly: "$26",
    button: "Buy now",
    bg: "bg-white",
  },
  {
    title: "Business",
    price_Yearly: "$196",
    price_Monthly: "$20",
    button: "Buy now",
    bg: "bg-slate-900",
    ribon: "Most popular",
  },
  {
    title: "Basic",
    price_Yearly: "$26",
    price_Monthly: "$16",
    button: "Try it free",
    bg: "bg-white",
  },
  {
    title: "Got a large team?",
    price_Yearly: "$126",
    price_Monthly: "$16",
    button: "Request a quote",
    bg: "bg-white",
  },
];
const PricingPage = () => {
  const [check, setCheck] = useState(true);
  const toggle = () => {
    setCheck(!check);
  };

  return (
    <div>
      <div className="space-y-5">
        <Card>
          <div className="mb-6 flex justify-between">
            <h4 className="text-xl font-medium text-slate-900">Packages</h4>
            <label className="inline-flex cursor-pointer text-sm">
              <input type="checkbox" onChange={toggle} hidden />
              <span
                className={` ${
                  check
                    ? "bg-slate-900 text-white dark:bg-slate-900"
                    : "dark:text-slate-300"
                } rounded px-[18px] py-1 transition duration-100`}
              >
                Yearly
              </span>
              <span
                className={` ${
                  !check
                    ? "bg-slate-900 text-white dark:bg-slate-900"
                    : "dark:text-slate-300"
                } rounded px-[18px] py-1 transition duration-100`}
              >
                Monthly
              </span>
            </label>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {tables.map((item, i) => (
              <div
                className={` ${item.bg} price-table relative z-[1] overflow-hidden rounded-[6px] bg-opacity-[0.16] p-6 text-slate-900 dark:bg-opacity-[0.36] dark:text-white`}
                key={i}
              >
                <div className="overlay absolute right-0 top-0 z-[-1] h-full w-full">
                  <img src={item.img} alt="" className="ml-auto block" />
                </div>
                {item.ribon && (
                  <div className="absolute top-6 transform bg-slate-900 px-10 py-2 text-center text-sm font-medium text-white dark:bg-slate-900 ltr:-right-[43px] ltr:rotate-[45deg] rtl:-left-[43px] rtl:-rotate-45">
                    {item.ribon}
                  </div>
                )}
                <header className="mb-6">
                  <h4 className="mb-5 text-xl">{item.title}</h4>
                  <div className="relative mb-5 flex items-center space-x-4 rtl:space-x-reverse">
                    {check ? (
                      <span className="text-[32px] font-medium leading-10">
                        {item.price_Yearly}{" "}
                      </span>
                    ) : (
                      <span className="text-[32px] font-medium leading-10">
                        {item.price_Monthly}
                      </span>
                    )}

                    <span className="inline-block h-auto rounded-full bg-white px-3 py-1 text-xs font-medium uppercase text-warning-500">
                      Save 20%
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-300">
                    per user/month, annually
                  </p>
                </header>
                <div className="price-body space-y-8">
                  <p className="text-sm leading-5 text-slate-600 dark:text-slate-300">
                    Designed for teams who need to manage complex workflows with
                    more automation and integration.
                  </p>
                  <div>
                    <Button
                      text={item.button}
                      className="btn-outline-dark w-full dark:border-slate-400"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {tables2.map((item, i) => (
            <div
              className={`${item.bg} price-table relative z-[1] overflow-hidden rounded-[6px] p-6 text-slate-900 shadow-base dark:bg-slate-800 dark:text-white`}
              key={i}
            >
              <div className="overlay absolute right-0 top-0 z-[-1] h-full w-full">
                <img src={item.img} alt="" className="ml-auto block" />
              </div>
              {item.ribon && (
                <div className="absolute top-6 transform bg-white px-10 py-2 text-center text-sm font-medium text-slate-900 dark:bg-slate-700 dark:text-slate-300 ltr:-right-[43px] ltr:rotate-[45deg] rtl:-left-[43px] rtl:-rotate-45">
                  {item.ribon}
                </div>
              )}
              <header className="mb-6">
                <h4
                  className={` ${
                    item.bg === "bg-slate-900"
                      ? "text-slate-100"
                      : "text-slate-900 dark:text-slate-300"
                  } mb-5 text-xl`}
                >
                  {item.title}
                </h4>
                <div
                  className={` ${
                    item.bg === "bg-slate-900"
                      ? "text-slate-100"
                      : "text-slate-900 dark:text-slate-300"
                  } relative mb-5 flex items-center space-x-4 rtl:space-x-reverse`}
                >
                  {check ? (
                    <span className="text-[32px] font-medium leading-10">
                      {item.price_Yearly}{" "}
                    </span>
                  ) : (
                    <span className="text-[32px] font-medium leading-10">
                      {item.price_Monthly}
                    </span>
                  )}

                  <span className="inline-block h-auto rounded-full bg-warning-50 px-2 py-1 text-xs font-medium uppercase text-warning-500 dark:bg-slate-700">
                    Save 20%
                  </span>
                </div>
                <p
                  className={`text-sm ${
                    item.bg === "bg-slate-900"
                      ? "text-slate-100"
                      : "text-slate-500 dark:text-slate-300"
                  } `}
                >
                  per user/month, annually
                </p>
              </header>
              <div className="price-body space-y-8">
                <p
                  className={` ${
                    item.bg === "bg-slate-900"
                      ? "text-slate-100"
                      : "text-slate-600 dark:text-slate-300"
                  } text-sm leading-5`}
                >
                  Designed for teams who need to manage complex workflows with
                  more automation and integration.
                </p>
                <div>
                  <Button
                    text={item.button}
                    className={`w-full ${
                      item.bg === "bg-slate-900"
                        ? "border border-slate-300 text-slate-100"
                        : "btn-outline-dark dark:border-slate-400"
                    }`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PricingPage;
