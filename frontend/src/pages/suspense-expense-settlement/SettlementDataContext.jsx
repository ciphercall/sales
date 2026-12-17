import SettlementService from "@/services/SettlementService";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
const GlobalDataContext = createContext(null);
const service = new SettlementService();
const loaders = {
  companies: async () =>
    (await service.getCompanies()).map((company) => ({
      value: company.id,
      label: company.nameEn || company.name,
    })),
  sectors: async () =>
    (await service.getSectors()).map((sector) => ({
      value: sector.id,
      label: sector.name,
    })),
  filterEmployees: async () =>
    (await service.getEmployees()).map((employee) => ({
      value: employee.employeeId ?? employee.id,
      label: employee.designationName
        ? `${employee.employeeName} - ${employee.designationName}`
        : employee.employeeName,
    })),
  expenseNames: async () =>
    (await service.getExpenseHeads()).map((head) => ({
      value: head.id,
      label: head.name,
    })),
  bankLists: async () =>
    (await service.getBankList()).map((bank) => ({
      value: bank.id,
      label: bank.shortName || bank.name,
    })),
};
export function GlobalDataProvider({ children }) {
  const [data, setData] = useState({});
  const requests = useRef(new Map());
  const [errors, setErrors] = useState({});
  const fetchData = useCallback((type) => {
    if (!requests.current.has(type)) {
      setErrors((previous) => ({ ...previous, [type]: "" }));
      const request = loaders[type]()
        .then((options) => {
          setData((previous) => ({
            ...previous,
            [type]: options,
          }));
        })
        .catch(() => {
          requests.current.delete(type);
          setErrors((previous) => ({
            ...previous,
            [type]: "Could not load options. Please retry.",
          }));
        });
      requests.current.set(type, request);
    }
    return requests.current.get(type);
  }, []);
  return (
    <GlobalDataContext.Provider
      value={{
        lookupErrors: errors,
        employeesData: data.filterEmployees ?? [],
        filterEmployeesData: data.filterEmployees ?? [],
        companiesData: data.companies ?? [],
        sectorsData: data.sectors ?? [],
        expensesAllData: data.expenseNames ?? [],
        bankListsData: data.bankLists ?? [],
        fetchData,
      }}
    >
      {children}
    </GlobalDataContext.Provider>
  );
}
export const useGlobalData = () => useContext(GlobalDataContext);
