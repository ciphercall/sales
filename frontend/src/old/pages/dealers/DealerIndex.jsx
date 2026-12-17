// General imports
import React, { useState, useMemo, useEffect } from "react";
import Card from "@/old/components/ui/Card.jsx";
import Icon from "@/old/components/ui/Icon.jsx";
import Tooltip from "@/old/components/ui/Tooltip.jsx";
import Modal from "@/old/components/ui/Modal.jsx";
import Select from "@/old/components/ui/Select.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Fileinput from "@/old/components/ui/Fileinput.jsx";
import Checkbox from "@/old/components/ui/Checkbox.jsx";
import Loading from "@/old/components/Loading.jsx";
import Button from "@/old/components/ui/Button.jsx";
import Alert from "@/old/components/ui/Alert.jsx";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import Select2 from "react-select";
import EffectModal from "@/old/components/ui/EffectModal.jsx";
import { Link } from "react-router-dom";
// New data table
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/old/components/ui/data-table-component/CustomTheme.js";
//  for CSV
import ExportCSV from "@/old/components/ui/data-table-component/ExportCSV.jsx";
// for custom styles
import customStyles from "@/old/components/ui/data-table-component/CustomStyles.js";
import DealerData from "@/old/components/encaps/dealers/dealer/DealerData.jsx";

// Services
import DealerService from "@/services/DealerService.js";

// specific components
import DeleteDealerDialog from "@/old/components/encaps/dealers/DeleteDealerDialog.jsx";
import UpdateDealerStatus from "@/old/components/encaps/dealers/UpdateDealerStatus.jsx";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL.js";
import LocationService from "@/services/LocationService.js";
import ZoneService from "@/services/ZoneService.js";
import { FiRotateCw } from "react-icons/fi";

// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import EmployeeService from "@/services/EmployeeService.js";

