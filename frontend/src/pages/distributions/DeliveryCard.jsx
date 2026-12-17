import { useState } from "react";
import { PencilSquareIcon } from "@heroicons/react/16/solid";
import clsx from "clsx";

export default function DeliveryCard({ type, data, routes, onUpdate }) {
  const [edit, setEdit] = useState(false);
  const [formData, setFormData] = useState({
    dealerName: data.dealerName || data.name || "",
    dealerAddress: data.dealerAddress || data.address || "",
    routeId: data.routeId || data.route || "",
    route: data.routeName || data.route || "",
    phone: data.phone || "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "routeId") {
      const selectedRoute = routes.find((r) => r.id.toString() === value);
      const updated = {
        ...formData,
        routeId: value,
        route: selectedRoute ? selectedRoute.name : "",
      };
      setFormData(updated);
      onUpdate(updated);
    } else {
      const updated = { ...formData, [name]: value };
      setFormData(updated);
      onUpdate(updated);
    }
  };

  const handleCancel = () => {
    setFormData({
      dealerName: data.dealerName || data.name || "",
      dealerAddress: data.dealerAddress || data.address || "",
      routeId: data.routeId || data.route || "",
      route: data.routeName || data.route || "",
      phone: data.phone || "",
    });
    setEdit(false);
  };

  return (
    <div
      className={clsx(
        "mt-4 rounded-xl text-white shadow",
        type === "main"
          ? "dark:bg-neutral-800"
          : "shadow-gray-500 dark:bg-gray-800",
      )}
    >
      <div
        className={clsx(
          "relative rounded-t-md border-b border-neutral-600 px-4",
          type === "main" ? "py-8" : "py-2",
        )}
      >
        {edit ? (
          <div className="flex flex-col gap-2">
            {/* Row 1 */}
            <div className="flex flex-row gap-2">
              <div className="flex w-1/2 flex-col gap-1">
                <label className="text-gray-800 dark:text-gray-200">
                  Dealer Name:
                </label>
                <input
                  name="dealerName"
                  type="text"
                  value={formData.dealerName}
                  onChange={handleChange}
                  disabled
                  className="w-full rounded p-1 text-gray-800 dark:text-gray-200"
                />
              </div>

              <div className="flex w-1/2 flex-col gap-1">
                <label className="text-gray-800 dark:text-gray-200">
                  Dealer Address:
                </label>
                <input
                  name="dealerAddress"
                  type="text"
                  value={formData.dealerAddress}
                  disabled
                  onChange={handleChange}
                  className="w-full rounded p-1 text-gray-800 dark:text-gray-200"
                />
              </div>
            </div>

            {/* Row 2 */}
            <div className="flex flex-row gap-2">
              <div className="flex w-1/2 flex-col gap-1">
                <label className="text-gray-800 dark:text-gray-200">
                  Phone:
                </label>
                <input
                  name="phone"
                  type="text"
                  value={formData.phone}
                  onChange={handleChange}
                  disabled
                  className="w-full rounded p-1 text-gray-800 dark:text-gray-200"
                />
              </div>

              <div className="flex w-1/2 flex-col gap-1">
                <label className="text-gray-800 dark:text-gray-200">
                  Route:
                </label>
                <select
                  name="routeId"
                  value={formData.routeId}
                  onChange={handleChange}
                  className="w-full rounded border p-1 text-gray-800 dark:bg-neutral-700 dark:text-gray-200"
                >
                  <option value="">Select a route</option>
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Buttons */}
            <div className="mt-2 flex justify-center gap-4">
              <button
                onClick={() => setEdit(false)}
                className="rounded bg-green-600 px-3 py-1 text-white"
              >
                Save
              </button>
              <button
                onClick={handleCancel}
                className="rounded bg-gray-500 px-3 py-1 text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className={clsx(type === "main" ? "text-center" : "text-left")}>
            <h2
              className={clsx(
                "font-semibold",
                type === "main" ? "text-3xl" : "text-xl",
              )}
            >
              {formData.dealerName}
              {type === "sub" && (
                <span className="ml-2 text-sm text-blue-500">
                  {formData.phone}
                </span>
              )}
            </h2>
            <p
              className={clsx(
                "text-gray-800 dark:text-gray-400",
                type === "main" ? "text-xl" : "text-base",
              )}
            >
              {formData.dealerAddress}
              {type === "sub" && (
                <span className="ml-2 text-sm"> {formData.route}</span>
              )}
            </p>
            {type === "main" && (
              <>
                <p className="text-base text-gray-800 dark:text-gray-400">
                  Route: {formData.route}
                </p>
                <p className="text-base text-gray-800 dark:text-gray-400">
                  phone: {formData.phone}
                </p>
              </>
            )}
          </div>
        )}

        {!edit && (
          <div className="absolute right-4 top-4">
            <PencilSquareIcon
              className="h-6 w-6 cursor-pointer text-gray-500 hover:text-amber-500"
              onClick={() => setEdit(true)}
            />
          </div>
        )}
      </div>

      {/* Product table */}
      <div className="px-4 py-2">
        <table className="w-full">
          <thead>
            <tr>
              <th className="pb-2 text-left text-sm text-gray-700 dark:text-gray-200">
                Product Name
              </th>
              {type === "main" && (
                <th className="pb-2 text-center text-sm text-gray-700 dark:text-gray-200">
                  Available
                </th>
              )}
              <th className="pb-2 text-right text-sm text-gray-700 dark:text-gray-200">
                Supply
              </th>
            </tr>
          </thead>
          <tbody>
            {(data.products || []).map((p, i) => (
              <tr key={i}>
                <td className="py-1 text-left text-sm text-gray-800 dark:text-gray-300">
                  {p.productname} - {p.batchNo}
                </td>
                {type === "main" ? (
                  <>
                    <td className="py-1 text-center text-sm text-green-500">
                      {p.remainingQty}
                    </td>
                    <td className="py-1 text-right text-sm text-amber-500">
                      {p.totalQty}
                    </td>
                  </>
                ) : (
                  <>
                    <td className="py-1 text-right text-sm text-amber-500">
                      {p.quantity}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
