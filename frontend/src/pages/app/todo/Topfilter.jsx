import React from "react";
import Icon from "@/components/ui/Icon";
const Topfilter = ({ filter, item, onClick }) => {
  return (
    <li>
      <label
        onClick={onClick}
        className={`flex cursor-pointer items-center rounded px-2 py-3 ${
          filter === item.value
            ? "bg-slate-100 text-slate-900 dark:bg-slate-700 dark:text-slate-200"
            : "text-slate-600 dark:text-slate-300"
        } `}
      >
        <div className="flex flex-1 space-x-2 rtl:space-x-reverse">
          <span
            className={`text-xl ${
              filter === item.value
                ? "text-slate-900 dark:text-slate-100"
                : "text-slate-400 dark:text-slate-400"
            } `}
          >
            <Icon icon={item.icon} />
          </span>
          <span
            className={`text-sm capitalize ${
              filter === item.value ? "font-medium" : "font-normal"
            } `}
          >
            {item.name}
          </span>
        </div>
        <span className="flex-none text-sm font-normal capitalize">
          {item.count}
        </span>
      </label>
    </li>
  );
};

export default Topfilter;
