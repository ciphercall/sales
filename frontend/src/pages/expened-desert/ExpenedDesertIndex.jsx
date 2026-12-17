import "./ExpenditureAppearance.css";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  filterActionsClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  lazy,
  Suspense,
} from "react";

import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
  FiPlus,
  FiSearch,
  FiRefreshCw,
  FiChevronDown,
  FiX,
  FiPrinter,
} from "react-icons/fi";

import ExpenditureVoucherService from "@/services/ExpenditureVoucherService";
import CompanyService from "@/services/CompanyService";
import SectorService from "@/services/SectorService";
import DealerService from "@/services/DealerService";
import EmployeeService from "@/services/EmployeeService";

import { getExpenditureImagesByIds } from "@/services/ExpenditureImageService";

import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import VoucherViewModal from "./VoucherViewModal";
import VoucherStatusModal from "./VoucherStatusModal";
import { VoucherActions, VoucherStatusCell } from "./VoucherControls";
import {
  voucherColumns,
  voucherSortFields,
  amount,
  money,
} from "./voucherColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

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

const normalizeStatus = (status) => String(status || "draft").toLowerCase();

const inputClass =
  "h-10 w-full rounded-lg border border-slate-300 " +
  "bg-white px-3 text-sm outline-none " +
  "focus:border-indigo-500 focus:ring-2 " +
  "focus:ring-indigo-500/10 " +
  "dark:border-slate-700 dark:bg-slate-900 " +
  "dark:text-slate-100";

