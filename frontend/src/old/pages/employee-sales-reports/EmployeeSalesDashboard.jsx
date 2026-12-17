import React, { useMemo, useState, useEffect } from "react";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import EmpSalesGroupService from "@/services/EmpSalesGroupService.js";
import ReactSelect from "react-select";
import Button from "@/old/components/ui/Button.jsx";
import BackButton from "@/old/components/ui/BackButton.jsx";
import EmployeeService from "@/services/EmployeeService.js";
import ZoneService from "@/services/ZoneService.js";
import DealerService from "@/services/DealerService.js";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout.js";
import DealerLedgerReport from "@/old/pages/employee-sales-reports/DealerLedgerReport.jsx";

const SELECT_ALL_OPTION = {
  label: "Select All",
  value: "__all__",
};

const DEALER_TYPE_OPTIONS = [
  { label: "Feed", value: "feed" },
  { label: "Chicks", value: "chicks" },
  { label: "Egg", value: "egg" },
  { label: "Fertilizer", value: "fertilizer" },
  { label: "Live Bird", value: "live_bird" },
  { label: "Cull Bird", value: "cull_bird" },
];

const getInitialFilters = () => ({
  employeeId: [],
  zoneId: [],
  from: "",
  to: "",
  module: "all",
  dealerId: [],
  perPage: 50,
  page: 1,
});
const buildReportPayload = (filters, page = filters.page) => ({
  employeeIds:
    filters.employeeId === "all" ? "all" : filters.employeeId.map(Number),
  dealerTypes:
    filters.module === "all"
      ? "all"
      : (Array.isArray(filters.module) ? filters.module : [filters.module]).map(
          String,
        ),
  fromDate: filters.from,
  toDate: filters.to,
  zoneIds: filters.zoneId === "all" ? "all" : filters.zoneId.map(Number),
  dealerIds: filters.dealerId === "all" ? "all" : filters.dealerId.map(Number),
  perPage: Number(filters.perPage || 50),
  page: Number(page || 1),
});

const getResolvedZoneName = (item) =>
  item?._resolvedZoneName ||
  item?.zoneName ||
  item?.zone?.zoneName ||
  item?.zone?.name ||
  "No Zone";

