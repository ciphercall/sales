import React from "react";

const Td = ({ children }) => {
  return (
    <td className="table-td max-w-[60px] break-words border border-slate-400 p-1 text-center text-xs normal-case dark:border-slate-700 dark:bg-slate-800 print:text-black-800">
      {children}
    </td>
  );
};

export default Td;
