import React from "react";

function CatagoriesFilterCheckbox({
  category,
  categoryFilter,
  handleCategoryChange,
}) {
  return (
    <div className="flex justify-between space-y-1">
      <label className="flex items-center space-x-3 text-sm font-normal text-slate-900 dark:text-slate-300 rtl:space-x-reverse">
        <input
          type="checkbox"
          className="table-checkbox"
          value={category.value}
          checked={categoryFilter === category.value}
          onChange={handleCategoryChange}
        />
        <span>{category.label}</span>
      </label>
      <span className="text-xs font-normal text-slate-500 dark:text-slate-500">
        {category.count}
      </span>
    </div>
  );
}

export default CatagoriesFilterCheckbox;
