
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
  FiPlus,
  FiSearch,
  FiRefreshCw,
  FiEye,
  FiEdit,
  FiTrash2,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiChevronDown,
  FiDollarSign,
  FiX,
  FiShield,
  FiClock,
  FiAlertCircle,
  FiLoader,
  FiFileText,
} from "react-icons/fi";

import ExpenditureVoucherService from "@/services/ExpenditureVoucherService.js";
import CompanyService from "@/services/CompanyService.js";
import SectorService from "@/services/SectorService.js";
import DealerService from "@/services/DealerService.js";
import EmployeeService from "@/services/EmployeeService.js";
import { FiImage } from "react-icons/fi";

import {
  getExpenditureImagesByIds,
} from "@/services/ExpenditureImageService.js";

const service = new ExpenditureVoucherService();

const companyService = new CompanyService();
const sectorService = new SectorService();
const dealerService = new DealerService();
const employeeService = new EmployeeService();

const initialFilters = {
  search: "",
  companyId: "",
  sectorId: "",
  status: "",
  partyType: "",
  partyId: "",
  startDate: "",
  endDate: "",
};

const initialDropdowns = {
  companies: [],
  sectors: [],
  dealers: [],
  employees: [],
};

const money = (value) =>
  Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const normalizeStatus = (status) =>
  String(status || "draft").toLowerCase();

const inputClass =
  "h-10 w-full rounded-lg border border-slate-300 " +
  "bg-white px-3 text-sm outline-none " +
  "focus:border-indigo-500 focus:ring-2 " +
  "focus:ring-indigo-500/10 " +
  "dark:border-slate-700 dark:bg-slate-900 " +
  "dark:text-slate-100";

const getStatusClass = (status) => {
  const classes = {
    draft:
      "bg-slate-100 text-slate-700 ring-slate-200 " +
      "dark:bg-slate-700 dark:text-slate-100 dark:ring-slate-600",

    approved:
      "bg-emerald-100 text-emerald-700 ring-emerald-200 " +
      "dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-700",

    declined:
      "bg-red-100 text-red-700 ring-red-200 " +
      "dark:bg-red-500/20 dark:text-red-300 dark:ring-red-700",

    pending:
      "bg-amber-100 text-amber-700 ring-amber-200",
  };

  return (
    classes[normalizeStatus(status)] ||
    "bg-slate-100 text-slate-700 ring-slate-200"
  );
};

// Supports array, Axios response and Laravel pagination.
const extractList = (response, depth = 0) => {
  if (Array.isArray(response)) {
    return response;
  }

  if (!response || typeof response !== "object" || depth > 5) {
    return [];
  }

  const keys = [
    "mergedData",
    "data",
    "items",
    "results",
    "rows",
    "list",
  ];

  for (const key of keys) {
    const value = response[key];

    if (Array.isArray(value)) {
      return value;
    }

    if (value && typeof value === "object") {
      const nested = extractList(value, depth + 1);

      if (nested.length) {
        return nested;
      }
    }
  }

  return [];
};

const makeOptions = (
  records,
  idKeys,
  nameKeys,
  fallback
) => {
  const unique = new Map();

  extractList(records).forEach((item) => {
    const id = idKeys
      .map((key) => item?.[key])
      .find(
        (value) =>
          value !== null &&
          value !== undefined &&
          value !== ""
      );

    const name = nameKeys
      .map((key) => item?.[key])
      .find(
        (value) =>
          value !== null &&
          value !== undefined &&
          String(value).trim() !== ""
      );

    if (id === null || id === undefined || id === "") {
      return;
    }

    unique.set(String(id), {
      value: String(id),
      label: String(name ?? `${fallback} #${id}`),
    });
  });

  return [...unique.values()].sort((a, b) =>
    a.label.localeCompare(b.label)
  );
};

