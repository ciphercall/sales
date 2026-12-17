import React from "react";
function PriceCheckbox({ item }) {
  return (
    <div className="flex justify-between space-y-1">
      <label
        key={item.value}
        className="flex items-center space-x-3 text-sm font-normal text-slate-900 dark:text-slate-300 rtl:space-x-reverse"
      >
        <input type="checkbox" className="table-checkbox" value={item.value} />
        <span>{item.label}</span>
      </label>
      <span className="text-xs font-normal text-slate-500 dark:text-slate-500">
        {item.count}
      </span>
    </div>
  );
}

export default PriceCheckbox;
