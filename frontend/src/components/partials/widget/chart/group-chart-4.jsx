import React from "react";
import Icon from "@/components/ui/Icon";

const statistics = [
  {
    title: "Total Task",
    count: "64",
    bg: "bg-info-500",
    text: "text-info-500",
    percent: "25.67% ",
    icon: "heroicons-outline:menu-alt-1",
  },
  {
    title: "Completed ",
    count: "45",

    bg: "bg-warning-500",
    text: "text-warning-500",
    percent: "8.67%",
    icon: "heroicons-outline:chart-pie",
  },
  {
    title: "Hours",
    count: "190",
    bg: "bg-primary-500",
    text: "text-primary-500",
    percent: "1.67%  ",
    icon: "heroicons-outline:clock",
  },
  {
    title: "Spendings",
    count: "$3,564",
    bg: "bg-success-500",
    text: "text-success-500",
    percent: "11.67%  ",
    icon: "heroicons-outline:calculator",
  },
];
const GroupChart4 = () => {
  return (
    <>
      {statistics?.slice(2).map((item, i) => (
        <div
          key={i}
          className={`${item.bg} rounded-md bg-opacity-[0.15] p-4 text-center dark:bg-opacity-50`}
        >
          <div
            className={`${item.text} mx-auto mb-4 flex h-10 w-10 flex-col items-center justify-center rounded-full bg-white text-2xl`}
          >
            <Icon icon={item.icon} />
          </div>
          <span className="mb-1 block text-sm font-medium text-slate-600 dark:text-white">
            {item.title}
          </span>
          <span className="mb- block text-2xl font-medium text-slate-900 dark:text-white">
            {item.count}
          </span>
        </div>
      ))}
    </>
  );
};

export default GroupChart4;
