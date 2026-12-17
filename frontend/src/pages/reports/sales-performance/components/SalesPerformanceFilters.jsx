import React from "react";
import ReactSelect from "@/components/ui/LayeredSelect";
import Button from "@/components/ui/Button";

const defaultTypeOptions = [
  { label: "Egg", value: "egg" },
  { label: "Feed", value: "feed" },
  { label: "Chicks", value: "chicks" },
];

const defaultGroupByOptions = [
  { label: "Total", value: "total" },
  { label: "Monthly", value: "monthly" },
];

const SalesPerformanceFilters = ({
  filters,
  setFilters,
  onSearch,
  onReset,
  onPrint,
  printPreview,
  canPrint,
  loading = false,
  typeOptions = defaultTypeOptions,
  groupByOptions = defaultGroupByOptions,
}) => {
  return (
    <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl border border-primary-500 p-4 md:grid-cols-3 xl:grid-cols-5">
      {/* Types */}
      <div className="md:col-span-2 xl:col-span-2">
        <label className="mb-1 block text-sm font-medium">Types</label>
        <ReactSelect
          isMulti
          options={typeOptions}
          value={filters.types}
          onChange={(val) => setFilters({ ...filters, types: val || [] })}
          classNamePrefix="select"
        />
      </div>

      {/* View (Total / Monthly) */}
      <div className="xl:col-span-1">
        <label className="mb-1 block text-sm font-medium">View</label>
        <ReactSelect
          options={groupByOptions}
          value={groupByOptions.find((x) => x.value === filters.groupBy)}
          onChange={(val) =>
            setFilters({ ...filters, groupBy: val?.value || "total" })
          }
          classNamePrefix="select"
        />
      </div>

      {/* Dates */}
      <div className="xl:col-span-1">
        <label className="mb-1 block text-sm font-medium">Start Date</label>
        <input
          type="date"
          className="form-control w-full py-2"
          value={filters.start}
          onChange={(e) => setFilters({ ...filters, start: e.target.value })}
        />
      </div>

      <div className="xl:col-span-1">
        <label className="mb-1 block text-sm font-medium">End Date</label>
        <input
          type="date"
          className="form-control w-full py-2"
          value={filters.end}
          onChange={(e) => setFilters({ ...filters, end: e.target.value })}
        />
      </div>

      {/* Search button */}
      <div className="flex flex-wrap items-center gap-2 md:col-span-3 xl:col-span-5">
        <Button
          className="btn btn-primary btn-sm"
          disabled={loading}
          isLoading={loading}
          onClick={onSearch}
        >
          Search
        </Button>
        <Button
          text="Reset"
          onClick={onReset}
          disabled={loading}
          className="btn-sm bg-purple-600 text-white"
        />
        <Button
          text={printPreview ? "Close Print" : "Print Report"}
          icon="heroicons:printer"
          onClick={onPrint}
          disabled={loading || !canPrint}
          className="btn-sm ml-auto bg-primary-600 text-white"
        />
      </div>
    </div>
  );
};

export default SalesPerformanceFilters;
