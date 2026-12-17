import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import WaveLoader from "@/components/ui/WaveLoader";
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import ReactSelect from "@/components/ui/LayeredSelect";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import DealerService from "@/services/DealerService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import LocationService from "@/services/LocationService";
import ZoneService from "@/services/ZoneService";
import EmployeeService from "@/services/EmployeeService";
import { FiRotateCw } from "react-icons/fi";
import { handleSidebarCollapsed } from "@/store/layout";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import { dealerColumns, dealerSortFields } from "./dealerColumns";
import { DealerActionCell } from "./DealerControls";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

const DealerIndex = () => {
  // Columns for showing data
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [totalRows, setTotalRows] = useState(0);

  const [applied, setApplied] = useState(Array(9).fill(""));
  const [printPreview, setPrintPreview] = useState(false);
  const [printData, setPrintData] = useState([]);
  const [printLoading, setPrintLoading] = useState(false);
  const reload = () => getAll(...applied, currentPage, rowsPerPage);
  function openPrint() {
    setPrintPreview((value) => !value);
  }
  // Dealer list
  const [dealers, setDealers] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const requestId = useRef(0);
  const dispatch = useDispatch();

  //  Call init theme like this

  // Supplementary form states
  const [zones, setZones] = useState([]);
  const [delCodes, setDelCodes] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [upazilas, setUpazilas] = useState([]);

  async function getAll(
    filterDealerCode,
    filterTradeName,
    filterPhone,
    filterZone,
    filterDistrict,
    filterSalesPerson,
    filterDealerType,
    filterDealerGroup,
    filterStatus,
    page = 1,
    limit = rowsPerPage,
  ) {
    const request = ++requestId.current;
    setGetLoading(true);
    try {
      // const data = await new DealerService().getAll(
      const response = await new DealerService().getAll(
        filterDealerCode,
        filterTradeName,
        filterPhone,
        filterZone,
        filterDistrict,
        filterSalesPerson,
        filterDealerType,
        filterDealerGroup,
        filterStatus,
        page,
        limit,
      );
      if (request !== requestId.current) return;
      setDealers(response.mergedData);
      setTotalRows(response.total ?? response.mergedData.length);
      setApplied([
        filterDealerCode,
        filterTradeName,
        filterPhone,
        filterZone,
        filterDistrict,
        filterSalesPerson,
        filterDealerType,
        filterDealerGroup,
        filterStatus,
      ]);
      setCurrentPage(page);
      setRowsPerPage(limit);
      setPrintPreview(false); // Set total rows for pagination
    } catch (err) {
      if (request === requestId.current)
        toast.error(err?.response?.data?.message || "Could not load dealers.");
    }
    if (request === requestId.current) setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const zonData = await new ZoneService().getAll();
      const divData = await new LocationService().getAllDivisions();
      const disData = await new LocationService().getDistricts();
      const upzData = await new LocationService().getAllUpazilas();
      const empData = await new EmployeeService().getSalesEmpList();
      const dealData = await new DealerService().getDealList();

      const zons = zonData?.map((zon) => ({
        label: `${zon?.zoneName}  (${zon?.zonalInCharge})`,
        value: zon?.id,
      }));

      const divs = divData?.map((div) => ({
        label: div?.name,
        value: div?.id,
      }));

      const dis = disData?.map((dis) => ({
        label: dis?.name,
        value: dis?.id,
      }));

      const upzs = upzData?.map((upz) => ({
        label: upz?.name,
        value: upz?.id,
      }));

      // const emps = empData?.map((emp) => ({
      //   label: `${emp?.employeeName}`,
      //   value: emp?.employeeId,
      // }));

      const filteredEmp = (empData || []).filter((emp) => {
        const sectorName = String(emp?.sectorName || "")
          .trim()
          .toLowerCase();

        const departmentName = String(emp?.departmentName || "")
          .trim()
          .toLowerCase();

        return (
          (sectorName === "head office" &&
            departmentName === "sales & marketing") ||
          sectorName === "fertilizer plant 1"
        );
      });

      const emps = filteredEmp.map((emp) => ({
        label: `${emp?.employeeName} (${emp?.sectorName} - ${emp?.departmentName})`,
        value: emp?.employeeId,
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName}-${del?.phone}-(${del?.dealerCode})`,
        value: del?.id,
      }));

      setZones(zons);
      setDivisions(divs);
      setDistricts(dis);
      setUpazilas(upzs);
      setEmployees(emps);
      setDelCodes(deals);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  // Filtering state
  // const [filterDealerCode, setFilterDealerCode] = useState('');
  const [filterDealerCode, setFilterDealerCode] = useState(null);
  const [filterTradeName, setFilterTradeName] = useState("");
  const [filterPhone, setFilterPhone] = useState("");
  const [filterZone, setFilterZoneId] = useState(null);
  const [filterDistrict, setFilterDistrictId] = useState(null);
  const [filterSalesPerson, setFilterSalesPerson] = useState(null);
  const [filterDealerType, setFilterDealerType] = useState("");
  const [filterDealerGroup, setFilterDealerGroup] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const handleResetFilters = () => {
    // Clear all filter states
    // setFilterDealerCode('');
    setFilterDealerCode(null);
    setFilterTradeName("");
    setFilterPhone("");
    setFilterZoneId(null);
    setFilterDistrictId(null);
    setFilterSalesPerson(null);
    setFilterDealerType("");
    setFilterDealerGroup("");
    setFilterStatus("");

    getAll();
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Dealer"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        {/* <Textinput
          label="Dealer Code"
          type="text"
          placeholder={"Dealer Code"}
          value={filterDealerCode}
          onChange={(e) => setFilterDealerCode(e.target.value)}
        /> */}
        <div className="z-50">
          <label className="form-label">Dealer</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={delCodes}
            value={filterDealerCode}
            onChange={setFilterDealerCode}
          />
        </div>
        <Textinput
          label="Trade Name"
          type="text"
          placeholder={"Trade Name"}
          value={filterTradeName}
          onChange={(e) => setFilterTradeName(e.target.value)}
        />
        <Textinput
          label="Phone Number"
          type="text"
          placeholder={"Phone Number"}
          value={filterPhone}
          onChange={(e) => setFilterPhone(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Zone</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={zones}
            value={filterZone}
            onChange={setFilterZoneId}
          />
        </div>
        <div className="z-10">
          <label className="form-label">District</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={districts}
            value={filterDistrict}
            onChange={setFilterDistrictId}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Sales Person</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={employees}
            value={filterSalesPerson}
            onChange={setFilterSalesPerson}
          />
        </div>
        <Select
          label="Dealer Type"
          value={filterDealerType}
          onChange={(e) => setFilterDealerType(e.target.value)}
          options={[
            {
              label: "Regular",
              value: "Regular",
            },
            { label: "Irregular", value: "Irregular" },
            {
              label: "Others",
              value: "Others",
            },
          ]}
        />
        <Select
          label="Dealer Group"
          value={filterDealerGroup}
          onChange={(e) => setFilterDealerGroup(e.target.value)}
          options={[
            {
              label: "Chicks",
              value: "Chicks",
            },
            { label: "Feed", value: "Feed" },
            { label: "Egg", value: "Egg" },
            {
              label: "Egg Hatching",
              value: "Egg Hatching",
            },
            {
              label: "Live Bird",
              value: "Live Bird",
            },
            {
              label: "Cull Bird",
              value: "Cull Bird",
            },
            {
              label: "Fertilizer",
              value: "Fertilizer",
            },
            {
              label: "Feed And Chicks",
              value: "Feed And Chicks",
            },
            {
              label: "Wastage",
              value: "Wastage",
            },
            {
              label: "Others",
              value: "Others",
            },
          ]}
        />
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
            // { label: 'Pending', value: 'pending' }
          ]}
          className="my-2"
        />
        <div></div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                // filterDealerCode,
                filterDealerCode?.value,
                filterTradeName,
                filterPhone,
                filterZone?.value,
                filterDistrict?.value,
                filterSalesPerson?.value,
                filterDealerType,
                filterDealerGroup,
                filterStatus,
              )
            }
          >
            Search
          </Button>
          {/* Reset Button */}
          <Button
            className={`btn-sm ${secondaryFilterButtonClass}`}
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
        <div className="flex justify-end gap-3 md:col-span-4">
          <Renderer permissions={[permissions.dealer.print]}>
            <Button
              text={printPreview ? "Close Print" : "Print Dealers"}
              icon="heroicons:printer"
              className={`btn-sm ${printPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
              onClick={openPrint}
              isLoading={printLoading}
              disabled={printLoading || getLoading}
            />
          </Renderer>
          <Renderer permissions={[permissions.dealer.create]}>
            <Link to="/dealer-create">
              <Button
                text={"Add Dealer"}
                icon={"heroicons:plus"}
                className={`btn-sm ${createFilterButtonClass}`}
              />
            </Link>
          </Renderer>
        </div>
      </SearchFilterCard>
      {printPreview ? (
        <Suspense
          fallback={
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading print preview" />
            </div>
          }
        >
          <TablePdfViewer
            onCancel={() => setPrintPreview(false)}
            dataSource={{
              total: totalRows,
              pageSize: rowsPerPage,
              currentData: dealers,
              fetchPage: (page, limit) =>
                new DealerService().getAll(...applied, page, limit),
            }}
            title="Dealers"
            filename="dealers.pdf"
            data={printData}
            columns={[
              { key: "status", label: "Status", value: (row) => row.status },
              ...dealerColumns.map((column) => ({
                ...column,
                lines: (row) =>
                  column.fields.map(
                    (field) => `${field.label}: ${field.value(row) ?? "—"}`,
                  ),
              })),
            ]}
            summarySections={[
              {
                title: "Report",
                inline: true,
                fields: [{ label: "Records", value: printData.length }],
              },
            ]}
          />
        </Suspense>
      ) : (
        <TableCard
          loading={getLoading}
          title="Manage Dealers"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={dealers} />}
        >
          <GroupedRecordsTable
            data={dealers}
            schema={dealerColumns}
            sortFields={dealerSortFields}
            readStatus={(row) => row.status}
            actionCell={DealerActionCell}
            onReload={reload}
            renderFooter={() => null}
            sortId="dealer-sort"
            emptyMessage="No dealers found."
            pagination={{
              first: (currentPage - 1) * rowsPerPage,
              rows: rowsPerPage,
              page: currentPage - 1,
              totalRecords: totalRows,
            }}
            onPageChange={(page, limit) => getAll(...applied, page, limit)}
          />
        </TableCard>
      )}
    </div>
  );
};
export default DealerIndex;