const DealerIndex = () => {
  // Columns for showing data
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(100);
  const [totalRows, setTotalRows] = useState(0);

  const COLUMNS = [
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  Dealer details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new DealerService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.dealer.approved]}
            status={row?.status?.status}
          >
            <UpdateDealerStatus
              onOpen={() => getOne(row?.status?.id)}
              label={row?.status?.status}
              details={details}
              onSuccess={getAll}
            />
          </Renderer>
        );
      },
    },
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "D Code",
      selector: (row) => row?.dealerCode,
      sortable: true,
    },
    {
      name: "D Group",
      selector: (row) => row?.dealerGroup,
      sortable: true,
      width: "7.5rem",
    },
    {
      name: "Zone",
      selector: (row) => row?.zone,
      sortable: true,
      width: "7.5rem",
    },
    {
      name: "Trade Name",
      selector: (row) => row?.tradeName,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Sales Person",
      selector: (row) => row?.employeeName,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "T License No",
      selector: (row) => row?.tradeLicenseNo,
      sortable: true,
      wrap: true,
      width: "8rem",
    },
    // {
    //   name: "Trade Name Bn",
    //   selector: (row) => row?.tradeNameBn,
    //   sortable: true,
    //   wrap: true,
    // },
    // {
    //   name: "Contact Person",
    //   selector: (row) => row?.contactPerson,
    //   sortable: true,
    //   wrap: true,
    // },
    // {
    //   name: "Address",
    //   selector: (row) => row?.address,
    //   sortable: true,
    //   wrap: true,
    // },
    // {
    //   name: "Address Bn",
    //   selector: (row) => row?.addressBn,
    //   sortable: true,
    // },
    // {
    //   name: "Shipping Address",
    //   selector: (row) => row?.shippingAddress,
    //   sortable: true,
    //   wrap: true,
    //   width: "9rem",
    // },
    // {
    //   name: "Zone",
    //   selector: (row) => row?.zone,
    //   sortable: true,
    //   wrap: true,
    //   width: "9rem",
    // },
    // {
    //   name: "Division",
    //   selector: (row) => row?.division,
    //   sortable: true,
    //   wrap: true,
    // },
    // {
    //   name: "District",
    //   selector: (row) => row?.district,
    //   sortable: true,
    //   wrap: true,
    // },
    // {
    //   name: "Upazila",
    //   selector: (row) => row?.upazila,
    //   sortable: true,
    //   wrap: true,
    // },
    {
      name: "Phone",
      selector: (row) => row?.phone,
      sortable: true,
      wrap: true,
    },
    {
      name: "Op Balance",
      selector: (row) => row?.openingBalance,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: " C Op Balance",
      selector: (row) => row?.chicksOpeningBalance,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },

    {
      name: "Alter Phone",
      selector: (row) => row?.alterPhone,
      sortable: true,
      wrap: true,
    },
    {
      name: "Email",
      selector: (row) => row?.email,
      sortable: true,
      wrap: true,
    },

    {
      name: "Is Due Able",
      selector: (row) => row?.isDueable,
      sortable: true,
      wrap: true,
      width: "9.5rem",
      cell: (row) => <span>{row?.isDueable ? "DuAble" : "Not DuAble"}</span>,
    },
    {
      name: "Due Limit",
      selector: (row) => row?.dueLimit,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },

    // {
    //   name: "ReferenceBy",
    //   selector: (row) => row?.referenceBy,
    //   sortable: true,
    //   wrap: true,
    // },
    // {
    //   name: "Guarantor",
    //   selector: (row) => row?.guarantor,
    //   sortable: true,
    //   wrap: true,
    // },
    // {
    //   name: "Guarantor Person",
    //   selector: (row) => row?.guarantorPerson,
    //   sortable: true,
    //   wrap: true,
    // },
    {
      name: "Guarantor Check",
      selector: (row) => row?.guarantorByCheck || "N/A",
      sortable: true,
      wrap: true,
      width: "10.5rem",
    },
    // {
    //   name: "Dealer Group",
    //   selector: (row) => row?.dealerGroup,
    //   sortable: true,
    //   wrap: true,
    // },
    {
      name: "Auth By",
      cell: (row) => (
        <div>
          <span className="text-purple-700 dark:text-purple-400">
            C: {row?.crBy}
          </span>
          <br />
          <span className="text-green-700 dark:text-green-400">
            A: {row?.appBy}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new DealerService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.dealer.read]}>
              <Link to={`/old-dealer-info/dealer-details/${row?.action}`}>
                <Tooltip
                  content="View"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="success"
                >
                  <button type="button" className={`action-btn bg-success-600`}>
                    <Icon icon="heroicons:eye" />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.dealer.update]}>
              <Link to={`/old-dealer-info/update-dealer/${row?.action}`}>
                <Tooltip
                  content="Update"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="warning"
                >
                  <button type="button" className={`action-btn bg-warning-600`}>
                    <Icon icon="heroicons:pencil-square" />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.dealer.delete]}>
              <DeleteDealerDialog
                id={row?.action}
                onSuccess={getAll}
                name={""}
              />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // Dealer list
  const [dealers, setDealers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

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
    page = currentPage,
    limit = rowsPerPage,
  ) {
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
      //setDealers(data);
      setDealers(response.mergedData);
      setTotalItems(data.total);
      setTotalRows(data.total); // Set total rows for pagination
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page);
    getAll(
      filterDealerCode?.value,
      filterTradeName,
      filterPhone,
      filterZone?.value,
      filterDistrict?.value,
      filterSalesPerson?.value,
      filterDealerType,
      filterDealerGroup,
      filterStatus,
      page,
      rowsPerPage,
    );
  };

  // Handle rows per page change
  const handleRowsPerPageChange = (newRowsPerPage, page) => {
    setRowsPerPage(newRowsPerPage);
    setCurrentPage(1); // Reset to first page when changing rows per page
    getAll(
      filterDealerCode?.value,
      filterTradeName,
      filterPhone,
      filterZone?.value,
      filterDistrict?.value,
      filterSalesPerson?.value,
      filterDealerType,
      filterDealerGroup,
      filterStatus,
      1, // Always go to first page when changing rows per page
      newRowsPerPage,
    );
  };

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
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const data = useMemo(
    () =>
      dealers?.map((del) => ({
        ...del,

        zone: del?.zone?.zoneName,
        division: del?.division?.name,
        district: del?.district?.name,
        upazila: del?.upazila?.name,
        employeeName: del?.employeeName || "N/A",
        action: del?.id,
        status: {
          id: del?.id,
          status: del?.status,
        },
        guarantorByCheck: `${del?.guarantorByCheck?.checkNumber || "N/A"}, ${
          del?.guarantorByCheck?.bankName || "N/A"
        }`,
      })),
    [dealers],
  );

  // Form state
  const [tradeName, setTradeName] = useState("");
  const [tradeNameBn, setTradeNameBn] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [address, setAddress] = useState("");
  const [addressBn, setAddressBn] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [upazilaId, setUpazilaId] = useState("");
  const [phone, setPhone] = useState("");
  const [alterPhone, setAlterPhone] = useState("");
  const [email, setEmail] = useState("");
  const [tradeLicenseNo, setTradeLicenseNo] = useState("");
  const [dealerType, setDealerType] = useState("");
  const [isDueable, setIsDueAble] = useState(false);
  const [dueLimit, setDueLimit] = useState("");
  const [referenceBy, setReferenceBy] = useState("");
  const [openingBalance, setOpeningBalance] = useState("");
  const [chicksOpeningBalance, setChicksOpeningBalance] = useState("");
  const [salesPerson, setSalesPerson] = useState("");
  const [guarantor, setGuarantor] = useState("");
  const [guarantorPerson, setGuarantorPerson] = useState("");
  const [guarantorByCheck, setGuarantorByCheck] = useState("");
  const [dealerGroup, setDealerGroup] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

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

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
      payload.append("tradeName", tradeName);
      payload.append("tradeNameBn", tradeNameBn);
      payload.append("contactPerson", contactPerson);
      payload.append("address", address);
      payload.append("addressBn", addressBn);
      payload.append("shippingAddress", shippingAddress);
      payload.append("zoneId", zoneId);
      payload.append("divisionId", divisionId);
      payload.append("districtId", districtId);
      payload.append("upazilaId", upazilaId);
      payload.append("phone", phone);
      payload.append("alterPhone", alterPhone);
      payload.append("email", email);
      payload.append("tradeLicenseNo", tradeLicenseNo);
      payload.append("dealerType", dealerType);
      payload.append("isDueable", isDueable ? "Yes" : "No");
      payload.append("dueLimit", dueLimit);
      payload.append("referenceBy", referenceBy);
      payload.append("openingBalance", openingBalance);
      payload.append("chicksOpeningBalance", chicksOpeningBalance);
      payload.append("salesPerson", salesPerson);
      payload.append("guarantor", guarantor);
      payload.append("guarantorPerson", guarantorPerson);
      payload.append("guarantorByCheck", guarantorByCheck);
      payload.append("dealerGroup", dealerGroup);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new DealerService().create(payload);

      const msg = "Dealer added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setTradeName("");
      setTradeNameBn("");
      setContactPerson("");
      setAddress("");
      setAddressBn("");
      setShippingAddress("");
      setZoneId("");
      setDivisionId("");
      setDistrictId("");
      setUpazilaId("");
      setPhone("");
      setAlterPhone("");
      setEmail("");
      setTradeLicenseNo("");
      setDealerType("");
      setIsDueAble(false);
      setDueLimit("");
      setReferenceBy("");
      setOpeningBalance("");
      setChicksOpeningBalance("");
      setSalesPerson("");
      setGuarantor("");
      setGuarantorPerson("");
      setGuarantorByCheck("");
      setDealerGroup("");
      setCrBy("");
      setAppBy("");
      setStatus("");
    } catch (err) {
      console.log(err);
      setError(
        err?.message || err?.response?.data?.message || "Something went wrong!",
      );
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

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

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 50,
      page: 0,
      totalRecords: 0,
    });
  };
  return (
    <div>
      <h4>Search Dealer</h4>
      <div className="my-4 grid grid-cols-1 gap-2 running-filter-border rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-5">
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
            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-purple-600 to-blue-500 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-bl focus:outline-none focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800"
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
            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-br focus:outline-none focus:ring-4 focus:ring-purple-300 dark:focus:ring-purple-800"
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </div>

      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.dealer.print]}>
          <Link
            to={new QSURL("/_print/old-dealer-info/dealers-print")
              .append("filterDealerCode", filterDealerCode?.value)
              .append("filterTradeName", filterTradeName)
              .append("filterPhone", filterPhone)
              .append("filterZone", filterZone?.value)
              .append("filterDistrict", filterDistrict?.value)
              .append("filterSalesPerson", filterSalesPerson?.value)
              .append("filterDealerType", filterDealerType)
              .append("filterDealerGroup", filterDealerGroup)
              .append("filterStatus", filterStatus)
              .get()}
          >
            <Button
              text={"Print"}
              icon={"heroicons:printer"}
              className="btn-sm bg-success-600"
              textColor="text-black"
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.dealer.create]}>
          <Link to="/old-dealer-info/dealer-create">
            <Button
              text={"Add Dealer"}
              icon={"heroicons:plus"}
              className="btn-sm bg-primary-500"
            />
          </Link>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={dealers} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Dealer"
            columns={columns}
            // These two lines for fixed header and scroll size
            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
            paginationServer // Enable server-side pagination
            paginationTotalRows={totalRows} // Total rows from backend
            paginationDefaultPage={currentPage} // Current page
            paginationPerPage={rowsPerPage} // Rows per page
            paginationRowsPerPageOptions={[
              100, 200, 300, 400, 500, 600, 800, 1000,
            ]}
            // paginationPerPage={50}
            onChangePage={handlePageChange} // Handle page change
            onChangeRowsPerPage={handleRowsPerPageChange} // Handle rows per page change
            expandableRows
            expandableRowsComponent={DealerData}
          />
        </Card>
      )}
    </div>
  );
};
export default DealerIndex;
