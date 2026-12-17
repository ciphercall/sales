// Shared helpers for dealer detail pages (Overview, Sales, Payments,
// Statement, Detail Transactions). Extracted because every tab was
// redefining the same three functions — and they'd already drifted:
// e.g. Sales.jsx's ALL_TYPE_OPTIONS was missing "fertilizer"/"cullBird".

export const formatCurrency = (value) =>
  Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const toIsoDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// Matches the API's own default: last 7 days (filters.defaultDays === 7)
export const getDefaultDateRange = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 6); // 7 days inclusive of today
  return { start_date: toIsoDate(start), end_date: toIsoDate(end) };
};

// Single source of truth for every module the API can return day-groups
// for. Each tab used to hand-type its own subset of this list (and its
// own moduleAvailability object), which is how they drifted out of sync.
export const MODULES = [
  { key: "feed", label: "Feed" },
  { key: "chicks", label: "Chicks" },
  { key: "egg", label: "Egg" },
  { key: "fertilizer", label: "Fertilizer" },
  { key: "liveBird", label: "Live Bird" },
  { key: "cullBird", label: "Cull Bird" },
];

export const TYPE_FILTER_OPTIONS = [
  ...MODULES.map(({ key, label }) => ({ value: key, label })),
  { value: "all", label: "All" },
];
