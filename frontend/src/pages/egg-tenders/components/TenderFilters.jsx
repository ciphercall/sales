import { EggField, EggFilterPanel } from "@/components/egg";

/**
 * Presentational filter bar for the Egg Tender list page.
 *
 * `filters` shape: `{ q, status, sectorId, dateFrom, dateTo }`.
 * `onChange(name, value)` keeps the state ownership in the page.
 * `sectorOptions` is a `[{ value, label }]` list built from `getOptions()`.
 */

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending" },
  { value: "running", label: "Running" },
  { value: "closed", label: "Closed" },
];

export default function TenderFilters({
  filters = {},
  onChange,
  onSearch,
  onReset,
  loading = false,
  sectorOptions = [],
}) {
  const update = (name, value) => onChange?.(name, value);

  return (
    <EggFilterPanel
      onSearch={onSearch}
      onReset={onReset}
      loading={loading}
      gridClassName="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      extra="Filters apply when you press Search."
    >
      <EggField label="Tender Code" htmlFor="egg-tender-q">
        <input
          id="egg-tender-q"
          name="q"
          type="text"
          className="form-control py-2"
          placeholder="Search tender code"
          value={filters.q ?? ""}
          onChange={(event) => update("q", event.target.value)}
        />
      </EggField>

      <EggField label="Status" htmlFor="egg-tender-status">
        <select
          id="egg-tender-status"
          name="status"
          className="form-control py-2"
          value={filters.status ?? ""}
          onChange={(event) => update("status", event.target.value)}
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </EggField>

      <EggField label="Place" htmlFor="egg-tender-sector">
        <select
          id="egg-tender-sector"
          name="sectorId"
          className="form-control py-2"
          value={filters.sectorId ?? ""}
          onChange={(event) => update("sectorId", event.target.value)}
        >
          <option value="">All places</option>
          {sectorOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </EggField>

      <EggField label="Start Date" htmlFor="egg-tender-date-from">
        <input
          id="egg-tender-date-from"
          name="dateFrom"
          type="date"
          className="form-control py-2"
          value={filters.dateFrom ?? ""}
          onChange={(event) => update("dateFrom", event.target.value)}
        />
      </EggField>

      <EggField label="End Date" htmlFor="egg-tender-date-to">
        <input
          id="egg-tender-date-to"
          name="dateTo"
          type="date"
          className="form-control py-2"
          value={filters.dateTo ?? ""}
          onChange={(event) => update("dateTo", event.target.value)}
        />
      </EggField>
    </EggFilterPanel>
  );
}
