import Select from "react-select";
import { EggField, EggFilterPanel } from "@/components/egg";

/**
 * Presentational filter bar for the Egg Bid list page.
 *
 * `filters` shape:
 * `{ q, tenderId, dealerId, needsReview, parseSource, dateFrom, dateTo }`.
 *
 * The panel only renders the draft filters; the page owns the draft-vs-applied
 * behaviour (submit -> page 1, reset -> cleared + page 1).
 */

const NEEDS_REVIEW_OPTIONS = [
  { value: "1", label: "Needs review" },
  { value: "0", label: "Reviewed" },
];

const PARSE_SOURCE_OPTIONS = [
  { value: "rules", label: "Rules" },
  { value: "manual", label: "Manual" },
  { value: "ai", label: "AI" },
];

// Long dealer / tender lists stay searchable instead of a 500 row dropdown.
const SELECT_STYLES = {
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  control: (base) => ({ ...base, minHeight: 38 }),
};

export default function BidFilters({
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

  return (
    <EggFilterPanel
      onSearch={onSearch}
      onReset={onReset}
      loading={loading}
      gridClassName="sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7"
      extra="Filters apply when you press Search."
    >
      <EggField label="Search" htmlFor="egg-bid-q">
        <input
          id="egg-bid-q"
          name="q"
          type="text"
          className="form-control py-2"
          placeholder="Dealer, mobile, product"
          value={filters.q ?? ""}
          onChange={(event) => update("q", event.target.value)}
        />
      </EggField>

      <EggField label="Tender" htmlFor="egg-bid-tender">
        <Select
          inputId="egg-bid-tender"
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

      <EggField label="Dealer" htmlFor="egg-bid-dealer">
        <Select
          inputId="egg-bid-dealer"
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

      <EggField label="Review" htmlFor="egg-bid-review">
        <select
          id="egg-bid-review"
          name="needsReview"
          className="form-control py-2"
          value={filters.needsReview ?? ""}
          onChange={(event) => update("needsReview", event.target.value)}
        >
          <option value="">All bids</option>
          {NEEDS_REVIEW_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </EggField>

      <EggField label="Source" htmlFor="egg-bid-source">
        <select
          id="egg-bid-source"
          name="parseSource"
          className="form-control py-2"
          value={filters.parseSource ?? ""}
          onChange={(event) => update("parseSource", event.target.value)}
        >
          <option value="">All sources</option>
          {PARSE_SOURCE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </EggField>

      <EggField label="Start Date" htmlFor="egg-bid-date-from">
        <input
          id="egg-bid-date-from"
          name="dateFrom"
          type="date"
          className="form-control py-2"
          value={filters.dateFrom ?? ""}
          onChange={(event) => update("dateFrom", event.target.value)}
        />
      </EggField>

      <EggField label="End Date" htmlFor="egg-bid-date-to">
        <input
          id="egg-bid-date-to"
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
