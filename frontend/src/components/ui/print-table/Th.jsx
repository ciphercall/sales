import React from "react";

const Th = ({ scope = "col", children }) => {
  return (
    <th
      scope={scope}
      className="table-th max-w-[60px] break-words border border-slate-400 p-1 text-center text-xs capitalize dark:border-slate-700 dark:bg-slate-800 print:text-black-800"
    >
      {children}
    </th>
  );
};

export default Th;
