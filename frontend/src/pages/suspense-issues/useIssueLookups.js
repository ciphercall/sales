import SalesEmployeeFlatService from "@/services/SalesEmployeeFlatService";
const employeeService = new SalesEmployeeFlatService();
import { useEffect, useState } from "react";
export default function useIssueLookups(
  service,
  mode = "form",
  companyId = "",
) {
  const [employeeState, setEmployeeState] = useState({
    companyId: "",
    employees: [],
    loading: false,
    error: "",
  });
  const [data, setData] = useState({
    companies: [],
    sectors: [],
    employees: [],
    banks: [],
    loading: true,
  });
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      service.getCompanies(),
      service.getSectors(),
      service.getBankList(),
    ]).then((results) => {
      if (!active) return;
      const list = (index) =>
        results[index].status === "fulfilled" &&
        Array.isArray(results[index].value)
          ? results[index].value
          : [];
      setData({
        companies: list(0),
        sectors: list(1),
        employees: [],
        banks: list(2),
        bankError:
          results[2].status === "rejected"
            ? "Payment heads could not be loaded."
            : "",
        loading: false,
      });
    });
    return () => {
      active = false;
    };
  }, [service]);

  useEffect(() => {
    let active = true;
    if (mode !== "filters" && !companyId) {
      setEmployeeState({ companyId, employees: [], loading: false, error: "" });
      return;
    }
    setEmployeeState({ companyId, employees: [], loading: true, error: "" });
    const request =
      mode === "filters"
        ? employeeService.getAll()
        : employeeService.employeeeSuspenseLedgers(companyId);
    request
      .then((employees) => {
        if (active)
          setEmployeeState({
            companyId,
            employees: Array.isArray(employees) ? employees : [],
            loading: false,
            error: "",
          });
      })
      .catch(() => {
        if (active)
          setEmployeeState({
            companyId,
            employees: [],
            loading: false,
            error:
              "Employees could not be loaded. Please select the company again to retry.",
          });
      });
    return () => {
      active = false;
    };
  }, [mode, companyId]);
  const employees =
    employeeState.companyId === companyId ? employeeState.employees : [];
  return {
    ...data,
    employees,
    employeesLoading: employeeState.loading,
    employeeError: employeeState.error,
    companyOptions: data.companies.map((company) => ({
      value: company.id,
      label: company.nameEn || company.name,
    })),
    sectorOptions: data.sectors.map((sector) => ({
      value: sector.id,
      label: sector.name,
    })),
    employeeOptions: employees.map((employee) => ({
      value: employee.employeeId ?? employee.id,
      label: employee.employeeName,
    })),
    bankOptions: data.banks.map((bank) => ({
      value: bank.id,
      label: bank.shortName || bank.name || bank.bankName,
    })),
  };
}
