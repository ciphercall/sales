import "./ExpenditureAppearance.css";
import "./ExpenditureWorkspace.css";
import "./ExpenditureCompactForm.css";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useAccountsNavigate as useNavigate } from "@/components/accounts/AccountsNavigation";
import { toast } from "react-toastify";
import {
  FiArrowLeft,
  FiPlus,
  FiTrash2,
  FiSave,
  FiFileText,
  FiCreditCard,
  FiLayers,
  FiCheckCircle,
  FiSearch,
  FiChevronDown,
  FiRefreshCw,
} from "react-icons/fi";

import ExpenditureVoucherService from "@/services/ExpenditureVoucherService";
import DealerService from "@/services/DealerService";
import CompanyService from "@/services/CompanyService";
import SectorService from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import SuspenseIssueService from "@/services/SuspenseIssueService";
import { paymentMethods } from "@/pages/suspense-issues/issueHelpers";
import DepartmentService from "@/services/DepartmentService";
import VehicleService from "@/services/VehicleService";
import FlockService from "@/services/FlockService";
import AccountLedgerNameService from "@/services/AccountLedgerNameService";
import { FiImage, FiUploadCloud, FiXCircle } from "react-icons/fi";

import {
  getExpenditureImage,
  saveExpenditureImage,
} from "@/services/ExpenditureImageService";

const expenditureService = new ExpenditureVoucherService();
const paymentHeadService = new SuspenseIssueService();

const lookupServices = {
  dealers: new DealerService(),
  companies: new CompanyService(),
  sectors: new SectorService(),
  employees: new EmployeeService(),
  departments: new DepartmentService(),
  vehicles: new VehicleService(),
  flocks: new FlockService(),
  ledgers: new AccountLedgerNameService(),
};

const today = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const find = (type) => parts.find((part) => part.type === type)?.value;

  return `${find("year")}-${find("month")}-${find("day")}`;
};

export const emptyItem = () => ({
  ledgerId: "",
  description: "",
  qty: 1,
  rate: 0,
  vatAmount: 0,
  taxAmount: 0,
  departmentId: "",
  costCenterId: "",
  vehicleId: "",
  farmId: "",
  flockId: "",
  employeeId: "",
  payment_method: "",
  payment_head_id: "",
  projectId: "",
});

export const emptyVoucher = () => ({
  companyId: "",
  sectorId: "",
  voucherNo: "",
  voucherDate: today(),
  partyType: "",
  partyId: "",
  invoiceNo: "",
  invoiceDate: "",
  paymentType: "",
  discountAmount: 0,
  purpose: "",
  remarks: "",
  items: [emptyItem()],
});

export const normalizeVoucher = (data) => ({
  companyId: data?.companyId ?? "",
  sectorId: data?.sectorId ?? "",
  voucherNo: data?.voucherNo ?? "",
  voucherDate: data?.voucherDate ?? today(),
  partyType: data?.partyType ?? "",
  partyId: data?.partyId ?? "",
  invoiceNo: data?.invoiceNo ?? "",
  invoiceDate: data?.invoiceDate ?? "",
  paymentType: data?.paymentType ?? "",
  discountAmount: data?.discountAmount ?? 0,
  purpose: data?.purpose ?? "",
  remarks: data?.remarks ?? "",
  items:
    Array.isArray(data?.items) && data.items.length
      ? data.items.map((item) => ({
          ...emptyItem(),
          ...Object.fromEntries(
            Object.keys(emptyItem()).map((key) => [
              key,
              item?.[key] ?? emptyItem()[key],
            ]),
          ),
        }))
      : [emptyItem()],
});

export const buildExpenditureFormData = (form) => {
  const data = new FormData();

  [
    "companyId",
    "sectorId",
    "voucherNo",
    "voucherDate",
    "partyType",
    "partyId",
    "invoiceNo",
    "invoiceDate",
    "paymentType",
    "discountAmount",
    "purpose",
    "remarks",
  ].forEach((key) => {
    if (form[key] !== null && form[key] !== undefined && form[key] !== "") {
      data.append(key, String(form[key]));
    }
  });

  form.items.forEach((item, index) => {
    Object.entries(item).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== "") {
        data.append(`items[${index}][${key}]`, String(value));
      }
    });
  });

  return data;
};

const money = (value) =>
  Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const round2 = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const itemAmount = (item) =>
  round2(Number(item.qty || 0) * Number(item.rate || 0));

