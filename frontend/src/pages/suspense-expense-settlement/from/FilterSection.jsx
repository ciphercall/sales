import { useEffect } from "react";
import {
  MagnifyingGlassIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import { useGlobalData } from "../SettlementDataContext";
import { LabelField, SelectField } from "../components/FormFields";
export default function FilterSection({
  filters,
  setFilters,
  companies = [],
  onSearch,
  onReset,
  loading,
}) {
  const {
    sectorsData,
    filterEmployeesData,
    lookupErrors = {},
    fetchData,
  } = useGlobalData();
  useEffect(() => {
    fetchData("filterEmployees");
    fetchData("sectors");
  }, [fetchData]);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!loading) onSearch();
      }}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800"
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="rounded-lg bg-primary-500/10 p-2 text-primary-500">
          <MagnifyingGlassIcon className="h-5 w-5" />
        </span>
        <h5 className="text-base font-semibold">Search Suspense</h5>
      </div>
      <div className="grid min-w-0 gap-3 md:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] xl:items-end">
        {[
          ["company_id", "Company", companies],
          ["sector_id", "Sector", sectorsData],
          ["employee_id", "Employee", filterEmployeesData],
        ].map(([name, label, options]) => (
          <div key={name}>
            <LabelField htmlFor={name}>{label}</LabelField>
            <SelectField
              name={name}
              id={name}
              options={options}
              value={filters[name]}
              placeholder={`Select ${label}`}
              onChange={(event) =>
                setFilters((previous) => ({
                  ...previous,
                  [name]: event.target.value,
                }))
              }
            />
            {name === "employee_id" && lookupErrors.filterEmployees && (
              <div role="alert" className="mt-2 text-sm text-danger-500">
                {lookupErrors.filterEmployees}{" "}
                <button
                  type="button"
                  className="underline"
                  onClick={() => fetchData("filterEmployees")}
                >
                  Retry employees
                </button>
              </div>
            )}
          </div>
        ))}
        <div className="flex justify-end gap-2 pt-1 xl:pb-0.5">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <ArrowPathIcon className="h-4 w-4" />
            Reset
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-600 disabled:opacity-50"
          >
            <MagnifyingGlassIcon className="h-4 w-4" />
            {loading ? "Searching…" : "Search"}
          </button>
        </div>
      </div>
    </form>
  );
}
