import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import DropdownMenu from "@/components/others/DropdownMenu.jsx";
import ChicksSalesService from "@/services/ChicksSaleService.js";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import useGenerateDealerBalance from "@/hooks/useGenerateDealerBalance.js";
import statusColors from "@/constant/statusColors.js";
import { ArrowPathIcon } from "@heroicons/react/24/solid";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { HiOutlineNewspaper } from "react-icons/hi";
import SpinnerSquare from "@/pages/chicks-sales/SpinnerSquare.jsx";

export default function ChicksSalesDataTable({
  initialData,
  selectedItems,
  setSelectedItems,
  loadDeliveries,
  isLoading,
  status,
  tableHeadTop,
  saleSummary,
}) {
  const [data, setData] = useState([]);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [openHeaderDropdown, setOpenHeaderDropdown] = useState(false);
  const navigate = useNavigate();
  const [hoveredDealerId, setHoveredDealerId] = useState(null);
  const [hoverTimeout, setHoverTimeout] = useState(null);

  // Use the dealer balance hook
  const { dealerBalance, loadingBalance, fetchDealerBalance } =
    useGenerateDealerBalance();

  // 🔹 Normalize chicks API into table-friendly structure
  useEffect(() => {
    if (!initialData) return;

    const transformed = initialData.map((item) => ({
      id: item.id,
      saleId: item.chicksId,
      sector: item.sector?.name || "No sector",
      deliveryDate: item.invoiceDate,
      note: item.note,
      totalAmount: item.totalAmount,
      dueAmount: item.dueAmount,
      paymentType: item.paymentType,
      discountType: item.discountType,
      saleType: item.saleType,
      crBy: item.crBy,
      othersCost: item.othersCost,
      discount: item.discount,
      fDiscount: item.fDiscount,
      vat: item.vat,
      employeeName: item.employee.employeeName,
      transportCost: item.transportCost,
      paymentStatus: item.paymentStatus,
      cZone: item.cZone?.zoneName,
      cBookingId: item.booking.cBookingId,
      appBy: item.appBy,
      deliveryBy: item.authBy,
      dealerBalance: item.dealerBalance,
      chicksBalance: item.chicksBalance,
      status: { status: item.status }, // keep same object shape
      receiverType: "dealer",
      dealerId: item.dealer?.id, // Add dealer ID for balance lookup
      routes: Array.isArray(item.routes) ? item.routes : [],
      mainDelivery: {
        dealer: {
          tradeName: item.dealer?.tradeName,
          phone: item.dealer?.phone,
          id: item.dealer?.id, // Ensure dealer ID is available
        },
        dAddress: item.dealer?.zoneName,
        road: { name: item.routes?.[0]?.name || "No road" },
        delivery_details: item.chicks_details?.map((d) => ({
          product: d.product,
          sQty: d.saleQty,
          salePrice: d.salePrice,
          invoiceName: d.invoiceName,
          recQty: d.dQty,
          dQty: d.dQty,
          batchNo: d.batchNo,
        })),
        driverInfo: null,
        helperInfo: null,
        vehicle: null,
      },
      chicks_returns: item.chicks_returns,
    }));

    setData(transformed);
  }, [initialData]);

  // Handle mouse enter for dealer info
  const handleDealerMouseEnter = (dealerId, hoverId) => {
    // Clear any existing timeout
    if (hoverTimeout) {
      clearTimeout(hoverTimeout);
      setHoverTimeout(null);
    }

    // Set timeout to fetch balance after a short delay
    const timeout = setTimeout(() => {
      setHoveredDealerId(hoverId);
      fetchDealerBalance(dealerId);
    }, 500);

    setHoverTimeout(timeout);
  };

  // Handle mouse leave for dealer info
  const handleDealerMouseLeave = () => {
    if (hoverTimeout) {
      clearTimeout(hoverTimeout);
      setHoverTimeout(null);
    }
    setHoveredDealerId(null);
  };

  // ----------------------------------Handle Status Change ----------------------------------------------
  const handleStatusChange = (rowId, newStatus, dealerId) => {
    const updatedData = data.map((row) =>
      row.id === rowId
        ? { ...row, status: { ...row.status, status: newStatus } }
        : row,
    );
    setData(updatedData);
    setOpenDropdown(null);
  };

  // ----------------------------------Handle Status ----------------------------------------------------
  const handleStatus = async (id, status, dealerId) => {
    if (!status) return;

    try {
      let balanceText = "";

      if (status === "approved") {
        const balance = await fetchDealerBalance(dealerId);
        balanceText = balance
          ? `Dealer balance: ${balance.current_balance}`
          : "Could not fetch dealer balance.";
      }

      const result = await Swal.fire({
        title: "Are you sure?",
        text: balanceText || `Do you want to ${status} this record?`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: `Yes, ${status} it!`,
        cancelButtonText: "Cancel",
      });

      if (result.isConfirmed) {
        const svc = new ChicksSalesService();
        await svc.updateStatus(id, status);

        // ✅ Update UI state only after confirmation & success
        handleStatusChange(id, status, dealerId);

        if (typeof loadDeliveries === "function") {
          await loadDeliveries();
          toast.success(`Status ${status} updated successfully.`);
        }

        await Swal.fire(
          "Updated!",
          `The record has been ${status}.`,
          "success",
        );
      }
    } catch (err) {
      console.error(`Failed to process ${status}:`, err);
      toast.error(`Failed to ${status} record. Please try again.`);
      await Swal.fire(
        "Error",
        `Failed to ${status} record. Please try again.`,
        "error",
      );
    }
  };

  const handleBulkStatusChange = async (status) => {
    if (!selectedItems || selectedItems.length === 0) return;

    try {
      const result = await Swal.fire({
        title: "Are you sure?",
        text: `Do you want to ${status.toLowerCase()} ${selectedItems.length} selected records?`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: `Yes, ${status.toLowerCase()} them!`,
        cancelButtonText: "Cancel",
      });

      if (!result.isConfirmed) return;

      const svc = new ChicksSalesService();

      for (const id of selectedItems) {
        const row = data.find((r) => r.id === id);
        await svc.updateStatus(id, status.toLowerCase());
      }

      // ✅ Update UI only after all confirmed & API success
      const updatedData = data.map((row) =>
        selectedItems.includes(row.id)
          ? { ...row, status: { ...row.status, status: status.toLowerCase() } }
          : row,
      );

      setData(updatedData);
      setSelectedItems([]);
      setOpenHeaderDropdown(false);

      if (typeof loadDeliveries === "function") {
        await loadDeliveries();
      }

      toast.success(
        `Status updated to ${status.toLowerCase()} for ${selectedItems.length} records.`,
      );

      await Swal.fire(
        "Updated!",
        `${selectedItems.length} records have been ${status.toLowerCase()}.`,
        "success",
      );
    } catch (err) {
      console.error(`Bulk ${status} failed:`, err);
      toast.error(`Failed to ${status.toLowerCase()} selected records.`);
    }
  };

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

  const TableHeadTop = [
    {
      label: (
        <DropdownMenu align="right" className="left-4">
          {status?.map((s) => (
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
                "block w-full px-4 py-2 text-left text-sm hover:bg-neutral-700",
                s === "cancelled" &&
                  "bg-red-500 hover:bg-red-600 dark:bg-red-900/30 dark:hover:bg-red-800/80",
              )}
            >
              {s === "cancelled"
                ? "Selected Cancelled"
                : `Selected to ${s.toLowerCase()}`}
            </button>
          ))}
        </DropdownMenu>
      ),
      span: 1,
    },
    ...tableHeadTop,
  ];

  const toggleItemSelection = (itemId) => {
    setSelectedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId],
    );
  };

  const isItemSelected = (itemId) => selectedItems?.includes(itemId);

  const getStatusStyles = (status) => {
    const statusKey = status?.toLowerCase() || "default";
    const colors = statusColors[statusKey] || statusColors.default;
    return `inset-ring mx-auto block rounded-full px-2 capitalize py-1 text-xs font-medium ${colors.ring} ${colors.bg} ${colors.text}`;
  };

  const handleView = (row) => {
    navigate(`/chicks-orders/${encodeURIComponent(row.id)}`);
    setOpenDropdown(null);
  };

  const handleDestory = async (row, action) => {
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
          const svc = new ChicksSalesService();
          await svc.delete(row?.id);

          if (typeof loadDeliveries === "function") {
            await loadDeliveries();
          } else {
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

  console.log("data", data);

  return (
    <div className="mt-4 flex max-h-screen flex-col overflow-hidden rounded-lg border border-yellow-500 shadow dark:border-yellow-900">
      <div className="relative flex shrink-0 flex-wrap items-center justify-between gap-3 bg-white px-4 py-5 dark:bg-slate-900">
        <h1 className="text-2xl font-semibold">Chicks Sales Table</h1>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {saleSummary && (
            <>
              <span className="rounded-lg bg-indigo-600/90 px-3 py-1 text-sm font-medium text-white">
                Total Sales: {saleSummary.saleCount}
              </span>
              <span className="rounded-lg bg-info-700/90 px-3 py-1 text-sm font-semibold text-white">
                Total Sales Qty: {saleSummary.totalSaleQty}
              </span>
            </>
          )}
          <ArrowPathIcon
            onClick={() => loadDeliveries()}
            className={clsx(
              "h-8 w-8 cursor-pointer text-yellow-500",
              isLoading && "animate-spin",
            )}
          />
        </div>
        {isLoading && (
          <div className="flex w-full justify-center xl:absolute xl:left-1/2 xl:w-auto xl:-translate-x-1/2">
            <SpinnerSquare gradient />
          </div>
        )}
      </div>
      <div className="min-h-0 overflow-auto scrollbar-thin">
        <table className="w-full table-auto border border-yellow-500 text-left text-sm text-gray-700 dark:border-gray-500 dark:text-yellow-900">
          <thead className="sticky top-0 z-50 text-xs uppercase">
            <tr>
              {TableHeadTop.map((item, i) => (
                <th
                  key={i}
                  colSpan={item.span}
                  className="border border-amber-500 bg-amber-500 px-6 py-3 font-medium dark:border-yellow-900 dark:bg-yellow-900 dark:text-white"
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
                    className="relative border border-yellow-500 pr-2 dark:border-yellow-900"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <DropdownMenu
                      disabled={isItemSelected(row.id)}
                      className="left-10"
                    >
                      <Renderer
                        permissions={[
                          permissions.chicksSale.invoiceChallanChicks,
                        ]}
                      >
                        <button
                          className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-amber-400 hover:bg-yellow-900/40"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (
                              row.status?.status?.toLowerCase() !== "approved"
                            ) {
                              toast.error(
                                "Order must be approved before generating an invoice!",
                              );
                              return;
                            }
                            const order = initialData.find(
                              (item) => item.id === row.id,
                            );
                            if (!order) return;
                            localStorage.setItem(
                              "chicksOrder",
                              JSON.stringify(order),
                            );
                            navigate(`/chicks-order-invoice?id=${row.id}`);
                          }}
                        >
                          <HiOutlineNewspaper size={16} /> Invoice / Challan
                        </button>
                      </Renderer>
                      {["Approved", "Declined", "View", "Delete"].map(
                        (action) => (
                          <button
                            key={action}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (
                                action === "Approved" ||
                                action === "Declined"
                              ) {
                                handleStatus(
                                  row.id,
                                  action.toLowerCase(),
                                  row.dealerId,
                                );
                              } else if (action === "View") {
                                handleView(row);
                              } else if (action === "Delete") {
                                handleDestory(row, "delete");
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
                  <td className="border border-yellow-500 dark:border-yellow-900">
                    <button className={getStatusStyles(row.status?.status)}>
                      {row.status?.status || "Unknown"}
                    </button>
                  </td>

                  {/* Sector & Date */}
                  <td className="text-wrap border border-yellow-500 text-center text-sm font-bold dark:border-yellow-900">
                    <div>
                      <p className="text-gray-600 dark:text-gray-200">
                        {row.saleId || "No time"}
                      </p>
                      <p className="">{row.sector || "No sector"}</p>
                      <p className="font-bold">
                        {row.deliveryDate || "No date"}
                      </p>
                      <p className="text-gray-600 dark:text-gray-200">
                        {row.cZone || "No zone"}
                      </p>
                      {row.cBookingId && (
                        <p className="text-gray-600 dark:text-gray-200">
                          B: {row.cBookingId || "No booking id"}
                        </p>
                      )}
                    </div>
                  </td>

                  {/* Dealer */}
                  <td className="border border-yellow-500 dark:border-yellow-900">
                    <div className="mt-1 flex items-center rounded bg-cyan-600/20 p-2 font-bold">
                      <p>Feed Bal: {row?.dealerBalance || "00.00"}</p>
                      <span className="mx-1">|</span>
                      <p>Chicks Bal: {row?.chicksBalance || "00.00"}</p>
                    </div>
                    <div
                      className="relative"
                      onMouseEnter={() =>
                        handleDealerMouseEnter(row.dealerId, row.id)
                      }
                      onMouseLeave={handleDealerMouseLeave}
                    >
                      <div className="p-2">
                        <p className="pb-2">
                          {row.mainDelivery?.dealer?.tradeName ||
                            "Unknown dealer"}
                          , ({row.mainDelivery?.dealer?.phone || "No phone"}),{" "}
                          {row.mainDelivery?.dAddress || "No address"}
                        </p>

                        {/* Delivery details */}
                        {row.mainDelivery?.delivery_details?.map(
                          (detail, i) => {
                            const qty = parseFloat(detail.sQty || 0);
                            const salep = parseFloat(detail.salePrice || 0);
                            const boxCount =
                              qty /
                              parseFloat(detail.product?.sizeOrWeight || 1);

                            return (
                              <p
                                key={i}
                                className="text-gray-800 dark:text-gray-100"
                              >
                                {detail?.invoiceName !==
                                  detail?.product?.productName && (
                                  <span className="mr-0.5 rounded-full bg-rose-700 px-1 text-white">
                                    c
                                  </span>
                                )}
                                {detail?.invoiceName ||
                                  detail.product?.shortName}{" "}
                                {detail.batchNo}-[S: {qty}*{salep}/- (
                                {boxCount.toFixed(1)} Box)]
                              </p>
                            );
                          },
                        )}

                        {/* ✅ Total Sale & Total Box */}
                        {row.mainDelivery?.delivery_details?.length > 0 &&
                          (() => {
                            const totals =
                              row.mainDelivery.delivery_details.reduce(
                                (acc, detail) => {
                                  const qty = parseFloat(detail.sQty || 0);
                                  const box =
                                    qty /
                                    parseFloat(
                                      detail.product?.sizeOrWeight || 1,
                                    );
                                  acc.sale += qty;
                                  acc.box += box;
                                  return acc;
                                },
                                { sale: 0, box: 0 },
                              );

                            return (
                              <div className="mt-2 text-base font-semibold text-blue-700 dark:text-blue-300">
                                Total Sale: {totals.sale} | Total Box:{" "}
                                {totals.box.toFixed(1)}
                              </div>
                            );
                          })()}

                        {row.chicks_returns?.length > 0 && (
                          <div className="mt-2 border-t pt-2 text-sm font-semibold text-rose-700 dark:text-rose-500">
                            {row.chicks_returns.map((ret, index) => {
                              const product = ret.product;
                              const totalQty = ret.return_qty;
                              const totalBox = ret.return_box_qty;

                              return (
                                <div key={index} className="mb-1">
                                  {`${product.productName} [S: ${totalQty} (${totalBox} Box)]`}
                                </div>
                              );
                            })}

                            {/* Optional: show totals */}
                            <div className="mt-1 text-base font-semibold text-blue-700 dark:text-blue-300">
                              Total Return :{" "}
                              {row.chicks_returns.reduce(
                                (sum, r) => sum + r.return_qty,
                                0,
                              )}{" "}
                              | Total Box:{" "}
                              {row.chicks_returns
                                .reduce((sum, r) => sum + r.return_box_qty, 0)
                                .toFixed(2)}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Dealer Balance Tooltip */}
                      {hoveredDealerId === row.id && (
                        <div className="absolute left-1 top-full z-50 mt-1 w-64 rounded-md bg-green-500 p-3 text-sm text-white shadow-lg">
                          <div className="absolute -top-2 left-4 h-4 w-4 rotate-45 bg-green-500"></div>

                          <div className="font-semibold">Balance Status</div>
                          {loadingBalance ? (
                            <div>Loading balance...</div>
                          ) : dealerBalance !== null &&
                            dealerBalance !== "Unavailable" ? (
                            <div>
                              <div>
                                Feed Balance:{" "}
                                {dealerBalance?.current_balance || 0}
                              </div>
                              <div>
                                Chicks Balance:{" "}
                                {dealerBalance?.chicksCurrentBalance || 0}
                              </div>
                            </div>
                          ) : (
                            <div>Balance unavailable</div>
                          )}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Amount */}
                  <td className="border border-yellow-500 dark:border-yellow-900">
                    <div>
                      <p className="p-2">
                        <p className="font-bold">
                          Total: {row.totalAmount || 0}{" "}
                        </p>
                        <p className="font-bold text-red-600">
                          Due: {row.dueAmount || 0}
                        </p>
                      </p>
                    </div>
                  </td>

                  {/* Payment Status */}
                  <td className="border border-yellow-500 p-2 dark:border-yellow-900">
                    <p className="pt-2">
                      <button className={getStatusStyles(row?.paymentStatus)}>
                        {row?.paymentStatus || "Unknown"}
                      </button>
                    </p>
                  </td>

                  {/* Cost */}
                  <td className="border border-yellow-500 p-2 dark:border-yellow-900">
                    <p className="font-bold">
                      T,C:{" "}
                      {row.transportCost === 0 ? "0.00" : row.transportCost}
                    </p>
                    {row.othersCost && row.othersCost[1] > 0 && (
                      <p className="font-bold text-rose-500">
                        O,C: {row.othersCost[0]}
                        {" - "}
                        {row.othersCost[1]}
                      </p>
                    )}
                  </td>

                  {/* Sales Person */}
                  <td className="border border-yellow-500 p-2 dark:border-yellow-900">
                    {row.employeeName || "No person"}
                  </td>

                  {/* Routes */}
                  <td className="border border-yellow-500 p-2 dark:border-yellow-900">
                    {Array.isArray(row.routes) && row.routes.length > 0 ? (
                      row.routes.length === 1 ? (
                        // ✅ Single route
                        <span className="inline-block text-nowrap rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800 dark:bg-blue-900 dark:text-blue-100">
                          {row.routes[0]?.name}
                        </span>
                      ) : (
                        // ✅ Multiple routes
                        <div className="flex flex-col gap-1">
                          {row.routes.map((r) => (
                            <span
                              key={r.id}
                              className="inline-block rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800 dark:bg-blue-900 dark:text-blue-100"
                            >
                              {r.name}
                            </span>
                          ))}
                        </div>
                      )
                    ) : (
                      // ✅ Fallback (if no routes)
                      <span className="text-gray-500">No route</span>
                    )}
                  </td>

                  {/* Note */}
                  <td className="border border-yellow-500 p-2 dark:border-yellow-900">
                    {row.note || "No note"}
                  </td>

                  {/* Auth */}
                  <td className="border border-yellow-500 p-2 dark:border-yellow-900">
                    <p className="flex flex-col gap-2">
                      <span>C: {row.crBy || "Unknown"}</span>
                      <span>A: {row.appBy || "-"}</span>
                      <span>D: {row.deliveryBy || "-"}</span>
                    </p>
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
    </div>
  );
}