const inputClass =
  "h-10 w-full rounded-lg border border-slate-300 " +
  "bg-white px-3 text-sm text-slate-800 outline-none " +
  "transition focus:border-indigo-500 focus:ring-2 " +
  "focus:ring-indigo-500/10 dark:border-slate-700 " +
  "dark:bg-slate-900 dark:text-slate-100";

const blankLists = {
  dealers: [],
  companies: [],
  sectors: [],
  employees: [],
  departments: [],
  vehicles: [],
  flocks: [],
  ledgers: [],
};

// Supports different commonly used Laravel API wrappers.
const unwrapList = (response, depth = 0) => {
  if (Array.isArray(response)) return response;
  if (!response || depth > 5) return [];

  for (const key of [
    "mergedData",
    "data",
    "items",
    "results",
    "rows",
    "list",
  ]) {
    const found = response?.[key];
    if (Array.isArray(found)) return found;
    if (found && typeof found === "object") {
      const nested = unwrapList(found, depth + 1);
      if (nested.length) return nested;
    }
  }

  return [];
};

const optionOf = (item, idKeys, nameKeys, fallback) => {
  const id = idKeys
    .map((key) => item?.[key])
    .find((value) => value !== null && value !== undefined);

  const name = nameKeys
    .map((key) => item?.[key])
    .find((value) => value !== null && value !== undefined && value !== "");

  if (id === null || id === undefined || id === "") {
    return null;
  }

  return {
    value: String(id),
    label: String(name ?? `${fallback} #${id}`),
  };
};

const normalizeOptions = (list, idKeys, nameKeys, fallback) => {
  const records = unwrapList(list);
  const unique = new Map();

  records.forEach((item) => {
    const option = optionOf(item, idKeys, nameKeys, fallback);
    if (option) unique.set(option.value, option);
  });

  return [...unique.values()].sort((a, b) => a.label.localeCompare(b.label));
};

export function useExpenditureLookups() {
  const [lists, setLists] = useState(blankLists);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    let active = true;

    const fetchLookups = async () => {
      setLoading(true);

      const tasks = [
        ["dealers", () => lookupServices.dealers.getDealList()],
        ["companies", () => lookupServices.companies.getComList()],
        ["sectors", () => lookupServices.sectors.getSectorFilterList()],
        ["employees", () => lookupServices.employees.getSalesEmpList()],
        ["departments", () => lookupServices.departments.getAll()],
        ["vehicles", () => lookupServices.vehicles.getAll()],
        ["flocks", () => lookupServices.flocks.getAll()],
        ["ledgers", () => lookupServices.ledgers.getAllExpenseNames()],
      ];

      const results = await Promise.allSettled(
        tasks.map(([, getData]) => getData()),
      );

      if (!active) return;

      const next = { ...blankLists };
      const failed = [];

      results.forEach((result, index) => {
        const key = tasks[index][0];

        if (result.status === "fulfilled") {
          next[key] = unwrapList(result.value);
        } else {
          failed.push(key);
          console.error(`${key} lookup failed`, result.reason);
        }
      });

      setLists(next);
      setErrors(failed);
      setLoading(false);
    };

    fetchLookups();

    return () => {
      active = false;
    };
  }, []);

  const options = useMemo(
    () => ({
      companies: normalizeOptions(
        lists.companies,
        ["id", "companyId"],
        ["nameEn", "companyName", "name"],
        "Company",
      ),
      sectors: normalizeOptions(
        lists.sectors,
        ["id", "sectorId"],
        ["name", "sectorName"],
        "Sector",
      ),
      dealers: normalizeOptions(
        lists.dealers,
        ["id", "dealerId"],
        ["tradeName", "dealerName", "dealerCode"],
        "Dealer",
      ),
      employees: normalizeOptions(
        lists.employees,
        ["employeeId", "id"],
        ["employeeName", "name"],
        "Employee",
      ),
      departments: normalizeOptions(
        lists.departments,
        ["id", "departmentId"],
        ["name", "departmentName"],
        "Department",
      ),
      vehicles: normalizeOptions(
        lists.vehicles,
        ["id", "vehicleId"],
        ["vehicleNo", "vehicleName"],
        "Vehicle",
      ),
      flocks: normalizeOptions(
        lists.flocks,
        ["id", "flockId"],
        ["flockName", "name"],
        "Flock",
      ),
      ledgers: normalizeOptions(
        lists.ledgers,
        ["id", "ledgerId"],
        ["name", "ledgerName"],
        "Expense Ledger",
      ),
    }),
    [lists],
  );

  return { options, loading, errors };
}

