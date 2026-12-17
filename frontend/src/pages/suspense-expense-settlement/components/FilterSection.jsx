import { TableFilters } from "@/components/table";
import { useEffect } from "react";
import { useGlobalData } from "../SettlementDataContext";
import { LabelField, SelectField, InputField } from "./FormFields";
export default function FilterSection({
  filters,
  setFilters,
  onSearch,
  onReset,
  loading,
}) {
  const { filterEmployeesData, companiesData, sectorsData, fetchData } =
    useGlobalData();
  useEffect(() => {
    fetchData("sectors");
    fetchData("companies");
    fetchData("filterEmployees");
  }, [fetchData]);
  const change = (event) =>
    setFilters((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  return (
    <TableFilters onSearch={onSearch} onReset={onReset} loading={loading}>
      {[
        ["company_id", "Company", companiesData],
        ["sector_id", "Sector", sectorsData],
        ["employee_id", "Employee", filterEmployeesData],
      ].map(([name, label, options]) => (
        <div key={name}>
          <LabelField htmlFor={name}>{label}</LabelField>
          <SelectField
            id={name}
            name={name}
            options={options}
            value={filters[name]}
            onChange={change}
            placeholder={`Select ${label}`}
            isMultiple
          />
        </div>
      ))}
      <div>
        <LabelField htmlFor="status">Status</LabelField>
        <SelectField
          id="status"
          name="status"
          options={["pending", "approved", "settled", "declined"].map(
            (value) => ({
              value,
              label: value[0].toUpperCase() + value.slice(1),
            }),
          )}
          value={filters.status}
          onChange={change}
          placeholder="Select Option"
        />
      </div>
      <div>
        <LabelField htmlFor="start_date">Start Date</LabelField>
        <InputField
          id="start_date"
          name="start_date"
          type="date"
          value={filters.start_date}
          onChange={change}
        />
      </div>
      <div>
        <LabelField htmlFor="end_date">End Date</LabelField>
        <InputField
          id="end_date"
          name="end_date"
          type="date"
          value={filters.end_date}
          onChange={change}
        />
      </div>
    </TableFilters>
  );
}
