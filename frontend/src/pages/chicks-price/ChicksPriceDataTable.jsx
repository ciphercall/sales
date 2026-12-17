import { useState, useEffect } from "react";
import clsx from "clsx";
import DropdownMenu from "@/components/others/DropdownMenu.jsx";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import ChicksPriceService from "@/services/ChicksPriceService.js";
import { toast } from "react-toastify";

const statusColors = {
  pending: {
    bg: "bg-yellow-500 dark:bg-yellow-900/30",
    text: "text-gray-900 dark:text-yellow-400",
    ring: "inset-ring-yellow-500/30 dark:inset-ring-yellow-500/30",
  },
  completed: {
    bg: "bg-green-500 dark:bg-green-900/30",
    text: "text-white dark:text-green-400",
    ring: "inset-ring-green-500/30",
  },
  delivered: {
    bg: "bg-green-500 dark:bg-green-900/30",
    text: "text-white dark:text-green-400",
    ring: "inset-ring-green-500/30",
  },
  approved: {
    bg: "bg-purple-500 dark:bg-purple-900/30",
    text: "text-white dark:text-purple-400",
    ring: "inset-ring-purple-500/30",
  },
  declined: {
    bg: "bg-red-500 dark:bg-red-900/30",
    text: "text-white dark:text-red-400",
    ring: "inset-ring-red-500/30",
  },
  cancelled: {
    bg: "bg-gray-500 dark:bg-gray-900/30",
    text: "text-white dark:text-gray-400",
    ring: "inset-ring-gray-500/30",
  },
  default: {
    bg: "bg-gray-500 dark:bg-gray-900/30",
    text: "text-white dark:text-gray-400",
    ring: "inset-ring-gray-500/30",
  },
};

