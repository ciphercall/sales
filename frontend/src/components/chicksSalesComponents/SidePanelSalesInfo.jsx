import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import SlideInSidePanel from "@/components/ui/SlideInSidePanel.jsx";
import {
  ArrowPathIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";
import { PencilSquareIcon } from "@heroicons/react/16/solid";
import statusColors from "@/constant/statusColors.js";

// Services
import ChicksSalesService from "@/services/ChicksSaleService.js";
import ChicksDeliveryService from "@/services/ChicksDeliveryService.js";
import { sectorLabel } from "@/services/SectorService";
import Swal from "sweetalert2";
import { toast } from "react-toastify";

// Service instances
const chicksSalesService = new ChicksSalesService();
const chicksDeliveryService = new ChicksDeliveryService();

const headData = [
  { label: "Sales Point & Route", key: "salesPoint" },
  { label: "Dealer Name", key: "name" },
  { label: "Product Details", key: "product" },
  { label: "Status", key: "status" },
  { label: "Total Amount", key: "price" },
  { label: "", key: "action" },
];

export default function SidePanelSalesInfo({
  setAllEdit,
  setSelectedBookingDetails,
  checkoutLoading,
  resetForm,
  setAddProducts,
  allEdit,
  setSubDeliveries,
  setSelectedUnit,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [salesData, setSalesData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [openStatusId, setOpenStatusId] = useState(null);

  const dropdownRef = useRef(null);

  const toggleStatusDropdown = (id) => {
    setOpenStatusId((prev) => (prev === id ? null : id));
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpenStatusId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Memoized filtered sales data - now only pending
  const filteredSales = useMemo(() => {
    if (!salesData) return [];

    let pendingSales = salesData.filter((sale) => sale.status === "pending");

    if (!searchTerm) return pendingSales;

    const search = searchTerm.toLowerCase();
    return pendingSales.filter((sale) => {
      return (
        sale.sector?.name?.toLowerCase().includes(search) ||
        sale.dealer?.tradeName?.toLowerCase().includes(search) ||
        sale.status?.toLowerCase().includes(search) ||
        sale.totalAmount?.toString().includes(search) ||
        (Array.isArray(sale.routes)
          ? sale.routes.some((route) =>
              route?.name?.toLowerCase().includes(search),
            )
          : sale.routes?.name?.toLowerCase().includes(search)) ||
        sale.chicks_details?.some((chick) =>
          `${chick.invoiceName} ${chick.saleQty} ${chick.salePrice}`
            .toLowerCase()
            .includes(search),
        )
      );
    });
  }, [salesData, searchTerm]);

  const salesTotals = useMemo(
    () =>
      filteredSales.reduce(
        (totals, sale) => {
          const quantity = (sale.chicks_details || []).reduce(
            (sum, chick) => sum + (Number(chick.saleQty) || 0),
            0,
          );

          totals.quantity += quantity;
          totals.amount +=
            Number(String(sale.totalAmount || 0).replace(/,/g, "")) || 0;
          return totals;
        },
        { quantity: 0, amount: 0 },
      ),
    [filteredSales],
  );

  // Fetch sales data
  const fetchSalesData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await chicksSalesService.getAll();
      setSalesData([...(data.mergedData || [])]);
      console.log("salesDataasdfsadasd", data);
    } catch (error) {
      console.error("Failed to fetch sales data:", error);
      setSalesData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch data only when panel opens
  useEffect(() => {
    if (isOpen) {
      fetchSalesData();
    }
  }, [isOpen, fetchSalesData]);

  // Handle checkout loading refresh
  useEffect(() => {
    if (checkoutLoading && isOpen) {
      fetchSalesData();
    }
  }, [checkoutLoading, isOpen, fetchSalesData]);

  // Fetch delivery info when editing
  useEffect(() => {
    const fetchSaleData = async () => {
      if (allEdit) {
        try {
          const saleData = await chicksDeliveryService.getSaleAccroding(
            allEdit.id,
          );

          let subDeliveriesToSet = [];
          if (Array.isArray(saleData)) {
            subDeliveriesToSet = saleData
              .filter((delivery) => delivery.receiverType === "sub")
              .map((delivery) => ({
                id: delivery.id,
                name: delivery.recName,
                phone: delivery.recPhone,
                address: delivery.dAddress,
                route: delivery.road?.id || "",
                receiverType: delivery.receiverType,
                products: (delivery.delivery_details || []).map((detail) => ({
                  productId: detail.product?.id,
                  productname:
                    detail.product?.productName || detail.invoiceName,
                  quantity: detail.sQty,
                  batchNo: detail.batchNo,
                })),
              }));
          }
          setSubDeliveries(subDeliveriesToSet);
        } catch (error) {
          console.error("Failed to fetch sale data:", error);
          setSubDeliveries([]);
        }
      } else {
        setSubDeliveries([]);
      }
    };

    if (allEdit) {
      fetchSaleData();
    }
  }, [allEdit, setSubDeliveries]);

  const handleSelect = (data) => {
    resetForm();
    setAddProducts([]);
    setSelectedBookingDetails(null);
    setAllEdit(data);
    setSelectedUnit({
      // `Name (code)` so the selected sector keeps its canonical code in the
      // sales form header and anywhere the option label is shown.
      label: sectorLabel(data.sector),
      value: data.sector?.id,
    });
    setIsOpen(false);
  };

  const handleRefresh = () => {
    fetchSalesData();
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleStatus = async (id, status, dealerId) => {
    if (!status) return;

    try {
      let balanceText = "";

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
    } catch {}
  };

  return (
    <SlideInSidePanel
      title="Sales Info"
      buttonClassName="top-1/3 -right-5"
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      poweredBy="sales"
    >
      <div className="bg-accent top-1/4 mt-4 rounded-md shadow">
        {/* Header with refresh + search */}
        <div className="flex items-center justify-between gap-2 p-4 text-amber-500 hover:cursor-pointer hover:text-amber-600">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">Sales Info</h1>
            <ArrowPathIcon
              onClick={handleRefresh}
              className={clsx(
                "h-10 w-10 cursor-pointer p-2",
                loading && "animate-spin",
              )}
            />
          </div>
          <div className="relative flex-1">
            <input
              className="w-full rounded-md border border-slate-300 px-2 py-1.5 pl-8 text-sm dark:border-slate-400 dark:bg-slate-800 dark:text-gray-200"
              placeholder="Search sales..."
              type="text"
              value={searchTerm}
              onChange={handleSearchChange}
            />
            <MagnifyingGlassIcon className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
          </div>
        </div>

        {/* Scrollable table */}
        <div className="max-h-[calc(100vh-250px)] min-h-[calc(100vh-250px)] overflow-auto">
          <table className="w-full table-auto">
            <thead className="sticky top-0 z-10 bg-gray-400 dark:bg-gray-600">
              <tr>
                {headData.map((head, index) => (
                  <th
                    key={index}
                    className="p-2 text-left text-xs font-semibold"
                  >
                    {head.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-xs">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={headData.length} className="p-4 text-center">
                    {searchTerm
                      ? "No matching sales found."
                      : "No sales data available."}
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale, index) => (
                  <tr
                    key={index}
                    className="border-b hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <td className="p-2">
                      <p className="font-bold">
                        {" "}
                        {sale.sector?.name.split(" ")[0] || "N/A"}
                      </p>
                      <p className="flex flex-col text-nowrap font-bold text-teal-500">
                        {sale.routes?.map((route, index) => (
                          <span key={index}>
                            {route.name || "N/A"}
                            {index < sale.routes.length - 1 ? ", " : ""}
                          </span>
                        ))}
                      </p>
                    </td>
                    <td className="p-2">{sale.dealer?.tradeName || "N/A"}</td>
                    <td className="text-nowrap p-2">
                      {sale.chicks_details?.map((chick, chickIndex) => (
                        <div className="flex gap-2" key={chickIndex}>
                          <p>
                            {chick.invoiceName} = ({chick.saleQty} x{" "}
                            {chick.salePrice})
                          </p>
                        </div>
                      )) || "No products"}
                      <p className="font-bold text-teal-500">
                        Total Qty:{"-> "}
                        {sale.chicks_details
                          ?.map((chick) => chick.saleQty)
                          .reduce((a, b) => Number(a) + Number(b), 0)}
                      </p>
                    </td>
                    {/*<td className="p-2">*/}
                    {/*  <span*/}
                    {/*    className={clsx(*/}
                    {/*      "inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1",*/}
                    {/*      statusColors[sale.status]?.bg ||*/}
                    {/*        statusColors.default.bg,*/}
                    {/*      statusColors[sale.status]?.text ||*/}
                    {/*        statusColors.default.text,*/}
                    {/*      statusColors[sale.status]?.ring ||*/}
                    {/*        statusColors.default.ring,*/}
                    {/*    )}*/}
                    {/*  >*/}
                    {/*    {sale.status.charAt(0).toUpperCase() +*/}
                    {/*      sale.status.slice(1)}*/}
                    {/*  </span>*/}
                    {/*</td>*/}
                    <td className="relative p-2">
                      <div
                        ref={openStatusId === sale.id ? dropdownRef : null}
                        className="relative inline-block text-left"
                      >
                        {/* Status Badge (Click to Open) */}
                        <button
                          type="button"
                          onClick={() => toggleStatusDropdown(sale.id)}
                          className={clsx(
                            "inline-flex cursor-pointer items-center rounded-full px-2 py-1 text-xs font-medium ring-1",
                            statusColors[sale.status]?.bg ||
                              statusColors.default.bg,
                            statusColors[sale.status]?.text ||
                              statusColors.default.text,
                            statusColors[sale.status]?.ring ||
                              statusColors.default.ring,
                          )}
                        >
                          {sale.status.charAt(0).toUpperCase() +
                            sale.status.slice(1)}
                        </button>

                        {/* Dropdown */}
                        {openStatusId === sale.id && (
                          <div className="ring-black absolute right-0 z-20 mt-3 w-20 rounded-md bg-red-500 text-white shadow-lg ring-1 ring-opacity-5 dark:bg-rose-900">
                            <div className="ark:hover:bg-rose-700/50 absolute -top-2 right-3 h-4 w-4 rotate-45 bg-red-500 dark:bg-rose-900"></div>
                            <div className="py-1 text-xs font-semibold">
                              {["declined"].map((statusOption) => (
                                <button
                                  key={statusOption}
                                  onClick={() => {
                                    setOpenStatusId(null);
                                    handleStatus(
                                      sale.id,
                                      statusOption,
                                      sale.dealer?.id,
                                    );
                                  }}
                                  className="block w-full px-3 py-1.5 text-left"
                                >
                                  {statusOption.charAt(0).toUpperCase() +
                                    statusOption.slice(1)}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="font-bold text-teal-500">
                      {sale.totalAmount || 0} /-
                    </td>
                    <td className="py-2 pr-4">
                      <PencilSquareIcon
                        onClick={() => handleSelect(sale)}
                        className="h-5 w-5 cursor-pointer hover:text-amber-600"
                        title="Edit sale"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-3 border-t border-slate-200 bg-slate-50/90 dark:border-slate-600 dark:bg-slate-800/80">
          <div className="border-r border-slate-200 px-3 py-2 dark:border-slate-600">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Total Sales
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
              {filteredSales.length}
            </p>
          </div>
          <div className="border-r border-slate-200 px-3 py-2 dark:border-slate-600">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Total Quantity
            </p>
            <p className="mt-0.5 text-sm font-bold text-teal-600 dark:text-teal-400">
              {salesTotals.quantity.toLocaleString("en-US")}
            </p>
          </div>
          <div className="px-3 py-2 text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Total Amount
            </p>
            <p className="mt-0.5 text-base font-extrabold text-emerald-700 dark:text-emerald-400">
              {salesTotals.amount.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              /-
            </p>
          </div>
        </div>

        {/* Footer with spinner */}
        <div className="flex items-center justify-between border-t p-2 text-xs text-gray-500 dark:text-gray-400">
          <span>
            Showing {filteredSales.length} of {salesData.length} sales
            {searchTerm && ` matching "${searchTerm}"`}
          </span>
          {loading && (
            <div className="flex items-center gap-1">
              <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-amber-500"></div>
              <span>Updating...</span>
            </div>
          )}
        </div>
      </div>
    </SlideInSidePanel>
  );
}