// Searchable native-input combobox.
// Values saved in state are IDs, not displayed names.
export function SearchSelect({
  label,
  value,
  options = [],
  onChange,
  placeholder = "Search and select...",
  required = false,
  disabled = false,
  invalid = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const closeOutside = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", closeOutside, true);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside, true);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const selected = options.find(
    (option) => String(option.value) === String(value),
  );

  const visible = options
    .filter((option) =>
      `${option.label} ${option.value}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .slice(0, 80);

  return (
    <div ref={containerRef} className="relative min-w-0">
      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          aria-expanded={open && !disabled}
          aria-invalid={invalid || undefined}
          style={
            invalid
              ? { borderColor: "#ef4444", boxShadow: "0 0 0 1px #ef4444" }
              : undefined
          }
          onClick={() => {
            setQuery("");
            setOpen((previous) => !previous);
          }}
          className={`${inputClass} flex items-center justify-between gap-2 text-left disabled:opacity-60`}
        >
          <span className={`truncate ${!selected ? "text-slate-400" : ""}`}>
            {selected ? selected.label : value ? `ID: ${value}` : placeholder}
          </span>
          <FiChevronDown className="shrink-0" />
        </button>

        {open && !disabled && (
          <>
            <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center gap-2 border-b px-3 dark:border-slate-700">
                <FiSearch className="text-slate-400" />
                <input
                  autoFocus
                  type="text"
                  value={query}
                  placeholder={`Search ${label.toLowerCase()}...`}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setOpen(false);
                  }}
                  className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>

              <div className="max-h-60 overflow-y-auto p-1">
                {!required && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange("");
                      setOpen(false);
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    None / Clear selection
                  </button>
                )}

                {visible.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-indigo-50 dark:hover:bg-slate-800 ${
                      String(value) === option.value
                        ? "bg-indigo-50 font-semibold text-indigo-700 dark:bg-slate-800"
                        : ""
                    }`}
                  >
                    <span className="truncate">{option.label}</span>
                    <span className="shrink-0 text-xs text-slate-400">
                      #{option.value}
                    </span>
                  </button>
                ))}

                {visible.length === 0 && (
                  <div className="px-3 py-4 text-center text-sm text-slate-500">
                    No matching record found.
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  min,
  step,
  placeholder = "",
  invalid = false,
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>

      <input
        type={type}
        value={value ?? ""}
        required={required}
        aria-invalid={invalid || undefined}
        style={
          invalid
            ? { borderColor: "#ef4444", boxShadow: "0 0 0 1px #ef4444" }
            : undefined
        }
        min={min}
        step={step}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </label>
  );
}

