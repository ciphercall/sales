import React from "react";

const Td = ({ children, className = "" }) => {
  return (
    <td
      className={`table-td max-w-[60px] break-words border border-slate-400 p-2 text-center normal-case dark:border-slate-700 dark:bg-slate-800 print:text-black-800 ${className}`}
    >
      {children}
    </td>
  );
};

export default Td;
