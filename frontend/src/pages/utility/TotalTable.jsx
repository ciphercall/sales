import React from "react";
const rows = [
  {
    item: "Headphone",
    qty: 2,
    price: "$600.25",
    total: "$1200.50",
  },
  {
    item: "Headphone",
    qty: 2,
    price: "$600.25",
    total: "$1200.50",
  },
  {
    item: "Headphone",
    qty: 2,
    price: "$600.25",
    total: "$1200.50",
  },
  {
    item: "Headphone",
    qty: 2,
    price: "$600.25",
    total: "$1200.50",
  },
];

const TotalTable = () => {
  return (
    <div>
      <table className="w-full table-fixed border-collapse dark:border dark:border-slate-700">
        <thead>
          <tr>
            <th
              colSpan={3}
              className="bg-slate-50 text-xs font-medium uppercase leading-4 text-slate-600 dark:bg-slate-700 dark:text-slate-300 ltr:text-left ltr:last:text-right rtl:text-right rtl:last:text-left"
            >
              <span className="block px-6 py-5 font-semibold">ITEM</span>
            </th>
            <th className="bg-slate-50 text-xs font-medium uppercase leading-4 text-slate-600 dark:bg-slate-700 dark:text-slate-300 ltr:text-left ltr:last:text-right rtl:text-right rtl:last:text-left">
              <span className="block px-6 py-5 font-semibold">QTY</span>
            </th>
            <th className="bg-slate-50 text-xs font-medium uppercase leading-4 text-slate-600 dark:bg-slate-700 dark:text-slate-300 ltr:text-left ltr:last:text-right rtl:text-right rtl:last:text-left">
              <span className="block px-6 py-5 font-semibold">PRICE</span>
            </th>
            <th className="bg-slate-50 text-xs font-medium uppercase leading-4 text-slate-600 dark:bg-slate-700 dark:text-slate-300 ltr:text-left ltr:last:text-right rtl:text-right rtl:last:text-left">
              <span className="block px-6 py-5 font-semibold">TOTAL</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((data, index) => (
            <tr
              key={index}
              className="border-b border-slate-100 dark:border-slate-700"
            >
              <td
                colSpan={3}
                className="px-6 py-4 text-sm font-normal text-slate-900 dark:text-slate-300 ltr:text-left ltr:last:text-right rtl:text-right rtl:last:text-left"
              >
                {data.item}
              </td>
              <td className="px-6 py-4 text-sm font-normal text-slate-900 dark:text-slate-300 ltr:text-left ltr:last:text-right rtl:text-right rtl:last:text-left">
                {data.qty}
              </td>
              <td className="px-6 py-4 text-sm font-normal text-slate-900 dark:text-slate-300 ltr:text-left ltr:last:text-right rtl:text-right rtl:last:text-left">
                {data.price}
              </td>
              <td className="px-6 py-4 text-sm font-normal text-slate-900 dark:text-slate-300 ltr:text-left ltr:last:text-right rtl:text-right rtl:last:text-left">
                {data.total}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="items-center px-6 py-6 md:flex">
        <div className="flex-1 text-sm text-slate-500 dark:text-slate-300">
          Amet minim mollit non deserunt ullamco est sit aliqua dolor do amet
          sint. Velit <br />
          officia consequat duis enim velit mollit.
        </div>
        <div className="min-w-[270px] flex-none space-y-3">
          <div className="flex justify-between">
            <span className="text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
              subtotal:
            </span>
            <span className="text-slate-900 dark:text-slate-300">$3601.50</span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
              Invoice total:
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-300">
              $3622.00
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TotalTable;