export function Select({ label, value, onChange, options }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </span>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      >
        {options.map(([id, title]) => (
          <option key={id} value={id}>
            {title}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ItemPaymentFields({ item, onChange, disabled }) {
  const [heads, setHeads] = useState({
    options: [],
    loading: false,
    error: "",
  });
  useEffect(() => {
    let active = true;
    if (!item.employeeId || !item.payment_method) {
      setHeads({ options: [], loading: false, error: "" });
      return;
    }
    setHeads({ options: [], loading: true, error: "" });
    paymentHeadService
      .getPaymentHeadOptions(item.payment_method, item.employeeId)
      .then((items) => {
        if (active)
          setHeads({
            options: items.map((head) => ({
              value: String(head.value ?? head.id),
              label: head.label || head.shortName || head.name || head.bankName,
            })),
            loading: false,
            error: "",
          });
      })
      .catch((error) => {
        if (active)
          setHeads({
            options: [],
            loading: false,
            error:
              error?.response?.data?.message || "Could not load payment heads.",
          });
      });
    return () => {
      active = false;
    };
  }, [item.employeeId, item.payment_method]);
  return (
    <>
      <Select
        label="Payment Method"
        value={item.payment_method || ""}
        onChange={(value) => onChange("payment_method", value)}
        options={[
          ["", "Select Payment Method"],
          ...paymentMethods.map(({ value, label }) => [value, label]),
        ]}
      />
      <div>
        <SearchSelect
          label="Payment Head"
          value={item.payment_head_id || ""}
          options={heads.options}
          disabled={
            disabled ||
            heads.loading ||
            !item.employeeId ||
            !item.payment_method
          }
          onChange={(value) =>
            onChange(
              "payment_head_id",
              value,
              heads.options.find(
                (option) => String(option.value) === String(value),
              )?.label,
            )
          }
        />
        {heads.loading && (
          <p role="status" className="mt-1 text-xs text-slate-500">
            Loading payment heads…
          </p>
        )}
        {heads.error && (
          <p role="alert" className="mt-1 text-xs text-red-500">
            {heads.error}
          </p>
        )}
      </div>
    </>
  );
}

function Section({
  icon: Icon,
  title,
  subtitle,
  action,
  children,
  className = "",
}) {
  return (
    <section
      className={`expenditure-section overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900 ${className}`}
    >
      <div className="expenditure-section-heading flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-950">
            <Icon size={19} />
          </div>

          <div>
            <h2 className="text-base font-bold">{title}</h2>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>
        {action}
      </div>

      <div className="expenditure-section-body p-5">{children}</div>
    </section>
  );
}

function Figure({ label, amount, highlighted = false }) {
  return (
    <div
      className={`rounded-xl p-4 ${
        highlighted
          ? "bg-indigo-600 text-white"
          : "border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
      }`}
    >
      <div
        className={`text-xs ${
          highlighted ? "text-indigo-100" : "text-slate-500"
        }`}
      >
        {label}
      </div>
      <div className="mt-1 text-xl font-bold tabular-nums">
        ৳ {money(amount)}
      </div>
    </div>
  );
}

export default function ExpenedDesertForm({
  initialData = null,
  editId = null,
}) {
  const navigate = useNavigate();
  const { options, loading, errors } = useExpenditureLookups();

  const [form, setForm] = useState(() => initialData || emptyVoucher());
  const [saving, setSaving] = useState(false);
  const [showItemErrors, setShowItemErrors] = useState(false);
  const [showSaveErrors, setShowSaveErrors] = useState(false);
  const formRef = useRef(null);
  const itemsRef = useRef(null);

  const invalidItemNumber = (value) =>
    !Number.isFinite(Number(value)) || !(Number(value) > 0);

  const [selectedImage, setSelectedImage] = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [imageLoading, setImageLoading] = useState(false);

  // Upload fail হলে একই voucher-এ retry করার জন্য।
  const [savedVoucher, setSavedVoucher] = useState(null);

  const [imagePreview, setImagePreview] = useState("");

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }

    const url = URL.createObjectURL(selectedImage);
    setImagePreview(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedImage]);

  useEffect(() => {
    let active = true;

    if (!editId) {
      setExistingImage(null);
      return;
    }

    const fetchImage = async () => {
      setImageLoading(true);

      try {
        const image = await getExpenditureImage(editId);

        if (active) {
          setExistingImage(image);
        }
      } catch (error) {
        if (active) {
          console.error("Image loading failed:", error);
          toast.error("Could not load existing image.");
        }
      } finally {
        if (active) setImageLoading(false);
      }
    };

    fetchImage();

    return () => {
      active = false;
    };
  }, [editId]);

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Only JPG, PNG and WebP images allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image size cannot exceed 10 MB.");
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
    event.target.value = "";
  };

  const isEdit = Boolean(editId);

  const changeField = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const changeItem = (index, key, value) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item, currentIndex) =>
        currentIndex === index
          ? {
              ...item,
              [key]: value,
              ...(["employeeId", "payment_method"].includes(key)
                ? { payment_head_id: "" }
                : {}),
            }
          : item,
      ),
    }));
  };

  const addItem = () => {
    const incompleteIndex = form.items.findIndex(
      (item) =>
        !item.ledgerId ||
        !Number.isFinite(Number(item.qty)) ||
        !(Number(item.qty) > 0) ||
        !Number.isFinite(Number(item.rate)) ||
        !(Number(item.rate) > 0),
    );
    if (incompleteIndex !== -1) {
      setShowItemErrors(true);
      requestAnimationFrame(() => {
        itemsRef.current?.querySelector('[aria-invalid="true"]')?.focus();
      });
      toast.error(
        `Complete Expense Ledger, Quantity and Rate for item ${incompleteIndex + 1} before adding another item. Quantity and Rate must be greater than zero.`,
      );
      return;
    }
    setShowItemErrors(false);
    setForm((previous) => ({
      ...previous,
      items: [...previous.items, emptyItem()],
    }));
  };

  const removeItem = (index) => {
    setForm((previous) => ({
      ...previous,
      items:
        previous.items.length > 1
          ? previous.items.filter((_, i) => i !== index)
          : previous.items,
    }));
  };

  const partyOptions =
    form.partyType === "Dealer"
      ? options.dealers
      : form.partyType === "Employee"
        ? options.employees
        : [];

  const totals = useMemo(() => {
    const gross = round2(
      form.items.reduce((total, item) => total + itemAmount(item), 0),
    );

    const vat = round2(
      form.items.reduce(
        (total, item) => total + Number(item.vatAmount || 0),
        0,
      ),
    );

    const tax = round2(
      form.items.reduce(
        (total, item) => total + Number(item.taxAmount || 0),
        0,
      ),
    );

    const discount = round2(form.discountAmount || 0);

    return {
      gross,
      vat,
      tax,
      discount,
      net: round2(gross - discount + vat - tax),
    };
  }, [form]);

  const validate = () => {
    if (!form.companyId) {
      toast.error("Please select a company.");
      return false;
    }

    // if (!form.voucherNo.trim()) {
    //   toast.error("Voucher number is required.");
    //   return false;
    // }

    if (!form.voucherDate) {
      toast.error("Voucher date is required.");
      return false;
    }

    if (totals.discount > totals.gross) {
      toast.error("Discount cannot exceed gross amount.");
      return false;
    }

    if (totals.net < 0) {
      toast.error("Net amount cannot be negative.");
      return false;
    }

    if (
      form.items.some(
        (item) =>
          !item.ledgerId ||
          invalidItemNumber(item.qty) ||
          invalidItemNumber(item.rate) ||
          Number(item.vatAmount || 0) < 0 ||
          Number(item.taxAmount || 0) < 0,
      )
    ) {
      toast.error("Check Ledger, Qty, Rate, VAT and Tax in expense items.");
      return false;
    }

    return true;
  };

  const submit = async (event) => {
    event.preventDefault();

    if (saving) return;

    // Retry-এর সময় voucher আগেই save হয়ে থাকলে
    // আর নতুন voucher create হবে না।
    if (!savedVoucher) {
      setShowSaveErrors(true);
      setShowItemErrors(true);
      if (!validate()) {
        requestAnimationFrame(() => {
          formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
        });
        return;
      }
    }

    setSaving(true);

    try {
      let voucher = savedVoucher;

      if (!voucher) {
        const payload = buildExpenditureFormData(form);

        if (isEdit) {
          const response = await expenditureService.update(editId, payload);

          voucher = {
            id: editId,
            voucherNo: response?.voucherNo || form.voucherNo,
            voucherDate: response?.voucherDate || form.voucherDate,
          };
        } else {
          const response = await expenditureService.create(payload);

          const created = response?.data || response;

          if (!created?.id) {
            throw new Error(
              "Voucher save response does not contain voucher ID.",
            );
          }

          voucher = created;
        }

        setSavedVoucher(voucher);
      }

      if (selectedImage) {
        const savedImage = await saveExpenditureImage({
          voucherId: voucher.id,
          voucherNo: voucher.voucherNo || form.voucherNo,
          voucherDate: voucher.voucherDate || form.voucherDate,
          file: selectedImage,
          existingImage,
        });

        setExistingImage(savedImage);
        setSelectedImage(null);
      }

      toast.success(
        isEdit
          ? "Expenditure updated successfully."
          : "Expenditure created successfully.",
      );

      navigate("/expenditure-vouchers");
    } catch (error) {
      const errors = error?.response?.data?.errors;

      const message = errors
        ? Object.values(errors).flat().join(", ")
        : error?.response?.data?.message ||
          error?.message ||
          "Failed to save expenditure.";

      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="expenditure-form-appearance expenditure-workspace expenditure-compact-form min-h-screen bg-slate-50 p-4 text-slate-800 dark:bg-slate-950 dark:text-slate-100 md:p-6">
      <form
        ref={formRef}
        noValidate
        onSubmit={submit}
        className="mx-auto max-w-[1700px] space-y-5"
      >
        {/* Page header */}
        <div className="expenditure-workspace-banner rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-800 p-6 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-white/20 bg-white/10 p-3">
                <FiFileText size={24} />
              </div>

              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">
                  Accounts / Expenditure
                </div>
                <h1 className="text-2xl font-bold">
                  {isEdit
                    ? "Update Expenditure Voucher"
                    : "New Expenditure Voucher"}
                </h1>
                <p className="mt-1 text-sm text-indigo-200">
                  Record, allocate and verify corporate expenses
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase">
                Draft
              </span>

              <button
                type="button"
                onClick={() => navigate("/expenditure-vouchers")}
                className="flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25"
              >
                <FiArrowLeft />
                Back
              </button>
            </div>
          </div>
        </div>

        {loading && (
          <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-700">
            <FiRefreshCw className="animate-spin" />
            Loading dropdown data...
          </div>
        )}

        {errors.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Dropdown API failed: {errors.join(", ")}. Check those services and
            response structures.
          </div>
        )}

        <div className="expenditure-compact-summary grid gap-3">
          <Figure label="Gross Amount" amount={totals.gross} />
          <Figure label="Discount" amount={totals.discount} />
          <Figure label="VAT Added" amount={totals.vat} />
          <Figure label="Tax Deducted" amount={totals.tax} />
          <Figure label="Net Payable" amount={totals.net} highlighted />
        </div>

        {/* Voucher Header */}
        <Section
          className="expenditure-workspace-voucher"
          icon={FiFileText}
          title="Voucher Information"
          subtitle="Company, location and document references"
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SearchSelect
              label="Company"
              required
              invalid={showSaveErrors && !form.companyId}
              value={form.companyId}
              options={options.companies}
              disabled={loading}
              onChange={(value) => changeField("companyId", value)}
            />

            <SearchSelect
              label="Sector"
              value={form.sectorId}
              options={options.sectors}
              disabled={loading}
              onChange={(value) => changeField("sectorId", value)}
            />

            {/* <Field
              label="Voucher Number"
              required
              value={form.voucherNo}
              placeholder="EXP2610150001"
              onChange={(value) =>
                changeField("voucherNo", value)
              }
            /> */}

            <Field
              label="Voucher Date"
              type="date"
              required
              invalid={showSaveErrors && !form.voucherDate}
              value={form.voucherDate}
              onChange={(value) => changeField("voucherDate", value)}
            />

            <Field
              label="Invoice Number"
              value={form.invoiceNo}
              placeholder="Supplier invoice/reference"
              onChange={(value) => changeField("invoiceNo", value)}
            />

            <Field
              label="Invoice Date"
              type="date"
              value={form.invoiceDate}
              onChange={(value) => changeField("invoiceDate", value)}
            />

            <div className="md:col-span-2">
              <Field
                label="Expense Purpose"
                value={form.purpose}
                placeholder="What is this expenditure for?"
                onChange={(value) => changeField("purpose", value)}
              />
            </div>
          </div>
        </Section>

        {/* Party & Payment */}
        <Section
          className="expenditure-workspace-party"
          icon={FiCreditCard}
          title="Party & Payment Information"
          subtitle="Payee identification and settlement method"
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Select
              label="Party Type"
              value={form.partyType}
              onChange={(value) =>
                setForm((previous) => ({
                  ...previous,
                  partyType: value,
                  partyId: "",
                }))
              }
              options={[
                ["", "Select Party Type"],
                ["Dealer", "Dealer"],
                ["Vendor", "Vendor"],
                ["Employee", "Employee"],
                ["Other", "Other"],
              ]}
            />

            {["Dealer", "Employee"].includes(form.partyType) ? (
              <SearchSelect
                label={form.partyType}
                value={form.partyId}
                options={partyOptions}
                disabled={loading}
                onChange={(value) => changeField("partyId", value)}
              />
            ) : (
              <Field
                label={form.partyType === "Vendor" ? "Vendor ID" : "Party ID"}
                type="number"
                min="1"
                value={form.partyId}
                placeholder="Enter party reference ID"
                onChange={(value) => changeField("partyId", value)}
              />
            )}

            <Select
              label="Payment Type"
              value={form.paymentType}
              onChange={(value) => changeField("paymentType", value)}
              options={[
                ["", "Select Payment Method"],
                ["Cash", "Cash"],
                ["Bank", "Bank Transfer"],
                ["Cheque", "Cheque"],
                ["Mobile Banking", "Mobile Banking"],
                ["Credit", "Credit / Payable"],
              ]}
            />

            <Field
              label="Discount Amount"
              type="number"
              min="0"
              step="0.01"
              value={form.discountAmount}
              onChange={(value) => changeField("discountAmount", value)}
            />
          </div>
        </Section>

        {/* Expense Line Items */}
        <Section
          className="expenditure-workspace-items"
          icon={FiLayers}
          title="Expense Allocation"
          subtitle="Detailed ledger-wise expense distribution"
          action={
            <button
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <FiPlus />
              Add Expense Item
            </button>
          }
        >
          <div ref={itemsRef} className="space-y-4">
            {form.items.map((item, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/30"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Line Item {String(index + 1).padStart(2, "0")}
                    </div>
                    <div className="mt-1 text-sm font-bold text-indigo-600 dark:text-indigo-300">
                      {options.ledgers.find(
                        (o) => String(o.value) === String(item.ledgerId),
                      )?.label || "Select Expense Ledger"}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold text-emerald-600">
                      ৳{" "}
                      {money(
                        itemAmount(item) +
                          Number(item.vatAmount || 0) -
                          Number(item.taxAmount || 0),
                      )}
                    </span>

                    <button
                      type="button"
                      disabled={form.items.length === 1}
                      onClick={() => removeItem(index)}
                      className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100 disabled:opacity-40 dark:bg-red-950/30"
                      title="Remove item"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-6">
                  <div className="xl:col-span-2">
                    <SearchSelect
                      label="Expense Ledger"
                      required
                      invalid={showItemErrors && !item.ledgerId}
                      value={item.ledgerId}
                      options={options.ledgers}
                      disabled={loading}
                      onChange={(value) => changeItem(index, "ledgerId", value)}
                    />
                  </div>

                  <div className="xl:col-span-4">
                    <Field
                      label="Expense Description"
                      value={item.description}
                      placeholder="Detailed expense particulars..."
                      onChange={(value) =>
                        changeItem(index, "description", value)
                      }
                    />
                  </div>

                  <Field
                    label="Quantity"
                    required
                    invalid={showItemErrors && invalidItemNumber(item.qty)}
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={item.qty}
                    onChange={(value) => changeItem(index, "qty", value)}
                  />

                  <Field
                    label="Rate"
                    required
                    invalid={showItemErrors && invalidItemNumber(item.rate)}
                    type="number"
                    min="0"
                    step="0.0001"
                    value={item.rate}
                    onChange={(value) => changeItem(index, "rate", value)}
                  />

                  <div>
                    <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Gross Amount
                    </span>
                    <div className="flex h-10 items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-sm font-bold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300">
                      ৳ {money(itemAmount(item))}
                    </div>
                  </div>

                  <Field
                    label="VAT (+)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.vatAmount}
                    onChange={(value) => changeItem(index, "vatAmount", value)}
                  />

                  <Field
                    label="Tax (-)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.taxAmount}
                    onChange={(value) => changeItem(index, "taxAmount", value)}
                  />

                  <div>
                    <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Item Net
                    </span>
                    <div className="flex h-10 items-center rounded-lg bg-emerald-50 px-3 text-sm font-bold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                      ৳{" "}
                      {money(
                        itemAmount(item) +
                          Number(item.vatAmount || 0) -
                          Number(item.taxAmount || 0),
                      )}
                    </div>
                  </div>
                </div>

                <details
                  className="expenditure-allocation border-t border-dashed border-slate-200 px-4 pb-4 pt-3 dark:border-slate-700"
                  open={[
                    "departmentId",
                    "costCenterId",
                    "vehicleId",
                    "farmId",
                    "flockId",
                    "employeeId",
                    "projectId",
                    "payment_method",
                    "payment_head_id",
                  ].some((key) => Boolean(item[key]))}
                >
                  <summary className="cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-300">
                    More Details · Cost Allocation & Operational References
                  </summary>

                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
                    <SearchSelect
                      label="Department"
                      value={item.departmentId}
                      options={options.departments}
                      disabled={loading}
                      onChange={(value) =>
                        changeItem(index, "departmentId", value)
                      }
                    />

                    <SearchSelect
                      label="Vehicle"
                      value={item.vehicleId}
                      options={options.vehicles}
                      disabled={loading}
                      onChange={(value) =>
                        changeItem(index, "vehicleId", value)
                      }
                    />

                    <SearchSelect
                      label="Flock"
                      value={item.flockId}
                      options={options.flocks}
                      disabled={loading}
                      onChange={(value) => changeItem(index, "flockId", value)}
                    />

                    <SearchSelect
                      label="Employee"
                      value={item.employeeId}
                      options={options.employees}
                      disabled={loading}
                      onChange={(value) =>
                        changeItem(index, "employeeId", value)
                      }
                    />

                    <ItemPaymentFields
                      item={item}
                      disabled={loading}
                      onChange={(key, value) => changeItem(index, key, value)}
                    />

                    <Field
                      label="Cost Center ID"
                      type="number"
                      min="1"
                      value={item.costCenterId}
                      onChange={(value) =>
                        changeItem(index, "costCenterId", value)
                      }
                    />

                    <Field
                      label="Farm ID"
                      type="number"
                      min="1"
                      value={item.farmId}
                      onChange={(value) => changeItem(index, "farmId", value)}
                    />

                    <Field
                      label="Project ID"
                      type="number"
                      min="1"
                      value={item.projectId}
                      onChange={(value) =>
                        changeItem(index, "projectId", value)
                      }
                    />
                  </div>
                </details>
              </div>
            ))}
          </div>
        </Section>

        <Section
          className="expenditure-workspace-document"
          icon={FiImage}
          title="Supporting Document"
          subtitle="Attach a receipt, invoice or expense proof"
        >
          <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
            <div>
              <label className="group flex min-h-[190px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 p-6 text-center transition hover:border-indigo-500 hover:bg-indigo-50 dark:border-indigo-700 dark:bg-indigo-950/20">
                <FiUploadCloud size={36} className="mb-3 text-indigo-500" />

                <span className="text-sm font-bold">
                  Click to Upload Expense Image
                </span>

                <span className="mt-2 text-xs text-slate-500">
                  Invoice / Receipt / Supporting Document
                </span>

                <span className="mt-2 text-xs text-slate-400">
                  JPG, PNG, WebP · Maximum 10 MB
                </span>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageSelect}
                  className="hidden"
                  disabled={saving}
                />
              </label>

              {selectedImage && (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm dark:border-emerald-800 dark:bg-emerald-950/20">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-emerald-700">
                      {selectedImage.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(selectedImage.size / 1024).toFixed(1)} KB
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedImage(null)}
                    disabled={saving}
                    className="rounded-lg p-2 text-red-600"
                    title="Cancel new image selection"
                  >
                    <FiXCircle size={20} />
                  </button>
                </div>
              )}
            </div>

            <div className="flex min-h-[190px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 p-3 dark:border-slate-700 dark:bg-slate-800">
              {imageLoading ? (
                <p className="text-sm text-slate-500">Loading image...</p>
              ) : imagePreview || existingImage?.imageUrl ? (
                <div className="w-full">
                  <a
                    href={imagePreview || existingImage.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <img
                      src={imagePreview || existingImage.imageUrl}
                      alt="Expenditure document"
                      className="max-h-[230px] w-full rounded-lg object-contain"
                    />
                  </a>

                  <p className="mt-2 text-center text-xs text-slate-500">
                    {selectedImage
                      ? "New image preview"
                      : "Currently saved image"}
                  </p>
                </div>
              ) : (
                <div className="text-center text-slate-400">
                  <FiImage size={35} className="mx-auto mb-2" />
                  <p className="text-xs">No image selected</p>
                </div>
              )}
            </div>
          </div>

          {existingImage && selectedImage && (
            <p className="mt-3 text-xs text-amber-600">
              The selected image will replace the existing image when you update
              the voucher.
            </p>
          )}
        </Section>

        {/* Summary */}
        <Section
          className="expenditure-workspace-review"
          icon={FiCheckCircle}
          title="Remarks & Supporting Notes"
          subtitle="Additional context and supporting notes"
        >
          <div className="mt-5">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Remarks / Supporting Notes
              </span>
              <textarea
                rows={2}
                value={form.remarks}
                onChange={(e) => changeField("remarks", e.target.value)}
                placeholder="Additional context, justification, invoice details or approval notes..."
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
          </div>
        </Section>

        {/* Bottom toolbar */}
        <div className="expenditure-workspace-footer sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 px-5 py-4 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {form.items.length} expense item(s)
            </p>
            <p className="text-xl font-extrabold text-emerald-600">
              Net Payable: ৳ {money(totals.net)}
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate("/expenditure-vouchers")}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold dark:border-slate-700"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <FiSave />
              {saving
                ? "Saving..."
                : isEdit
                  ? "Update Voucher"
                  : "Save as Draft"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