// Supports array, Axios response and Laravel pagination.
const extractList = (response, depth = 0) => {
  if (Array.isArray(response)) {
    return response;
  }

  if (!response || typeof response !== "object" || depth > 5) {
    return [];
  }

  const keys = ["mergedData", "data", "items", "results", "rows", "list"];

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

const makeOptions = (records, idKeys, nameKeys, fallback) => {
  const unique = new Map();

  extractList(records).forEach((item) => {
    const id = idKeys
      .map((key) => item?.[key])
      .find((value) => value !== null && value !== undefined && value !== "");

    const name = nameKeys
      .map((key) => item?.[key])
      .find(
        (value) =>
          value !== null && value !== undefined && String(value).trim() !== "",
      );

    if (id === null || id === undefined || id === "") {
      return;
    }

    unique.set(String(id), {
      value: String(id),
      label: String(name ?? `${fallback} #${id}`),
    });
  });

  return [...unique.values()].sort((a, b) => a.label.localeCompare(b.label));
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
  const [limit, setLimit] = useState(25);

  const [meta, setMeta] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
  });

  const [viewRow, setViewRow] = useState(null);
  const [printRows, setPrintRows] = useState(null);
  const [printLoading, setPrintLoading] = useState(false);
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
        tasks.map((task) => task.load()),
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
            task.label,
          );
        } else {
          failed.push(task.label);

          console.error(`${task.label} dropdown error:`, result.reason);
        }
      });

      setDropdowns(nextDropdowns);
      setDropdownLoading(false);

      if (failed.length) {
        toast.warning(`Some filters could not load: ${failed.join(", ")}`);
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
        limit,
      );

      const voucherRows = Array.isArray(response?.mergedData)
        ? response.mergedData
        : [];

      setRows(voucherRows);

      // Fetch images in one request for current page.
      try {
        const voucherIds = voucherRows.map((row) => row.id);

        const images = await getExpenditureImagesByIds(voucherIds);

        setVoucherImages(images);
      } catch (imageError) {
        console.error("Expenditure images failed:", imageError);

        setVoucherImages({});
      }

      setMeta({
        current_page: response?.meta?.current_page || page,
        last_page: response?.meta?.last_page || 1,
        total: response?.total || 0,
      });
    } catch (error) {
      console.error("Expenditure list error:", error?.response?.data || error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to load expenditure vouchers.",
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
  }, [filters.partyType, dropdowns.dealers, dropdowns.employees]);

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
    setPrintRows(null);
    setAppliedFilters({ ...filters });
  };

  const handleReset = () => {
    setPrintRows(null);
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
      `Delete expenditure voucher ${row.voucherNo}?`,
    );

    if (!confirmed) return;

    setActionId(row.id);

    try {
      await service.delete(row.id);
      await fetchData();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Failed to delete expenditure voucher.",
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

    const currentStatus = normalizeStatus(statusModal.status);

    if (selectedStatus === currentStatus) {
      closeStatusModal();
      return;
    }

    if (!["draft", "approved", "declined"].includes(selectedStatus)) {
      toast.error("Invalid voucher status.");
      return;
    }

    setStatusSaving(true);

    try {
      const response = await service.updateStatus(
        statusModal.id,
        selectedStatus,
      );

      if (response?.success === false) {
        throw new Error(
          response?.message || "Failed to update voucher status.",
        );
      }

      toast.success(
        response?.message || "Voucher status updated successfully.",
      );

      setStatusModal(null);
      setSelectedStatus("");

      await fetchData();
    } catch (error) {
      const validationErrors = error?.response?.data?.errors;

      const message = validationErrors
        ? Object.values(validationErrors).flat().join(", ")
        : error?.response?.data?.message ||
          error?.message ||
          "Failed to update voucher status.";

      toast.error(message);
    } finally {
      setStatusSaving(false);
    }
  };

  const requestArgs = (value) => [
    value.search,
    value.companyId,
    value.sectorId,
    value.status,
    value.partyType,
    value.partyId,
    value.startDate,
    value.endDate,
  ];
  async function openPrint() {
    if (printRows) {
      setPrintRows(null);
      return;
    }
    setPrintLoading(true);
    try {
      const records = [];
      let total = Infinity;
      for (let next = 1; records.length < total; next += 1) {
        const response = await service.getAll(
          ...requestArgs(appliedFilters),
          next,
          200,
        );
        const batch = response.mergedData || [];
        total = Number(response.total ?? batch.length);
        if (!batch.length && records.length < total)
          throw new Error("Could not load every voucher for print.");
        records.push(...batch);
        if (!batch.length) break;
      }
      setPrintRows(records);
    } catch (err) {
      toast.error(err.message || "Could not prepare print preview.");
    } finally {
      setPrintLoading(false);
    }
  }
  const handleAction = (action, row) => {
    if (action === "view") setViewRow(row);
    if (action === "status") openStatusModal(row);
    if (action === "edit" && normalizeStatus(row.status) === "draft")
      navigate(`/expenditure-vouchers/${row.id}/edit`);
    if (action === "delete") handleDelete(row);
  };
  const tableRows = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        trImage: voucherImages[String(row.id)],
        actionBusy: actionId === row.id,
      })),
    [rows, voucherImages, actionId],
  );
  return (
    <div className="expenditure-page">
      <SearchFilterCard
        as="form"
        title="Search Expenditure Vouchers"
        onSubmit={handleSearch}
        className="my-4 grid gap-3 p-4"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          {/* Search */}
          <Field label="Search">
            <input
              className={inputClass}
              placeholder="Voucher / Invoice / Purpose"
              value={filters.search}
              onChange={(event) => changeFilter("search", event.target.value)}
            />
          </Field>

          {/* Company */}
          <FilterSearchSelect
            label="Company"
            placeholder="All Companies"
            value={filters.companyId}
            options={dropdowns.companies}
            loading={dropdownLoading}
            onChange={(value) => changeFilter("companyId", value)}
          />

          {/* Sector */}
          <FilterSearchSelect
            label="Sector"
            placeholder="All Sectors"
            value={filters.sectorId}
            options={dropdowns.sectors}
            loading={dropdownLoading}
            onChange={(value) => changeFilter("sectorId", value)}
          />

          {/* Status */}
          <Field label="Status">
            <select
              className={inputClass}
              value={filters.status}
              onChange={(event) => changeFilter("status", event.target.value)}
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
              onChange={(event) => handlePartyTypeChange(event.target.value)}
            >
              <option value="">All Party Types</option>
              <option value="Vendor">Vendor</option>
              <option value="Dealer">Dealer</option>
              <option value="Employee">Employee</option>
              <option value="Other">Other</option>
            </select>
          </Field>

          {/* Dynamic Party Dropdown */}
          {["Dealer", "Employee"].includes(filters.partyType) ? (
            <FilterSearchSelect
              label={filters.partyType}
              placeholder={`All ${filters.partyType}s`}
              value={filters.partyId}
              options={partyOptions}
              loading={dropdownLoading}
              onChange={(value) => changeFilter("partyId", value)}
            />
          ) : (
            <Field label="Party ID">
              <input
                type="number"
                min="1"
                className={inputClass}
                placeholder={
                  filters.partyType === "Vendor" ? "Vendor ID" : "Party ID"
                }
                value={filters.partyId}
                onChange={(event) =>
                  changeFilter("partyId", event.target.value)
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
                changeFilter("startDate", event.target.value)
              }
            />
          </Field>

          {/* End Date */}
          <Field label="End Date">
            <input
              type="date"
              className={inputClass}
              value={filters.endDate}
              onChange={(event) => changeFilter("endDate", event.target.value)}
            />
          </Field>
        </div>

        {/* Filter Buttons */}
        <div className={`flex flex-wrap items-center justify-between gap-3 ${filterActionsClass}`}>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className={`btn btn-sm ${searchButtonClass}`}
            >
              <FiSearch />
              Search
            </button>

            <button
              type="button"
              onClick={handleReset}
              className={`btn btn-sm ${secondaryFilterButtonClass}`}
            >
              <FiRefreshCw />
              Reset
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Renderer permissions={[permissions.expenedDesert.print]}>
              <button
                type="button"
                onClick={openPrint}
                disabled={printLoading || loading}
                className={`btn btn-sm ${printRows ? closePrintButtonClass : secondaryFilterButtonClass}`}
              >
                <FiPrinter />
                {printLoading
                  ? "Preparing..."
                  : printRows
                    ? "Close Print"
                    : "Print Expenditure Vouchers"}
              </button>
            </Renderer>
            <Renderer permissions={[permissions.expenedDesert.create]}>
              <button
                type="button"
                onClick={() => navigate("/expenditure-vouchers/new")}
                className={`btn btn-sm ${createFilterButtonClass}`}
              >
                <FiPlus />
                Add Expenditure Voucher
              </button>
            </Renderer>
          </div>
        </div>
      </SearchFilterCard>

      {!printRows && (
        <div className="my-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {[
            [
              "Total Records",
              meta.total,
              "from-blue-50 to-indigo-100 dark:from-blue-950/50 dark:to-indigo-900/30",
            ],
            [
              "Current Page Records",
              rows.length,
              "from-violet-50 to-purple-100 dark:from-violet-950/50 dark:to-purple-900/30",
            ],
            [
              "Current Page Net Amount",
              `৳ ${money(rows.reduce((sum, row) => sum + amount(row), 0))}`,
              "from-teal-50 to-emerald-100 dark:from-teal-950/50 dark:to-emerald-900/30",
            ],
          ].map(([label, value, gradient]) => (
            <div
              key={label}
              className={`rounded-xl border border-slate-200/60 bg-gradient-to-br ${gradient} p-4 text-slate-800 shadow-sm dark:border-slate-700/60 dark:text-slate-100`}
            >
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {label}
              </p>
              <p className="mt-1 text-xl font-semibold">{value}</p>
            </div>
          ))}
        </div>
      )}
      {loading ? (
        <p role="status" className="p-6">
          Loading expenditure vouchers…
        </p>
      ) : printRows ? (
        <Renderer permissions={[permissions.expenedDesert.print]}>
          <Suspense fallback={<p role="status">Loading print preview…</p>}>
            <TablePdfViewer
              title="Expenditure Vouchers"
              filename="expenditure-vouchers.pdf"
              data={printRows}
              columns={voucherColumns.filter(
                (column) => column.key !== "image",
              )}
              summarySections={[
                {
                  title: "Report",
                  inline: true,
                  fields: [
                    { label: "Records", value: printRows.length },
                    {
                      label: "Total Net Amount",
                      value: money(
                        printRows.reduce((sum, row) => sum + amount(row), 0),
                      ),
                    },
                  ],
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          title="Manage Expenditure Vouchers"
          compactHeaderActions
          onReload={fetchData}
          headerActions={<ExportCSV data={rows} />}
        >
          <GroupedRecordsTable
            data={tableRows}
            schema={voucherColumns}
            sortFields={voucherSortFields}
            totalValue={amount}
            totalKey="netAmount"
            formatMoney={money}
            readStatus={(row) => normalizeStatus(row.status)}
            sortId="expenditure-voucher-sort"
            statusCell={VoucherStatusCell}
            actionCell={VoucherActions}
            onAction={handleAction}
            onReload={fetchData}
            totalLabel="Total (this page)"
            emptyMessage="No expenditure vouchers found."
            pagination={{
              first: (page - 1) * limit,
              rows: limit,
              page: page - 1,
              totalRecords: meta.total,
            }}
            onPageChange={(nextPage, rows) => {
              setPage(nextPage);
              setLimit(rows);
            }}
          />
        </TableCard>
      )}
      {viewRow && (
        <VoucherViewModal row={viewRow} onClose={() => setViewRow(null)} />
      )}
      {statusModal && (
        <VoucherStatusModal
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
    (option) => String(option.value) === String(value),
  );

  const filteredOptions = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return options;

    return options.filter((option) =>
      `${option.label} ${option.value}`.toLowerCase().includes(keyword),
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

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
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
            !selected ? "text-slate-400" : "text-slate-800 dark:text-slate-100"
          }`}
        >
          {loading
            ? "Loading..."
            : selected?.label || (value ? `ID: ${value}` : placeholder)}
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
                onChange={(event) => setSearch(event.target.value)}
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

              {filteredOptions.slice(0, 200).map((option) => {
                const active = String(value) === String(option.value);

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
                    <span className="min-w-0 truncate">{option.label}</span>

                    <span className="shrink-0 text-xs text-slate-400">
                      #{option.value}
                    </span>
                  </button>
                );
              })}

              {!filteredOptions.length && (
                <div className="px-3 py-5 text-center text-sm text-slate-500">
                  No matching {label.toLowerCase()} found.
                </div>
              )}

              {filteredOptions.length > 200 && (
                <div className="border-t px-3 py-2 text-center text-xs text-slate-500 dark:border-slate-700">
                  Showing first 200 matches. Search to narrow results.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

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
