import React from "react";
function BrandsCheckbox({ brand }) {
  return (
    <div className="flex justify-between space-y-1">
      <label
        key={brand.value}
        className="flex items-center space-x-3 text-sm font-normal text-slate-900 dark:text-slate-300 rtl:space-x-reverse"
      >
        <input type="checkbox" className="table-checkbox" value={brand.value} />
        <span>{brand.label}</span>
      </label>
      <span className="text-xs font-normal text-slate-500 dark:text-slate-500">
        {brand.count}
      </span>
    </div>
  );
}

export default BrandsCheckbox;
