import Select from "react-select";
import { EggField, EggFilterPanel } from "@/components/egg";

/**
 * Presentational filter bar for the Egg SMS message page.
 *
 * `filters` shape:
 * `{ q, dateFrom, dateTo, parseStatus, tenderId, dealerId }`.
 */

const PARSE_STATUS_OPTIONS = [
  { value: "parsed", label: "Parsed" },
  { value: "review", label: "Needs review" },
  { value: "unparsed", label: "Unparsed" },
  { value: "no_tender", label: "No tender" },
  { value: "no_dealer", label: "No dealer" },
];

const SELECT_STYLES = {
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  control: (base) => ({ ...base, minHeight: 38 }),
};

const FILTER_KEYS = [
  "q",
  "tenderId",
  "dealerId",
  "parseStatus",
  "dateFrom",
  "dateTo",
];

export default function MessageFilters({
  filters = {},
  onChange,
  onSearch,
  onReset,
  loading = false,
  tenderOptions = [],
  dealerOptions = [],
}) {
  const update = (name, value) => onChange?.(name, value);

  const selectedTender =
    tenderOptions.find(
      (option) => String(option.value) === String(filters.tenderId),
    ) || null;
  const selectedDealer =
    dealerOptions.find(
      (option) => String(option.value) === String(filters.dealerId),
    ) || null;

  const activeCount = FILTER_KEYS.filter(
    (key) => String(filters[key] ?? "").trim() !== "",
  ).length;

  return (
    <EggFilterPanel
      onSearch={onSearch}
      onReset={onReset}
      loading={loading}
      gridClassName="sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6"
      extra={
        <span>
          {activeCount
            ? `${activeCount} of ${FILTER_KEYS.length} filters set`
            : "No filters set — showing every message"}
        </span>
      }
    >
      <EggField label="Search" htmlFor="egg-message-q">
        <input
          id="egg-message-q"
          name="q"
          type="text"
          className="form-control py-2"
          placeholder="Mobile, message text"
          value={filters.q ?? ""}
          onChange={(event) => update("q", event.target.value)}
        />
      </EggField>

      <EggField label="Tender" htmlFor="egg-message-tender">
        <Select
          inputId="egg-message-tender"
          name="tenderId"
          className="react-select"
          classNamePrefix="select"
          options={tenderOptions}
          value={selectedTender}
          onChange={(option) => update("tenderId", option?.value ?? "")}
          isClearable
          isSearchable
          placeholder="All tenders"
          menuPortalTarget={document.body}
          styles={SELECT_STYLES}
          maxMenuHeight={240}
        />
      </EggField>

      <EggField label="Dealer" htmlFor="egg-message-dealer">
        <Select
          inputId="egg-message-dealer"
          name="dealerId"
          className="react-select"
          classNamePrefix="select"
          options={dealerOptions}
          value={selectedDealer}
          onChange={(option) => update("dealerId", option?.value ?? "")}
          isClearable
          isSearchable
          placeholder="All dealers"
          menuPortalTarget={document.body}
          styles={SELECT_STYLES}
          maxMenuHeight={240}
        />
      </EggField>

      <EggField label="Parse Status" htmlFor="egg-message-status">
        <select
          id="egg-message-status"
          name="parseStatus"
          className="form-control py-2"
          value={filters.parseStatus ?? ""}
          onChange={(event) => update("parseStatus", event.target.value)}
        >
          <option value="">All messages</option>
          {PARSE_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </EggField>

      <EggField label="Start Date" htmlFor="egg-message-date-from">
        <input
          id="egg-message-date-from"
          name="dateFrom"
          type="date"
          className="form-control py-2"
          value={filters.dateFrom ?? ""}
          onChange={(event) => update("dateFrom", event.target.value)}
        />
      </EggField>

      <EggField label="End Date" htmlFor="egg-message-date-to">
        <input
          id="egg-message-date-to"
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