export default function EmployeeSalesDashboard() {
  const svc = useMemo(() => new EmpSalesGroupService(), []);

  const [filters, setFilters] = useState(getInitialFilters);

  const [employees, setEmployees] = useState([]);
  const [employeeSource, setEmployeeSource] = useState([]);

  const [employee, setEmployee] = useState([]);
  const [zones, setZones] = useState([]);
  const [zone, setZone] = useState([]);
  const [dealerTypes, setDealerTypes] = useState([SELECT_ALL_OPTION]);
  const [dealerSource, setDealerSource] = useState([]);
  const [allDealers, setAllDealers] = useState([]);
  const [dealer, setDealer] = useState([]);

  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [searched, setSearched] = useState(false);

  const dispatch = useDispatch();

  const onChange = (k, v) => {
    setFilters((p) => ({
      ...p,
      [k]: v,
      ...(k !== "page" ? { page: 1 } : {}),
    }));
  };

  const reactSelectStyles = {
    control: (base) => ({ ...base, minHeight: 40 }),
    valueContainer: (base) => ({ ...base, minHeight: 40, padding: "2px 10px" }),
    indicatorsContainer: (base) => ({ ...base, minHeight: 40 }),
  };

  const employeeOptions = useMemo(
    () => [SELECT_ALL_OPTION, ...employees],
    [employees],
  );
  const zoneOptions = useMemo(() => [SELECT_ALL_OPTION, ...zones], [zones]);
  const dealerTypeOptions = useMemo(
    () => [SELECT_ALL_OPTION, ...DEALER_TYPE_OPTIONS],
    [],
  );
  const dealerOptions = useMemo(
    () => [SELECT_ALL_OPTION, ...allDealers],
    [allDealers],
  );

  // const getDealersByZone = async (zoneIds = []) => {
  //   const selectedZoneIds = Array.isArray(zoneIds) ? zoneIds : [];
  //   const zoneFilters = selectedZoneIds.length ? selectedZoneIds : [""];
  //   const responses = await Promise.all(
  //     zoneFilters.map((zoneId) =>
  //       new DealerService().getAll(
  //         "",
  //         "",
  //         "",
  //         zoneId,
  //         "",
  //         "",
  //         "",
  //         "",
  //         1,
  //         10000,
  //       ),
  //     ),
  //   );

  //   const uniqueDealers = Array.from(
  //     new Map(
  //       responses
  //         .flatMap((response) => response?.mergedData || [])
  //         .map((item) => [item.id, item]),
  //     ).values(),
  //   );

  //   setAllDealers(
  //     uniqueDealers.map((item) => ({
  //       label: `${item?.tradeName || "Unknown"} (${item?.dealerCode || "-"})`,
  //       value: item?.id,
  //     })),
  //   );
  // };

  const formatEmployeeOptions = (employeeList = []) => {
    const uniqueEmployees = Array.from(
      new Map(
        employeeList.map((item) => [Number(item.employeeId), item]),
      ).values(),
    );

    return uniqueEmployees
      .sort((a, b) =>
        String(a?.employeeName || "").localeCompare(
          String(b?.employeeName || ""),
        ),
      )
      .map((item) => ({
        label: `${item?.employeeName || "Unknown"} (${getResolvedZoneName(item)})`,
        value: Number(item.employeeId),
        zoneId: Number(item?.zoneId),
        zoneName: getResolvedZoneName(item),
      }));
  };

  const formatDealerOptions = (dealerList = []) => {
    const uniqueDealers = Array.from(
      new Map(dealerList.map((item) => [Number(item.id), item])).values(),
    );

    return uniqueDealers
      .sort((a, b) =>
        String(a?.tradeName || "").localeCompare(String(b?.tradeName || "")),
      )
      .map((item) => ({
        label: `${item?.tradeName || "Unknown"} (${getResolvedZoneName(item)})`,
        value: Number(item.id),
        zoneId: Number(item?.zoneId),
        zoneName: getResolvedZoneName(item),
      }));
  };

  const getDealerList = async (zoneNameMap = new Map()) => {
    try {
      const response = await new DealerService().getFeedDealList();

      const dealerList = Array.isArray(response)
        ? response
        : response?.mergedData || response?.data?.data || response?.data || [];

      console.log("Feed dealer first item:", dealerList?.[0]);

      const dealersWithZoneName = dealerList.map((item) => ({
        ...item,
        _resolvedZoneName:
          item?.zoneName ||
          item?.zone?.zoneName ||
          zoneNameMap.get(Number(item?.zoneId)) ||
          "No Zone",
      }));

      setDealerSource(dealersWithZoneName);
      setAllDealers(formatDealerOptions(dealersWithZoneName));
    } catch (err) {
      setDealerSource([]);
      setAllDealers([]);
      console.error("Dealer load error:", err);
      throw err;
    }
  };

  const handleMultiSelectChange = (
    filterKey,
    setSelected,
    selectedOptions,
    actionMeta,
  ) => {
    const selected = selectedOptions || [];
    const selectAllClicked =
      actionMeta?.option?.value === SELECT_ALL_OPTION.value;

    const nextOptions = selectAllClicked
      ? [SELECT_ALL_OPTION]
      : selected.filter((option) => option.value !== SELECT_ALL_OPTION.value);

    setSelected(nextOptions);
    onChange(
      filterKey,
      selectAllClicked ? "all" : nextOptions.map((option) => option.value),
    );
  };

  // const handleZoneChange = async (selected, actionMeta) => {
  //   const selectedOptions = selected || [];
  //   const selectAllClicked =
  //     actionMeta?.option?.value === SELECT_ALL_OPTION.value;
  //   const zoneIds = selectAllClicked
  //     ? []
  //     : selectedOptions
  //         .filter((option) => option.value !== SELECT_ALL_OPTION.value)
  //         .map((option) => option.value);

  //   handleMultiSelectChange("zoneId", setZone, selected, actionMeta);
  //   setDealer([]);
  //   onChange("dealerId", []);

  //   try {
  //     await getDealersByZone(zoneIds);
  //   } catch (err) {
  //     setAllDealers([]);
  //     toast.error("Failed to load dealers for the selected zone!");
  //     console.error(err);
  //   }
  // };

  const handleZoneChange = (selected, actionMeta) => {
    const selectedOptions = selected || [];

    const selectAllClicked =
      actionMeta?.option?.value === SELECT_ALL_OPTION.value;

    const selectedZoneIds = selectAllClicked
      ? []
      : selectedOptions
          .filter((option) => option.value !== SELECT_ALL_OPTION.value)
          .map((option) => Number(option.value));

    const nextZoneSelection = selectAllClicked
      ? [SELECT_ALL_OPTION]
      : selectedOptions.filter(
          (option) => option.value !== SELECT_ALL_OPTION.value,
        );

    setZone(nextZoneSelection);
    setDealer([]);
    setEmployee([]);

    setFilters((previous) => ({
      ...previous,
      zoneId: selectAllClicked ? "all" : selectedZoneIds,
      employeeId: [],
      dealerId: [],
      page: 1,
    }));

    if (selectAllClicked || selectedZoneIds.length === 0) {
      setEmployees(formatEmployeeOptions(employeeSource));
      setAllDealers(formatDealerOptions(dealerSource));

      return;
    }

    const zoneWiseEmployees = employeeSource.filter((item) =>
      selectedZoneIds.includes(Number(item.zoneId)),
    );

    const zoneWiseDealers = dealerSource.filter((item) =>
      selectedZoneIds.includes(Number(item.zoneId)),
    );

    setEmployees(formatEmployeeOptions(zoneWiseEmployees));
    setAllDealers(formatDealerOptions(zoneWiseDealers));
  };

  async function getSupplements() {
    try {
      const empData = await new EmployeeService().getSalesEmpList();
      const zoneData = await new ZoneService().getAll();
      const employeeList = Array.isArray(empData)
        ? empData
        : empData?.data?.data || empData?.data || [];

      const realZoneList = Array.isArray(zoneData)
        ? zoneData
        : zoneData?.data?.data || zoneData?.data || [];

      const zoneNameMap = new Map(
        realZoneList.map((item) => [Number(item.id), item.zoneName]),
      );

      const filteredEmp = employeeList.filter(
        (emp) => emp?.departmentName === "Sales & Marketing",
      );

      const employeesWithZoneName = filteredEmp.map((emp) => ({
        ...emp,
        _resolvedZoneName:
          emp?.zoneName ||
          emp?.zone?.zoneName ||
          zoneNameMap.get(Number(emp?.zoneId)) ||
          "No Zone",
      }));

      const zoneList = realZoneList
        .map((item) => ({
          label: item?.zoneName,
          value: Number(item?.id),
        }))
        .filter((item) => item.value && item.label)
        .sort((a, b) => String(a.label).localeCompare(String(b.label)));

      setEmployeeSource(employeesWithZoneName);
      setEmployees(formatEmployeeOptions(employeesWithZoneName));
      setZones(zoneList);
      await getDealerList(zoneNameMap);
    } catch (err) {
      toast.error("Failed to load Sales Person, Zone or Dealer!");
      console.error(err);
    }
  }

  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  const handleReset = () => {
    setFilters(getInitialFilters());
    setEmployee([]);
    setZone([]);
    setDealer([]);
    setDealerTypes([SELECT_ALL_OPTION]);
    // getDealersByZone().catch((err) => {
    //   setAllDealers([]);
    //   toast.error("Failed to reload dealers!");
    //   console.error(err);
    // });
    setReport(null);
    setSearched(false);
    setEmployees(formatEmployeeOptions(employeeSource));
    setAllDealers(formatDealerOptions(dealerSource));
  };

  const loadReport = async () => {
    setLoading(true);
    setSearched(true);

    try {
      const data = await svc.getReport(buildReportPayload(filters));
      setReport(data);
    } catch (e) {
      toast.error(
        e?.response?.data?.message || e.message || "Something went wrong",
      );
      setReport(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (!filters.employeeId.length) {
      toast.error("Sales Person নির্বাচন করুন (Employee required)");
      return;
    }

    return loadReport();
  };

  const handleReload = () => loadReport();

  return (
    <div className="p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Employee Sales Report</h2>
        <BackButton />
      </div>

      {/* Filters */}
      <div className="my-4 rounded-xl border border-primary-500/60 p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-12 xl:items-end">
          {/* Sales Person */}
          <div className="min-w-0 xl:col-span-3">
            <label className="mb-1 block text-sm font-medium">
              Sales Person
            </label>
            <ReactSelect
              isMulti
              closeMenuOnSelect={false}
              className="react-select"
              classNamePrefix="select"
              styles={reactSelectStyles}
              value={employee}
              options={employeeOptions}
              isClearable
              placeholder="Select sales person"
              onChange={(selected, actionMeta) =>
                handleMultiSelectChange(
                  "employeeId",
                  setEmployee,
                  selected,
                  actionMeta,
                )
              }
            />
          </div>

          {/* Zone */}
          <div className="min-w-0 xl:col-span-3">
            <label className="mb-1 block text-sm font-medium">Zone Name</label>
            <ReactSelect
              isMulti
              closeMenuOnSelect={false}
              className="react-select"
              classNamePrefix="select"
              styles={reactSelectStyles}
              value={zone}
              options={zoneOptions}
              isClearable
              placeholder="Select zone"
              onChange={handleZoneChange}
            />
          </div>

          {/* Dealer */}
          <div className="min-w-0 xl:col-span-3">
            <label className="mb-1 block text-sm font-medium">Dealer</label>
            <ReactSelect
              isMulti
              closeMenuOnSelect={false}
              className="react-select"
              classNamePrefix="select"
              styles={reactSelectStyles}
              value={dealer}
              options={dealerOptions}
              isClearable
              placeholder="Select dealer"
              onChange={(selected, actionMeta) =>
                handleMultiSelectChange(
                  "dealerId",
                  setDealer,
                  selected,
                  actionMeta,
                )
              }
            />
          </div>

          {/* Dealer Type */}
          <div className="min-w-0 xl:col-span-3">
            <label className="mb-1 block text-sm font-medium">
              Dealer Type
            </label>
            <ReactSelect
              isMulti
              closeMenuOnSelect={false}
              className="react-select"
              classNamePrefix="select"
              styles={reactSelectStyles}
              value={dealerTypes}
              options={dealerTypeOptions}
              isClearable
              placeholder="Select dealer type"
              onChange={(selected, actionMeta) =>
                handleMultiSelectChange(
                  "module",
                  setDealerTypes,
                  selected,
                  actionMeta,
                )
              }
            />
          </div>

          {/* From */}
          <div className="min-w-0 xl:col-span-3">
            <label className="mb-1 block text-sm font-medium">From Date</label>
            <Flatpickr
              value={filters.from}
              className="flatpickr-input h-10 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-slate-700 outline-none transition-colors hover:border-primary-400 focus:border-primary-500 dark:border-slate-600 dark:text-slate-200 dark:hover:border-primary-500"
              placeholder="yyyy-mm-dd"
              options={{ dateFormat: "Y-m-d" }}
              onChange={(dates, dateStr) => onChange("from", dateStr)}
            />
          </div>

          {/* To */}
          <div className="min-w-0 xl:col-span-3">
            <label className="mb-1 block text-sm font-medium">To Date</label>
            <Flatpickr
              value={filters.to}
              className="flatpickr-input h-10 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-slate-700 outline-none transition-colors hover:border-primary-400 focus:border-primary-500 dark:border-slate-600 dark:text-slate-200 dark:hover:border-primary-500"
              placeholder="yyyy-mm-dd"
              options={{ dateFormat: "Y-m-d" }}
              onChange={(dates, dateStr) => onChange("to", dateStr)}
            />
          </div>

          {/* Reset */}
          <div className="sm:col-span-1 xl:col-span-2 xl:col-start-9">
            <Button
              className="btn btn-sm h-10 w-full items-center rounded-lg bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 px-5 py-2 text-center text-base font-medium text-white transition-all duration-150 hover:bg-gradient-to-br focus:outline-none focus:ring-4 focus:ring-purple-300 dark:focus:ring-purple-800"
              isLoading={loading}
              onClick={handleSearch}
              disabled={loading}
            >
              Search
            </Button>
          </div>

          {/* Search */}
          <div className="sm:col-span-1 xl:col-span-2 xl:col-start-11">
            <Button
              className="btn btn-sm h-10 w-full items-center rounded-lg bg-gradient-to-r from-red-500 via-red-600 to-red-700 px-5 py-2 text-center text-base font-medium text-white transition-all duration-150 hover:bg-gradient-to-br focus:outline-none focus:ring-4 focus:ring-red-300 dark:focus:ring-red-800"
              onClick={handleReset}
              disabled={loading}
            >
              Reset
            </Button>
          </div>
        </div>
      </div>
      {/* table */}
      <DealerLedgerReport
        reportData={report}
        reloading={loading}
        onReload={handleReload}
        zoneNames={Object.fromEntries(
          zones.map((item) => [Number(item.value), item.label]),
        )}
      />
      {/* No data */}
      {searched &&
        !loading &&
        (!report || (report?.dealers?.data?.length ?? 0) === 0) && (
          <div className="mt-4 rounded-lg border border-indigo-600/30 p-3 text-sm text-slate-300">
            কোনো ডাটা পাওয়া যায়নি। ফিল্টার পরিবর্তন করে আবার Search করুন।
          </div>
        )}
    </div>
  );
}
