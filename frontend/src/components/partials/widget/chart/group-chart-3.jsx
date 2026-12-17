import React, { useMemo } from "react";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer.jsx";

const colorStyles = [
  { key: "sale_qty", bg: "bg-blue-500", text: "text-blue-600" },
  { key: "return_qty", bg: "bg-green-500", text: "text-green-600" },
  { key: "net_qty", bg: "bg-violet-600", text: "text-violet-600" },
  { key: "sale_amount", bg: "bg-amber-600", text: "text-amber-600" },
  { key: "return_amount", bg: "bg-rose-500", text: "text-rose-600" },
  { key: "net_amount", bg: "bg-cyan-600", text: "text-cyan-600" },
  { key: "production_qty", bg: "bg-indigo-600", text: "text-indigo-600" },
  { key: "payment_amount", bg: "bg-emerald-600", text: "text-emerald-600" },
  { key: "payment_count", bg: "bg-gray-600", text: "text-gray-600" },
];

const metricIcons = {
  sale_qty: "heroicons:arrow-trending-up",
  return_qty: "heroicons:arrow-trending-down",
  net_qty: "heroicons:check-badge",
  sale_amount: "heroicons:currency-dollar",
  return_amount: "heroicons:arrow-uturn-left",
  net_amount: "heroicons:banknotes",
  production_qty: "heroicons:cube",
  payment_amount: "heroicons:credit-card",
  payment_count: "heroicons:users",
};

const formatNumber = (num, key) => {
  if (num === null || num === undefined) return "-";

  if (
    ["sale_amount", "return_amount", "net_amount", "payment_amount"].includes(
      key,
    )
  ) {
    return "৳" + new Intl.NumberFormat().format(Number(num).toFixed(2));
  }

  return new Intl.NumberFormat().format(num);
};

const GroupChart3 = ({ data }) => {
  const cards = useMemo(() => {
    if (!data) return [];

    return Object.entries(data).map(([key, value]) => {
      const color = colorStyles.find((style) => style.key === key) || {
        bg: "bg-gray-500",
        text: "text-gray-600",
      };

      return {
        key,
        title: key.replace(/_/g, " ").toUpperCase(),
        value: formatNumber(value, key),
        icon: metricIcons[key] || "heroicons:chart-bar",
        ...color,
      };
    });
  }, [data]);

  if (!cards.length) return null;

  return (
    <>
      {cards.map((item, i) => {
        // const permissionKey = item.key;

        // console.log("permissionKey", permissionKey);

        return (
          // <Renderer permissions={permissionKey ? [permissionKey] : []}>
          <div className={`${item.bg} relative z-[1] rounded-md p-4 shadow-md`}>
            <span className="mb-4 block text-sm font-medium text-white">
              {item.title}
            </span>

            <span className="mb-4 block text-2xl font-semibold text-white">
              {item.value}
            </span>

            <div className="flex items-center space-x-2">
              <div className={`text-xl ${item.text}`}>
                <Icon icon={item.icon} className="text-xl text-white" />
              </div>
              <span className="text-sm text-white/80">Performance Data</span>
            </div>
          </div>
          // </Renderer>
        );
      })}
    </>
  );
};

export default GroupChart3;
