import {
  formatItemTotal,
  itemFields,
  quantityFields,
} from "@/pages/egg-receive/receiveColumns";

const EggReceiveData = ({ data }) => (
  <div id={`egg-receive-items-${data.id}`} className="w-full">
    {!data.details?.length ? (
      <p className="text-xs text-slate-600 dark:text-slate-300">
        No product details available.
      </p>
    ) : (
      <table
        aria-label="Egg Receive Details"
        className="w-full table-auto border-collapse text-left text-xs text-slate-700 dark:text-slate-200"
      >
        <thead className="text-slate-700 dark:text-slate-200">
          <tr>
            {itemFields.map((field) => (
              <th
                key={field.key}
                scope="col"
                className="!static !bg-slate-200/70 px-2 py-1 font-semibold dark:!bg-slate-800"
              >
                {field.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900">
          {data.details.map((item, index) => (
            <tr key={item.id ?? index}>
              {itemFields.map((field) => (
                <td key={field.key} className="px-2 py-1">
                  {field.value(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-slate-300 bg-slate-100 font-semibold dark:border-slate-600 dark:bg-slate-800">
          <tr>
            <th scope="row" className="px-2 py-1">
              Total
            </th>
            {quantityFields.map((key) => (
              <td key={key} className="px-2 py-1 tabular-nums">
                {formatItemTotal(data.details, key)}
              </td>
            ))}
            <td colSpan={2} />
          </tr>
        </tfoot>
      </table>
    )}
  </div>
);

export default EggReceiveData;