export default function ChicksPriceDataTable({
  initialData,
  selectedItems,
  setSelectedItems,
  pagination,
  setPagination,
  loadDeliveries,
}) {
  const [data, setData] = useState([]);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [openHeaderDropdown, setOpenHeaderDropdown] = useState(false);

  // ------------------------------------------------- useNavigate ----------------------------------------
  const navigate = useNavigate();

  // --------------------------------------------------- add Data  ------------------------------------------
  useEffect(() => {
    setData(initialData || []);
  }, [initialData]);

  // ----------------------------------------------------- handleStatusChange ----------------------------------
  const handleStatusChange = (rowId, newStatus) => {
    const updatedData = data.map((row) =>
      row.id === rowId
        ? { ...row, status: { ...row.status, status: newStatus } }
        : row,
    );
    setData(updatedData);
    setOpenDropdown(null);
  };

  // ----------------------------------------------------- handle Status and Update Status for single row --------------------------------------
  const handleStatus = async (id, status) => {
    try {
      const svc = new ChicksPriceService();
      await svc.updateStatus(id, status);

      // Refresh table after deletion
      if (typeof loadDeliveries === "function") {
        await loadDeliveries();
        toast.success(`Status ${status} updated successfully.`);
      } else {
        // fallback: remove from local state
        setData((prev) => prev.filter((d) => d.id !== id));
      }
    } catch (err) {
      console.error("Failed to delete:", err);
      alert("Failed to delete record. Please try again.");
      toast.error("Failed to delete record. Please try again.");
    }
  };

  // ----------------------------------------------  handleBulkStatusChange --------------------------------------
  const handleBulkStatusChange = (status) => {
    const updatedData = data.map((row) =>
      selectedItems.includes(row.id)
        ? { ...row, status: { ...row.status, status: status.toLowerCase() } }
        : row,
    );

    // Only update the selected items in backend
    selectedItems.forEach((id) => {
      handleStatus(id, status.toLowerCase());
    });

    setData(updatedData);
    setSelectedItems([]);
    setOpenHeaderDropdown(false);
  };

  // ----------------------------------------------------- handleFilter --------------------------------------
  const handleFilter = (status) => {
    if (status === "cancelled") {
      setSelectedItems([]);
      setOpenHeaderDropdown(false);
      return;
    }

    setData(initialData || []);
    setSelectedItems([]);
    setOpenHeaderDropdown(false);
  };

  // ----------------------------------------------------- TableHeadTop --------------------------------------
  const TableHeadTop = [
    {
      label: (
        <DropdownMenu
          open={openHeaderDropdown}
          setOpen={(isOpen) => setOpenHeaderDropdown(isOpen)}
          align="right"
          className="left-4"
        >
          {["Approved", "Declined", "cancelled"].map((s) => (
            <button
              key={s}
              onClick={(e) => {
                e.stopPropagation();
                if (["Delivered", "Approved", "Declined"].includes(s)) {
                  handleBulkStatusChange(s);
                } else {
                  handleFilter(s);
                }
              }}
              className={clsx(
                "block w-full px-4 py-2 text-left text-sm capitalize hover:bg-neutral-700",
                s === "cancelled" &&
                  "bg-red-500 hover:bg-red-600 dark:bg-red-900/30 dark:hover:bg-red-800/80",
              )}
            >
              {s === "cancelled" ? "Selected Cancelled" : `${s.toLowerCase()}`}
            </button>
          ))}
        </DropdownMenu>
      ),
      span: 1,
    },
    { label: "Status", span: 1 },
    { label: "Date", span: 1 },
    { label: "Dealer", span: 1 },
    { label: "Out Dealer", span: 1 },
    { label: "Product Name", span: 1 },
    { label: "Customer Price&Qty", span: 1 },
    { label: "Sales Person", span: 1 },
    { label: "Note", span: 1 },
    { label: "Auth By", span: 1 },
  ];
  // ----------------------------------------------------- toggleItemSelection --------------------------------------
  const toggleItemSelection = (itemId) => {
    setSelectedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId],
    );
  };

  const isItemSelected = (itemId) => selectedItems.includes(itemId);

  // ----------------------------------------------------- getStatusStyles --------------------------------------
  const getStatusStyles = (status) => {
    const statusKey = status?.toLowerCase() || "default";
    const colors = statusColors[statusKey] || statusColors.default;
    return `inset-ring mx-auto block rounded-full px-2 capitalize py-1 text-xs font-medium ${colors.ring} ${colors.bg} ${colors.text}`;
  };

  // -----------------------------------------------------  Handle edit action --------------------------------------
  // const handleClick = async (row, action) => {
  //   if (action === "edit") {
  //     navigate(`/update-chicks-price/${row?.id}`);
  //   }
  //
  //   if (action === "delete") {
  //     const confirmed = window.confirm(
  //       "Are you sure you want to delete this record?",
  //     );
  //     if (!confirmed) return;
  //
  //     try {
  //       const svc = new ChicksPriceService();
  //       await svc.delete(row?.id);
  //
  //       // Refresh table after deletion
  //       if (typeof loadDeliveries === "function") {
  //         await loadDeliveries();
  //       } else {
  //         // fallback: remove from local state
  //         setData((prev) => prev.filter((d) => d.id !== row.id));
  //       }
  //     } catch (err) {
  //       console.error("Failed to delete:", err);
  //       alert("Failed to delete record. Please try again.");
  //     }
  //   }
  // };

  const handleClick = async (row, action) => {
    if (action === "edit") {
      navigate(`/update-chicks-price/${row?.id}`);
    }

    if (action === "delete") {
      const result = await Swal.fire({
        title: "Are you sure?",
        text: "You won't be able to revert this!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, delete it!",
        cancelButtonText: "Cancel",
      });

      if (result.isConfirmed) {
        try {
          const svc = new ChicksPriceService();
          await svc.delete(row?.id);

          // Refresh table after deletion
          if (typeof loadDeliveries === "function") {
            await loadDeliveries();
          } else {
            // fallback: remove from local state
            setData((prev) => prev.filter((d) => d.id !== row.id));
          }

          await Swal.fire(
            "Deleted!",
            "The record has been deleted.",
            "success",
          );
        } catch (err) {
          console.error("Failed to delete:", err);
          await Swal.fire(
            "Error",
            "Failed to delete record. Please try again.",
            "error",
          );
        }
      }
    }
  };

  console.log("selectedItems", selectedItems);

  return (
    <div className="mt-4 max-h-screen overflow-x-auto rounded-lg border border-gray-900 shadow scrollbar-thin dark:border-yellow-900">
      <table className="w-full table-auto border border-gray-900 text-left text-sm text-gray-700 dark:border-gray-500 dark:text-yellow-900">
        <thead className="sticky top-0 z-50 text-xs uppercase">
          <tr>
            {TableHeadTop.map((item, i) => (
              <th
                key={i}
                colSpan={item.span}
                className="border border-amber-500 bg-amber-500 px-6 py-3 font-medium text-gray-900 dark:border-yellow-900 dark:bg-yellow-900 dark:text-white"
              >
                {item.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-200 dark:divide-gray-500">
          {data && data.length > 0 ? (
            data.map((row, rowIndex) => (
              <tr
                key={row.id || rowIndex}
                className={clsx(
                  "text-xs text-gray-800 dark:text-gray-200",
                  isItemSelected(row.id)
                    ? "bg-gray-500/60 hover:bg-gray-500/60 dark:bg-neutral-500/50 dark:hover:bg-neutral-500/50"
                    : "cursor-pointer bg-white hover:bg-gray-300 dark:bg-gray-900 dark:hover:bg-gray-800",
                )}
                onClick={() => toggleItemSelection(row.id)}
              >
                {/* Actions */}
                <td
                  className="relative border border-gray-900 pr-2 dark:border-yellow-900"
                  onClick={(e) => e.stopPropagation()}
                >
                  <DropdownMenu
                    disabled={isItemSelected(row.id)}
                    className="left-14"
                  >
                    {["Approved", "Declined", "Edit", "Delete"].map(
                      (action) => (
                        <button
                          key={action}
                          onClick={(e) => {
                            e.stopPropagation();

                            if (
                              ["Delivered", "Approved", "Declined"].includes(
                                action,
                              )
                            ) {
                              handleStatusChange(row.id, action.toLowerCase());
                              handleStatus(row.id, action.toLowerCase());
                            } else if (action === "Edit") {
                              handleClick(row, "edit");
                            } else if (action === "Delete") {
                              handleClick(row, "delete");
                            }

                            setOpenDropdown(null);
                          }}
                          className={clsx(
                            "block w-full px-4 py-2 text-left text-sm hover:bg-neutral-700",
                            action === "Delete" &&
                              "bg-rose-500/30 text-white hover:bg-rose-500/80",
                          )}
                        >
                          {action}
                        </button>
                      ),
                    )}
                  </DropdownMenu>
                </td>

                {/* Status */}
                <td className="border border-gray-900 dark:border-yellow-900">
                  <button className={getStatusStyles(row.status?.status)}>
                    {row.status?.status || "Unknown"}
                  </button>
                </td>

                {/* Date */}
                <td className="text-wrap border border-gray-900 text-center text-xs dark:border-yellow-900">
                  <div className="text-nowrap">
                    <span className="font-bold text-teal-600">T: </span>
                    {row.date
                      ? new Date(row.date).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "No date"}
                  </div>
                  <div className="text-nowrap">
                    <span className="font-bold text-teal-600">V: </span>
                    {row.validityDate
                      ? new Date(row.validityDate).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : "No time"}
                  </div>
                </td>

                {/* Dealer */}
                <td className="border border-gray-900 p-2 dark:border-yellow-900">
                  {row.dealer.name || "-"}
                </td>
                {/* Dealer */}
                {/* Out Dealer */}
                <td className="border border-gray-900 p-2 dark:border-yellow-900">
                  {row.outDealerName || "-"} <br></br>
                  {row.phone || "-"}
                </td>
                {/*Out  Dealer */}

                {/* Product Name */}
                <td className="text-wrap border border-gray-900 text-center text-xs dark:border-yellow-900">
                  <div>
                    {row.price_details?.map((data, index) => (
                      <div
                        key={data.id}
                        className={clsx(
                          index > 0 ? "border-b border-gray-600" : "",
                        )}
                      >
                        <p>{data.product?.shortName || "-"}</p>
                        <p className="text-sm">
                          D.Price:{" "}
                          <span className="font-bold">
                            {data.dPrice || "N/A"}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                </td>

                {/* Customer Price & Qty */}
                <td className="text-wrap border border-gray-900 text-center text-sm dark:border-yellow-900">
                  <div>
                    {row.price_details?.map((data, index) => (
                      <div
                        key={data.id}
                        className={clsx(
                          index > 0 ? "border-b border-gray-600" : "",
                        )}
                      >
                        <p>
                          <span className="font-bold text-green-600">
                            {parseInt(data.qty)}x
                            {parseInt(data.cPrice) || "N/A"}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                </td>

                {/* Employee */}
                <td className="text-wrap border border-gray-900 text-center text-xs dark:border-yellow-900">
                  <div>{row.empId || "No employee"}</div>
                </td>

                {/* Note */}
                <td className="border border-gray-900 p-2 dark:border-yellow-900">
                  {row.note || "No notes"}
                </td>

                {/* Auth */}
                <td className="border border-gray-900 p-2 dark:border-yellow-900">
                  <p className="text-nowrap">C: {row.crBy || "Unknown"}</p>
                  <p className="text-nowrap"> A: {row.appBy || "-"}</p>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={TableHeadTop.length} className="py-4 text-center">
                No data available
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