export default function ExpenedDesertIndex() {
  const navigate = useNavigate();

  const [filters, setFilters] = useState({
    ...initialFilters,
  });

  const [appliedFilters, setAppliedFilters] = useState({
    ...initialFilters,
  });

  const [dropdowns, setDropdowns] = useState({
    ...initialDropdowns,
  });

  const [dropdownLoading, setDropdownLoading] = useState(true);
const [voucherImages, setVoucherImages] = useState({});

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [meta, setMeta] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
  });

  const [statusModal, setStatusModal] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [statusSaving, setStatusSaving] = useState(false);

  // -----------------------------------
  // Load Dropdown Data
  // -----------------------------------
  useEffect(() => {
    let active = true;

    const loadDropdowns = async () => {
      setDropdownLoading(true);

      const tasks = [
        {
          key: "companies",
          label: "Company",
          load: () => companyService.getComList(),
          ids: ["id", "companyId"],
          names: ["nameEn", "companyName", "name"],
        },
        {
          key: "sectors",
          label: "Sector",
          load: () => sectorService.getSectorFilterList(),
          ids: ["id", "sectorId"],
          names: ["name", "sectorName"],
        },
        {
          key: "dealers",
          label: "Dealer",
          load: () => dealerService.getDealList(),
          ids: ["id", "dealerId"],
          names: ["tradeName", "dealerName", "dealerCode"],
        },
        {
          key: "employees",
          label: "Employee",
          load: () => employeeService.getSalesEmpList(),
          ids: ["employeeId", "id"],
          names: ["employeeName", "name"],
        },
      ];

      const results = await Promise.allSettled(
        tasks.map((task) => task.load())
      );

      if (!active) return;

      const nextDropdowns = {
        ...initialDropdowns,
      };

      const failed = [];

      results.forEach((result, index) => {
        const task = tasks[index];

        if (result.status === "fulfilled") {
          nextDropdowns[task.key] = makeOptions(
            result.value,
            task.ids,
            task.names,
            task.label
          );
        } else {
          failed.push(task.label);

          console.error(
            `${task.label} dropdown error:`,
            result.reason
          );
        }
      });

      setDropdowns(nextDropdowns);
      setDropdownLoading(false);

      if (failed.length) {
        toast.warning(
          `Some filters could not load: ${failed.join(", ")}`
        );
      }
    };

    loadDropdowns();

    return () => {
      active = false;
    };
  }, []);

  // -----------------------------------
  // Fetch Expenditure Vouchers
  // -----------------------------------
  const fetchData = useCallback(async () => {
    setLoading(true);

    try {
      const response = await service.getAll(
        appliedFilters.search,
        appliedFilters.companyId,
        appliedFilters.sectorId,
        appliedFilters.status,
        appliedFilters.partyType,
        appliedFilters.partyId,
        appliedFilters.startDate,
        appliedFilters.endDate,
        page,
        limit
      );


const voucherRows = Array.isArray(response?.mergedData)
  ? response.mergedData
  : [];

setRows(voucherRows);

// Fetch images in one request for current page.
try {
  const voucherIds = voucherRows.map((row) => row.id);

  const images = await getExpenditureImagesByIds(
    voucherIds
  );

  setVoucherImages(images);
} catch (imageError) {
  console.error(
    "Expenditure images failed:",
    imageError
  );

  setVoucherImages({});
}


      setMeta({
        current_page: response?.meta?.current_page || page,
        last_page: response?.meta?.last_page || 1,
        total: response?.total || 0,
      });
    } catch (error) {
      console.error(
        "Expenditure list error:",
        error?.response?.data || error
      );

      toast.error(
        error?.response?.data?.message ||
          "Failed to load expenditure vouchers."
      );

      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, page, limit]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // -----------------------------------
  // Dropdown Options
  // -----------------------------------
  const partyOptions = useMemo(() => {
    if (filters.partyType === "Dealer") {
      return dropdowns.dealers;
    }

    if (filters.partyType === "Employee") {
      return dropdowns.employees;
    }

    return [];
  }, [
    filters.partyType,
    dropdowns.dealers,
    dropdowns.employees,
  ]);

  // -----------------------------------
  // Filter Functions
  // -----------------------------------
  const changeFilter = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handlePartyTypeChange = (value) => {
    setFilters((previous) => ({
      ...previous,
      partyType: value,
      partyId: "",
    }));
  };

  const handleSearch = (event) => {
    event?.preventDefault();

    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      toast.error("Start Date cannot exceed End Date.");
      return;
    }

    setPage(1);
    setAppliedFilters({ ...filters });
  };

  const handleReset = () => {
    setFilters({ ...initialFilters });
    setAppliedFilters({ ...initialFilters });
    setPage(1);
  };

  // -----------------------------------
  // Delete
  // -----------------------------------
  const handleDelete = async (row) => {
    if (normalizeStatus(row.status) !== "draft") {
      toast.error("Only draft vouchers can be deleted.");
      return;
    }

    const confirmed = window.confirm(
      `Delete expenditure voucher ${row.voucherNo}?`
    );

    if (!confirmed) return;

    setActionId(row.id);

    try {
      await service.delete(row.id);
      await fetchData();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Failed to delete expenditure voucher."
      );
    } finally {
      setActionId(null);
    }
  };

  // -----------------------------------
  // Status Modal Functions
  // -----------------------------------
  const openStatusModal = (row) => {
    if (statusSaving) return;

    setStatusModal(row);
    setSelectedStatus(normalizeStatus(row.status));
  };

  const closeStatusModal = () => {
    if (statusSaving) return;

    setStatusModal(null);
    setSelectedStatus("");
  };

  const handleStatusUpdate = async () => {
    if (!statusModal || statusSaving) return;

    const currentStatus = normalizeStatus(
      statusModal.status
    );

    if (selectedStatus === currentStatus) {
      closeStatusModal();
      return;
    }

    if (
      !["draft", "approved", "declined"].includes(
        selectedStatus
      )
    ) {
      toast.error("Invalid voucher status.");
      return;
    }

    setStatusSaving(true);

    try {
      const response = await service.updateStatus(
        statusModal.id,
        selectedStatus
      );

      if (response?.success === false) {
        throw new Error(
          response?.message ||
            "Failed to update voucher status."
        );
      }

      toast.success(
        response?.message ||
          "Voucher status updated successfully."
      );

      setStatusModal(null);
      setSelectedStatus("");

      await fetchData();
    } catch (error) {
      const validationErrors =
        error?.response?.data?.errors;

      const message = validationErrors
        ? Object.values(validationErrors)
            .flat()
            .join(", ")
        : error?.response?.data?.message ||
          error?.message ||
          "Failed to update voucher status.";

      toast.error(message);
    } finally {
      setStatusSaving(false);
    }
  };

  // -----------------------------------
  // Summary
  // -----------------------------------
  const totalAmount = useMemo(
    () =>
      rows.reduce(
        (total, row) =>
          total + Number(row.netAmount || 0),
        0
      ),
    [rows]
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 text-slate-800 dark:bg-slate-950 dark:text-slate-100 md:p-6">
      <div className="mx-auto max-w-[1700px] space-y-5">

        {/* Page Header */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-700 to-purple-700 p-5 text-white shadow-lg md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-bold">
              Expenditure Voucher Management
            </h1>

            <p className="mt-1 text-sm text-white/80">
              Corporate Expense Register & Authorization
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate("/old-accounts/expenditure-vouchers/new")
            }
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            <FiPlus />
            New Expenditure
          </button>
        </div>

        {/* Filters */}
        <form
          onSubmit={handleSearch}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">

            {/* Search */}
            <Field label="Search">
              <input
                className={inputClass}
                placeholder="Voucher / Invoice / Purpose"
                value={filters.search}
                onChange={(event) =>
                  changeFilter(
                    "search",
                    event.target.value
                  )
                }
              />
            </Field>

            {/* Company */}
            <FilterSearchSelect
              label="Company"
              placeholder="All Companies"
              value={filters.companyId}
              options={dropdowns.companies}
              loading={dropdownLoading}
              onChange={(value) =>
                changeFilter("companyId", value)
              }
            />

            {/* Sector */}
            <FilterSearchSelect
              label="Sector"
              placeholder="All Sectors"
              value={filters.sectorId}
              options={dropdowns.sectors}
              loading={dropdownLoading}
              onChange={(value) =>
                changeFilter("sectorId", value)
              }
            />

            {/* Status */}
            <Field label="Status">
              <select
                className={inputClass}
                value={filters.status}
                onChange={(event) =>
                  changeFilter(
                    "status",
                    event.target.value
                  )
                }
              >
                <option value="">All Status</option>
                <option value="draft">Draft</option>
                <option value="approved">Approved</option>
                <option value="declined">Declined</option>
              </select>
            </Field>

            {/* Party Type */}
            <Field label="Party Type">
              <select
                className={inputClass}
                value={filters.partyType}
                onChange={(event) =>
                  handlePartyTypeChange(event.target.value)
                }
              >
                <option value="">All Party Types</option>
                <option value="Vendor">Vendor</option>
                <option value="Dealer">Dealer</option>
                <option value="Employee">Employee</option>
                <option value="Other">Other</option>
              </select>
            </Field>

            {/* Dynamic Party Dropdown */}
            {["Dealer", "Employee"].includes(
              filters.partyType
            ) ? (
              <FilterSearchSelect
                label={filters.partyType}
                placeholder={`All ${filters.partyType}s`}
                value={filters.partyId}
                options={partyOptions}
                loading={dropdownLoading}
                onChange={(value) =>
                  changeFilter("partyId", value)
                }
              />
            ) : (
              <Field label="Party ID">
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  placeholder={
                    filters.partyType === "Vendor"
                      ? "Vendor ID"
                      : "Party ID"
                  }
                  value={filters.partyId}
                  onChange={(event) =>
                    changeFilter(
                      "partyId",
                      event.target.value
                    )
                  }
                />
              </Field>
            )}

            {/* Start Date */}
            <Field label="Start Date">
              <input
                type="date"
                className={inputClass}
                value={filters.startDate}
                onChange={(event) =>
                  changeFilter(
                    "startDate",
                    event.target.value
                  )
                }
              />
            </Field>

            {/* End Date */}
            <Field label="End Date">
              <input
                type="date"
                className={inputClass}
                value={filters.endDate}
                onChange={(event) =>
                  changeFilter(
                    "endDate",
                    event.target.value
                  )
                }
              />
            </Field>
          </div>

          {/* Filter Buttons */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="submit"
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <FiSearch />
              Search
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-2 rounded-lg bg-slate-200 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-white"
            >
              <FiRefreshCw />
              Reset
            </button>

            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <FiRefreshCw
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </form>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <SummaryCard
            label="Total Records"
            value={meta.total}
            icon={<FiFileText />}
          />

          <SummaryCard
            label="Current Page Records"
            value={rows.length}
            icon={<FiCheckCircle />}
          />

          <SummaryCard
            label="Current Page Net Amount"
            value={`৳ ${money(totalAmount)}`}
            icon={<FiDollarSign />}
          />
        </div>

        {/* Data Table */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">

          <div className="max-h-[calc(100vh-220px)] overflow-auto rounded-t-2xl">
            <table className="w-full min-w-[1450px] text-left text-sm">

              <thead>
                <tr>
                  {[
                    "ID",
                    "Voucher",
                    "Image",
                    "Date",
                    "Company / Sector",
                    "Party",
                    "Purpose",
                    "Gross",
                    "Discount",
                    "VAT",
                    "Tax",
                    "Net Amount",
                    "Status",
                    "Auth By",
                    "Actions",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="sticky top-0 z-20 whitespace-nowrap bg-slate-100 px-3 py-3 text-xs font-bold uppercase dark:bg-slate-800"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={15}
                      className="p-10 text-center text-slate-500"
                    >
                      Loading expenditure vouchers...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={15}
                      className="p-10 text-center text-slate-500"
                    >
                      No expenditure vouchers found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, index) => {
                    const status = normalizeStatus(
                      row.status
                    );

                    return (
                      <tr
                        key={row.id}
                        className="align-top transition hover:bg-slate-50 dark:hover:bg-slate-800/30"
                      >
                        {/* SN */}
                        {/* <td className="px-3 py-3">
                          {(page - 1) * limit +
                            index +
                            1}
                        </td> */}

                        {/* Primary Key ID */}
<td className="px-3 py-3 font-semibold tabular-nums">
  {row.id}
</td>

                        {/* Voucher */}
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/old-accounts/expenditure-vouchers/${row.id}`
                              )
                            }
                            className="font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            {row.voucherNo}
                          </button>

                          <div className="mt-1 text-xs text-slate-500">
                            {row.invoiceNo || "-"}
                          </div>
                        </td>

<td className="px-3 py-3">
  {voucherImages[String(row.id)]?.imageUrl ? (
    <a
      href={voucherImages[String(row.id)].imageUrl}
      target="_blank"
      rel="noopener noreferrer"
      title="View expenditure image"
      className="inline-block"
    >
      <img
        src={voucherImages[String(row.id)].imageUrl}
        alt={row.voucherNo || "Expense image"}
        loading="lazy"
        className="h-12 w-12 rounded-lg border border-slate-200 bg-slate-100 object-cover transition hover:scale-110 dark:border-slate-700"
      />
    </a>
  ) : (
    <div
      className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-slate-300 text-slate-400 dark:border-slate-700"
      title="No image attached"
    >
      <FiImage size={19} />
    </div>
  )}
</td>


                        {/* Date */}
                        <td className="whitespace-nowrap px-3 py-3">
                          {row.voucherDate || "-"}
                        </td>

                        {/* Company / Sector */}
                        <td className="px-3 py-3">
                          <div className="font-medium">
                            {row.companyName ||
                              `Company #${row.companyId || "-"}`}
                          </div>

                          <div className="mt-1 text-xs text-slate-500">
                            {row.sectorName ||
                              (row.sectorId
                                ? `Sector #${row.sectorId}`
                                : "-")}
                          </div>
                        </td>

                        {/* Party */}
                        <td className="px-3 py-3">
                          <div className="font-medium">
                            {row.partyName ||
                              (row.partyId
                                ? `Party #${row.partyId}`
                                : "-")}
                          </div>

                          <div className="mt-1 text-xs text-slate-500">
                            {row.partyType || "-"}
                          </div>
                        </td>

                        {/* Purpose */}
                        <td className="max-w-[220px] px-3 py-3">
                          <div className="line-clamp-2">
                            {row.purpose || "-"}
                          </div>
                        </td>

                        {/* Gross */}
                        <td className="px-3 py-3 text-right tabular-nums">
                          {money(row.grossAmount)}
                        </td>

                        {/* Discount */}
                        <td className="px-3 py-3 text-right tabular-nums">
                          {money(row.discountAmount)}
                        </td>

                        {/* VAT */}
                        <td className="px-3 py-3 text-right tabular-nums">
                          {money(row.vatAmount)}
                        </td>

                        {/* Tax */}
                        <td className="px-3 py-3 text-right tabular-nums">
                          {money(row.taxAmount)}
                        </td>

                        {/* Net */}
                        <td className="px-3 py-3 text-right font-bold tabular-nums text-emerald-600">
                          {money(row.netAmount)}
                        </td>

                        {/* Clickable Status */}
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              openStatusModal(row)
                            }
                            title="Change voucher status"
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold capitalize ring-1 transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 ${getStatusClass(
                              status
                            )}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                status === "approved"
                                  ? "bg-emerald-500"
                                  : status === "declined"
                                  ? "bg-red-500"
                                  : "bg-slate-400"
                              }`}
                            />

                            {status}

                            <FiChevronDown size={13} />
                          </button>
                        </td>

                        {/* Auth By */}
                        <td className="px-3 py-3 text-xs">
                          <div>
                            <span className="text-slate-500">
                              Created:
                            </span>{" "}
                            <span className="font-medium">
                              {row.createdByName || "-"}
                            </span>
                          </div>

                          <div className="mt-1">
                            <span className="text-slate-500">
                              Approved:
                            </span>{" "}
                            <span className="font-medium">
                              {row.approvedByName || "-"}
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <ActionButton
                              title="View Details"
                              onClick={() =>
                                navigate(
                                  `/old-accounts/expenditure-vouchers/${row.id}`
                                )
                              }
                              className="bg-blue-100 text-blue-600 hover:bg-blue-200"
                            >
                              <FiEye />
                            </ActionButton>

                            {status === "draft" && (
                              <>
                                <ActionButton
                                  title="Edit"
                                  onClick={() =>
                                    navigate(
                                      `/old-accounts/expenditure-vouchers/${row.id}/edit`
                                    )
                                  }
                                  className="bg-amber-100 text-amber-600 hover:bg-amber-200"
                                >
                                  <FiEdit />
                                </ActionButton>

                                <ActionButton
                                  title="Delete"
                                  disabled={
                                    actionId === row.id
                                  }
                                  onClick={() =>
                                    handleDelete(row)
                                  }
                                  className="bg-red-100 text-red-600 hover:bg-red-200"
                                >
                                  <FiTrash2 />
                                </ActionButton>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-4 dark:border-slate-700">

            <span className="text-sm text-slate-500">
              Total: {meta.total}
            </span>

            <div className="flex items-center gap-3">
              <select
                value={limit}
                onChange={(event) => {
                  setLimit(
                    Number(event.target.value)
                  );
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-transparent px-2 py-2 text-sm dark:border-slate-700"
              >
                {[10, 20, 50, 100, 200].map(
                  (size) => (
                    <option key={size} value={size}>
                      {size} / page
                    </option>
                  )
                )}
              </select>

              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() =>
                  setPage((previous) =>
                    Math.max(1, previous - 1)
                  )
                }
                className="rounded-lg border border-slate-300 p-2 disabled:opacity-40 dark:border-slate-700"
              >
                <FiChevronLeft />
              </button>

              <span className="text-sm">
                {meta.current_page} / {meta.last_page}
              </span>

              <button
                type="button"
                disabled={
                  page >= meta.last_page ||
                  loading
                }
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
                className="rounded-lg border border-slate-300 p-2 disabled:opacity-40 dark:border-slate-700"
              >
                <FiChevronRight />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Status Modal */}
      {statusModal && (
        <ExpenditureStatusModal
          voucher={statusModal}
          selectedStatus={selectedStatus}
          onSelect={setSelectedStatus}
          onClose={closeStatusModal}
          onConfirm={handleStatusUpdate}
          saving={statusSaving}
        />
      )}
    </div>
  );
}

// ============================================
// Searchable Filter Dropdown
// ============================================

function FilterSearchSelect({
  label,
  value,
  options = [],
  onChange,
  placeholder = "All",
  loading = false,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selected = options.find(
    (option) =>
      String(option.value) === String(value)
  );

  const filteredOptions = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return options;

    return options.filter((option) =>
      `${option.label} ${option.value}`
        .toLowerCase()
        .includes(keyword)
    );
  }, [options, search]);

  const close = () => {
    setOpen(false);
    setSearch("");
  };

  useEffect(() => {
    if (!open) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        close();
      }
    };

    window.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [open]);

  return (
    <div className="relative min-w-0">
      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </label>

      <button
        type="button"
        disabled={loading}
        onClick={() => {
          setSearch("");
          setOpen((previous) => !previous);
        }}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm outline-none focus:border-indigo-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 ${
          open ? "border-indigo-500 ring-2 ring-indigo-500/10" : ""
        }`}
      >
        <span
          className={`truncate ${
            !selected
              ? "text-slate-400"
              : "text-slate-800 dark:text-slate-100"
          }`}
        >
          {loading
            ? "Loading..."
            : selected?.label ||
              (value ? `ID: ${value}` : placeholder)}
        </span>

        <FiChevronDown
          className={`shrink-0 text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && !loading && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Close ${label} dropdown`}
            onClick={close}
            className="fixed inset-0 z-40 cursor-default"
          />

          <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">

            {/* Search Input */}
            <div className="flex items-center gap-2 border-b border-slate-200 px-3 dark:border-slate-700">
              <FiSearch className="shrink-0 text-slate-400" />

              <input
                autoFocus
                type="text"
                value={search}
                placeholder={`Search ${label}...`}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none dark:text-white"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <FiX />
                </button>
              )}
            </div>

            {/* Options */}
            <div className="max-h-64 overflow-y-auto p-1">
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  close();
                }}
                className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {placeholder}
              </button>

              {filteredOptions.slice(0, 200).map(
                (option) => {
                  const active =
                    String(value) ===
                    String(option.value);

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        onChange(option.value);
                        close();
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                        active
                          ? "bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300"
                          : "hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="min-w-0 truncate">
                        {option.label}
                      </span>

                      <span className="shrink-0 text-xs text-slate-400">
                        #{option.value}
                      </span>
                    </button>
                  );
                }
              )}

              {!filteredOptions.length && (
                <div className="px-3 py-5 text-center text-sm text-slate-500">
                  No matching {label.toLowerCase()} found.
                </div>
              )}

              {filteredOptions.length > 200 && (
                <div className="border-t px-3 py-2 text-center text-xs text-slate-500 dark:border-slate-700">
                  Showing first 200 matches. Search
                  to narrow results.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================
// Status Change Modal
// ============================================

function ExpenditureStatusModal({
  voucher,
  selectedStatus,
  onSelect,
  onClose,
  onConfirm,
  saving,
}) {
  const currentStatus = normalizeStatus(
    voucher.status
  );

  const hasChanged =
    selectedStatus !== currentStatus;

  const statuses = [
    {
      value: "draft",
      label: "Draft",
      description:
        "Keep or return the voucher to editable draft.",
      icon: FiClock,
      selectedClass:
        "border-slate-500 bg-slate-50 ring-2 ring-slate-200 " +
        "dark:border-slate-400 dark:bg-slate-800",
      iconClass:
        "bg-slate-100 text-slate-600 " +
        "dark:bg-slate-700 dark:text-slate-200",
    },
    {
      value: "approved",
      label: "Approved",
      description:
        "Authorize this expenditure voucher.",
      icon: FiCheckCircle,
      selectedClass:
        "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-100 " +
        "dark:border-emerald-500 dark:bg-emerald-950/30",
      iconClass:
        "bg-emerald-100 text-emerald-600 " +
        "dark:bg-emerald-500/20 dark:text-emerald-300",
    },
    {
      value: "declined",
      label: "Declined",
      description:
        "Reject this expenditure voucher.",
      icon: FiX,
      selectedClass:
        "border-red-500 bg-red-50 ring-2 ring-red-100 " +
        "dark:border-red-500 dark:bg-red-950/30",
      iconClass:
        "bg-red-100 text-red-600 " +
        "dark:bg-red-500/20 dark:text-red-300",
    },
  ];

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        onClose();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [onClose, saving]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !saving
        ) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-status-title"
        className="w-full max-w-[490px] overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
      >
        {/* Header */}
        <div className="relative bg-gradient-to-r from-slate-900 to-indigo-900 px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="absolute right-4 top-4 rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <FiX size={18} />
          </button>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/10 p-3">
              <FiShield size={23} />
            </div>

            <div>
              <h2
                id="expense-status-title"
                className="text-lg font-bold"
              >
                Change Voucher Status
              </h2>

              <p className="mt-1 text-xs text-indigo-200">
                Expenditure Authorization
              </p>
            </div>
          </div>
        </div>

        {/* Voucher Summary */}
        <div className="space-y-5 p-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Voucher Reference
                </p>

                <p className="mt-1 font-bold text-slate-800 dark:text-white">
                  {voucher.voucherNo}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {voucher.companyName || "Company"}

                  {voucher.sectorName
                    ? ` • ${voucher.sectorName}`
                    : ""}
                </p>
              </div>

              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold capitalize ring-1 ${getStatusClass(
                  currentStatus
                )}`}
              >
                {currentStatus}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 text-sm dark:border-slate-700">
              <span className="text-slate-500">
                Net Expenditure
              </span>

              <strong className="text-slate-800 dark:text-white">
                ৳ {money(voucher.netAmount)}
              </strong>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-white">
              Select New Status
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Choose the authorization status for this voucher.
            </p>
          </div>

          {/* Options */}
          <div className="space-y-2.5">
            {statuses.map((status) => {
              const Icon = status.icon;

              const selected =
                selectedStatus === status.value;

              return (
                <button
                  key={status.value}
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    onSelect(status.value)
                  }
                  className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition disabled:opacity-60 ${
                    selected
                      ? status.selectedClass
                      : "border-slate-200 hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${status.iconClass}`}
                  >
                    <Icon size={20} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-slate-800 dark:text-white">
                      {status.label}
                    </span>

                    <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                      {status.description}
                    </span>
                  </span>

                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                      selected
                        ? "border-indigo-600 bg-indigo-600"
                        : "border-slate-300 dark:border-slate-600"
                    }`}
                  >
                    {selected && (
                      <FiCheckCircle
                        size={13}
                        className="text-white"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Status Information */}
          {hasChanged &&
            selectedStatus === "approved" && (
              <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                <FiCheckCircle className="mt-0.5 shrink-0" />

                <span>
                  Approving will record your User ID
                  and approval timestamp.
                </span>
              </div>
            )}

          {hasChanged &&
            selectedStatus === "declined" && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-300">
                <FiAlertCircle className="mt-0.5 shrink-0" />

                <span>
                  This voucher will be marked as declined.
                  No accounting reversal is performed.
                </span>
              </div>
            )}

          {hasChanged &&
            selectedStatus === "draft" && (
              <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                <FiAlertCircle className="mt-0.5 shrink-0" />

                <span>
                  Returning to draft will clear previous
                  approval details.
                </span>
              </div>
            )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={saving || !hasChanged}
            className="flex min-w-[145px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? (
              <>
                <FiLoader className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <FiCheckCircle />
                Confirm Status
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// Reusable Components
// ============================================

function Field({ label, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </span>

      {children}
    </label>
  );
}

function SummaryCard({ label, value, icon }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div>
        <p className="text-xs text-slate-500">
          {label}
        </p>

        <p className="mt-1 text-xl font-bold">
          {value}
        </p>
      </div>

      <div className="rounded-lg bg-indigo-100 p-3 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
        {icon}
      </div>
    </div>
  );
}

function ActionButton({
  children,
  title,
  onClick,
  className = "",
  disabled = false,
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}
