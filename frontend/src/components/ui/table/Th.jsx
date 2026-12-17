import React from "react";

const Th = ({ scope = "col", children, className = "" }) => {
  return (
    <th
      scope={scope}
      className={`table-th max-w-[60px] break-words border border-slate-400 p-2 text-center capitalize dark:border-slate-700 dark:bg-slate-800 print:text-black-800 ${className}`}
    >
      {children}
    </th>
  );
};

export default Th;
