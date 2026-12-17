import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Loading from "@/components/Loading";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import Select2 from "react-select";
import EffectModal from "@/components/ui/EffectModal";
import { Link } from "react-router-dom";
// New data table
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import customStyles from "@/components/ui/data-table-component/CustomStyles";
// specific components
import DeleteLabourInfoDialog from "@/components/encaps/labour-infos/DeleteLabourInfoDialog";
import UpdateLabourInfoStatus from "@/components/encaps/labour-infos/UpdateLabourInfoStatus";
import LabourInfoDetails from "@/components/encaps/labour-infos/LabourInfoDetails";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import { FiRotateCw } from "react-icons/fi";

// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import LabourInfoService from "@/services/LabourInfoService";
import UnitService from "@/services/UnitService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";

const LabourInfoIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Name",
      selector: (row) => row?.labourName,
      sortable: true,
    },
    {
      name: "concern Person",
      selector: (row) => row?.concernPerson,
      sortable: true,
      width: "9.5rem",
      wrap: true,
    },
    {
      name: "Depot",
      selector: (row) => row?.depot,
      sortable: true,
      width: "9.5rem",
      wrap: true,
    },
    {
      name: "Con Date",
      selector: (row) => row?.contactDate,
      sortable: true,
      format: (row) => dayjs(row?.contactDate)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "EXp Date",
      selector: (row) => row?.expDate,
      sortable: true,
      format: (row) => dayjs(row?.expDate)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "Contact No",
      selector: (row) => row?.contactNo,
      sortable: true,
      wrap: true,
      width: "8rem",
    },
    {
      name: "Location",
      selector: (row) => row?.location,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },

    {
      name: "Unit",
      selector: (row) => row?.unit,
      sortable: true,
      wrap: true,
    },

    {
      name: "F Price",
      selector: (row) => row?.fPrice,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },

    {
      name: "C Price",
      selector: (row) => row?.cPrice,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },

    {
      name: "O Price",
      selector: (row) => row?.oPrice,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },

    {
      name: "Payment Cycle",
      selector: (row) => row?.paymentCycle,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Payment Type",
      selector: (row) => row?.paymentType,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Payment Info",
      selector: (row) => row?.paymentInfo,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Note",
      selector: (row) => row?.note,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },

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
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  Dealer details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new LabourInfoService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.labInfo.approved]}
            status={row?.status?.status}
          >
            <UpdateLabourInfoStatus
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
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new LabourInfoService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.labInfo.read]}>
              <EffectModal
                title="Labour Info Details"
                label="Details"
                className="max-w-4xl"
                labelClass="btn-success"
                // Or any of the sizes: 'sm', 'md', 'lg', 'xl', '2xl', 'full'
                onOpen={() => getOne(id)}
              >
                <LabourInfoDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.labInfo.update]}>
              <Link to={`/update-lab-info/${row?.action}`}>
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
            <Renderer permissions={[permissions.labInfo.delete]}>
              <DeleteLabourInfoDialog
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

  // lab info list
  const [labInfos, setLabInfos] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [depots, setDepots] = useState([]);
  const [units, setUnits] = useState([]);

  async function getAll(
    filterConcernPerson,
    filterDepot,
    filterPaymentCycle,
    filterStatus,
    start,
    end,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new LabourInfoService().getAll(
        filterConcernPerson,
        filterDepot,
        filterPaymentCycle,
        filterStatus,
        start,
        end,
      );
      setLabInfos(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const unData = await new UnitService().getAll();
      //const secData = await new SectorService().getSalesPointList();
      //const secData = await new SectorService().getSecList();
      const secData = await new SectorService().getSectorFilterList();

      const uns = unData?.map((uni) => ({
        label: uni?.name,
        value: uni?.id,
      }));

      const secs = secData?.map((sec) => ({
        //label: sectorLabel(sec),
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      setUnits(uns);
      setDepots(secs);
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
      labInfos?.map((lbi) => ({
        ...lbi,
        depot: lbi?.depot?.name,
        unit: lbi?.unit?.name,
        action: lbi?.id,
        status: {
          id: lbi?.id,
          status: lbi?.status,
        },
      })),
    [labInfos],
  );

  // Form state
  const [labourName, setLabourName] = useState("");
  const [concernPerson, setConcernPerson] = useState("");
  const [contactNo, setContactNo] = useState("");
  const [location, setLocation] = useState("");
  const [depotId, setDepotId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [contactDate, setContactDate] = useState("");
  const [expDate, setExpDate] = useState("");
  const [fPrice, setFPrice] = useState("");
  const [cPrice, setCPrice] = useState("");
  const [oPrice, setOPrice] = useState("");
  const [paymentCycle, setPaymentCycle] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [paymentInfo, setPaymentInfo] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [filterConcernPerson, setFilterConcernPerson] = useState("");
  const [filterDepot, setFilterDepot] = useState(null);
  const [filterPaymentCycle, setFilterPaymentCycle] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());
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
      payload.append("labourName", labourName);
      payload.append("concernPerson", concernPerson);
      payload.append("contactNo", contactNo);
      payload.append("location", location);
      payload.append("depotId", depotId);
      payload.append("unitId", unitId);
      payload.append("contactDate", contactDate);
      payload.append("expDate", expDate);
      payload.append("fPrice", fPrice);
      payload.append("cPrice", cPrice);
      payload.append("oPrice", oPrice);
      payload.append("paymentCycle", paymentCycle);
      payload.append("paymentType", paymentType);
      payload.append("paymentInfo", paymentInfo);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new LabourInfoService().create(payload);

      const msg = "Labour Info added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setLabourName("");
      setConcernPerson("");
      setContactNo("");
      setLocation("");
      setDepotId("");
      setUnitId("");
      setContactDate("");
      setExpDate("");
      setFPrice("");
      setCPrice("");
      setOPrice("");
      setPaymentCycle("");
      setPaymentType("");
      setPaymentInfo("");
      setNote("");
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
    setFilterConcernPerson("");
    setFilterDepot(null);
    setFilterPaymentCycle("");
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());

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
      <SearchFilterCard
        title="Search Labour Info"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-6"
      >
        <Textinput
          label="Concern Person"
          type="text"
          placeholder={"Concern Person"}
          value={filterConcernPerson}
          onChange={(e) => setFilterConcernPerson(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Depot</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={depots}
            value={filterDepot}
            onChange={setFilterDepot}
          />
        </div>
        <Select
          label="Payment Cycle"
          value={filterPaymentCycle}
          onChange={(e) => setFilterPaymentCycle(e.target.value)}
          options={["Monthly", "Bi-Weekly", "Weekly", "Other"].map((item) => ({
            value: item?.toLowerCase(),
            label: item,
          }))}
        />
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Approved", value: "approved" },
            { label: "Declined", value: "declined" },
            { label: "Pending", value: "pending" },
          ]}
          className="my-2"
        />
        <div className="">
          <label className="form-label">Start date</label>
          <Flatpickr
            value={start}
            className="form-control py-2"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div className="">
          <label className="form-label">End date</label>
          <Flatpickr
            value={end}
            className="form-control py-2"
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterConcernPerson,
                filterDepot?.value,
                filterPaymentCycle,
                filterStatus,
                start,
                end,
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
      </SearchFilterCard>

      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.labInfo.print]}>
          <Link
            to={new QSURL("/_print/lab-info-print")
              .append("filterConcernPerson", filterConcernPerson)
              .append("filterDepot", filterDepot?.value)
              .append("filterPaymentCycle", filterPaymentCycle)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .get()}
          >
            <Button
              text={"Print"}
              icon={"heroicons:printer"}
              className={`btn-sm ${secondaryFilterButtonClass}`}
              textColor="text-black"
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.labInfo.create]}>
          <Link to="/lab-info-create">
            <Button
              text={"Add Labour Info"}
              icon={"heroicons:plus"}
              className={`btn-sm ${createFilterButtonClass}`}
            />
          </Link>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={labInfos} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Labour Info"
            columns={columns}
            paginationRowsPerPageOptions={[25, 50, 100]}
            paginationPerPage={25}
            // These two lines for fixed header and scroll size

            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
          />
        </Card>
      )}
    </div>
  );
};
export default LabourInfoIndex;
