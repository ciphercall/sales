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
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import EffectModal from "@/components/ui/EffectModal";
import CandidateService from "@/services/CandidateService";

// New data table
import DataTable from "react-data-table-component";

// Services
import EmployeeService from "@/services/EmployeeService";
import defaultVector from "../../assets/images/avatar/no-image.svg";

// Employee specific components
import DeleteEmployeeDialog from "@/components/encaps/employees/DeleteEmployeeDialog";
import EmployeeDetails from "@/components/encaps/employees/EmployeeDetails";
import UpdateEmployeeStatus from "@/components/encaps/employees/UpdateEmployeeStatus";
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import QSURL from "@/services/QSURL";
import { useSelector } from "react-redux";
import dayjs from "dayjs";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import customStyles from "@/components/ui/data-table-component/CustomStyles";
import PaginationHelper from "@/services/PaginationHelper";

const EmployeeImage = ({ imageUrl }) => {
  const handleImageError = (e) => {
    // Set the src to the default vector image URL
    e.target.src = defaultVector;
  };

  return (
    <div className="inline-flex items-center">
      <img
        src={imageUrl}
        className="h-8 w-8 flex-none rounded bg-slate-600 ltr:mr-3 rtl:ml-3"
        alt="Employee"
        onError={handleImageError}
      />
    </div>
  );
};

const EmployeesIndex = () => {
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Emp ID",
      selector: (row) => row?.emp_id,
      sortable: true,
    },
    {
      name: "DOJ",
      selector: (row) => row?.doj,
      sortable: true,
      format: (row) => dayjs(row?.doj)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "Image",
      selector: (row) => <EmployeeImage imageUrl={row?.employee?.image} />,
    },
    {
      name: "Name",
      selector: (row) => row?.employee?.name,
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
      name: "Phone",
      selector: (row) => row?.phone_number,
      sortable: true,
      wrap: true,
    },
    {
      name: "Family No",
      selector: (row) => row?.family_number,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "DOB",
      selector: (row) => row?.dob,
      sortable: true,
      format: (row) => dayjs(row?.dob)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "NID",
      selector: (row) => row?.nid,
      format: (row) => row?.nid?.toString(),
      sortable: true,
      wrap: true,
    },
    {
      name: "Passport",
      selector: (row) => row?.passport,
      sortable: true,
      wrap: true,
    },
    {
      name: "Gender",
      selector: (row) => row?.gender,
      sortable: true,
    },
    {
      name: "Marital Status",
      selector: (row) => row?.marital_status,
      sortable: true,
      width: "10rem",
    },
    {
      name: "Blood",
      selector: (row) => row?.blood_group,
      sortable: true,
      width: "6rem",
    },
    {
      name: "Curr Address",
      selector: (row) => row?.current_address,
      sortable: true,
      wrap: true,
      width: "10rem",
    },
    {
      name: "Per Address",
      selector: (row) => row?.permanent_address,
      sortable: true,
      wrap: true,
      width: "10rem",
    },
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  Employee details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new EmployeeService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.employee.approved]}
            status={row?.status?.status}
          >
            <UpdateEmployeeStatus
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
            const data = await new EmployeeService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.employee.read]}>
              <Link to={`/employee-details/${row?.action}`}>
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
            <Renderer permissions={[permissions.employee.update]}>
              <Link to={`/update-employee/${row?.action}`}>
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
            <Renderer permissions={[permissions.employee.delete]}>
              <DeleteEmployeeDialog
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

  const [employees, setEmployees] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [candidates, setCandidates] = useState([]);

  async function getAll(
    filterEmployeeId,
    filterEmployeeFirstName,
    filterPhoneNumber,
    filterEmail,
    filterStatus,
    start,
    end,
    page,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");

      const { data, totalCount } =
        await new EmployeeService().getPaginatedResponse(
          filterEmployeeId,
          filterEmployeeFirstName,
          filterPhoneNumber,
          filterEmail,
          filterStatus,
          start,
          end,
          page,
        );
      setEmployees(data);
      setTotalCount(totalCount);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // // Helper data
  // async function getSupplements() {
  //   try {
  //     const canData = await new CandidateService().selectedCandidate();

  //     const cans = canData?.map(can => ({
  //       label: `${can?.firstName} ${can?.lastName} (${can?.candidateCode})`,
  //       value: can?.id
  //     }));

  //     setCandidates(cans);
  //   } catch (err) {
  //     console.log(err);
  //   }
  // }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    // getSupplements();
  }, []);

  const data = useMemo(
    () =>
      employees?.map((emp) => ({
        ...emp,
        employee: {
          name: `${emp?.first_name} ${emp?.last_name}`,
          image: emp?.image,
        },
        // candidate: emp.candidate
        //   ? `${emp.candidate?.firstName} ${emp?.candidate?.lastName} (${emp?.candidate?.candidateCode})`
        //   : 'Without Candidate', // Print 'N/A' if candidate data is null
        action: emp?.id,
        status: {
          id: emp?.id,
          status: emp?.status,
        },
      })),
    [employees],
  );

  // Filtering state
  const [filterEmployeeId, setFilterEmployeeId] = useState("");
  // const [candidate, setCandidate] = useState(null);
  const [filterEmployeeFirstName, setFilterEmployeeFirstName] = useState("");
  const [filterPhoneNumber, setFilterPhoneNumber] = useState("");
  const [filterEmail, setFilterEmail] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // for pagination
  const [totalCount, setTotalCount] = useState(0);

  return (
    <div>
      <SearchFilterCard
        title="Search Employee"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4"
      >
        <Textinput
          label="Employee Id"
          type="text"
          placeholder={"Employee Id"}
          value={filterEmployeeId}
          onChange={(e) => setFilterEmployeeId(e.target.value)}
        />
        <Textinput
          label="Employee Name"
          type="text"
          placeholder={"Employee Name"}
          value={filterEmployeeFirstName}
          onChange={(e) => setFilterEmployeeFirstName(e.target.value)}
        />
        <Textinput
          label="Phone Number"
          type="text"
          placeholder={"Phone Number"}
          value={filterPhoneNumber}
          onChange={(e) => setFilterPhoneNumber(e.target.value)}
        />
        <Textinput
          label="Email"
          type="text"
          placeholder={"Email"}
          value={filterEmail}
          onChange={(e) => setFilterEmail(e.target.value)}
        />
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Approved", value: "Approved" },
            { label: "Declined", value: "Declined" },
            { label: "Pending", value: "Pending" },
            { label: "Terminated", value: "terminated" },
          ]}
          className="my-4"
        />
        <div className="my-2">
          <label className="form-label">Start date</label>
          <Flatpickr
            value={start}
            className="form-control py-2"
            onChange={(date) => setStart(date)}
          />
        </div>

        <div className="my-2">
          <label className="form-label">End date</label>
          <Flatpickr
            value={end}
            className="form-control py-2"
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div></div>
        <div className="flex items-end">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterEmployeeId,
                filterEmployeeFirstName,
                filterPhoneNumber,
                filterEmail,
                filterStatus,
                start,
                end,
              )
            }
          >
            Search
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.employee.print]}>
          <Link
            to={new QSURL("/_print/employees")
              .append("filterEmployeeId", filterEmployeeId)
              .append("filterEmployeeFirstName", filterEmployeeFirstName)
              .append("filterPhoneNumber", filterPhoneNumber)
              .append("filterEmail", filterEmail)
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
        <Renderer permissions={[permissions.employee.create]}>
          <Link to="/employee-create">
            <Button
              text={"Add Employee"}
              icon={"heroicons:plus"}
              className={`btn-sm ${createFilterButtonClass}`}
            />
          </Link>
        </Renderer>
      </div>

      <Card>
        <ExportCSV data={employees} />

        <DataTable
          theme={darkMode ? "solarized" : "default"}
          title="Manage Employee"
          columns={columns}
          fixedHeader
          fixedHeaderScrollHeight="1000px"
          data={data}
          customStyles={customStyles}
          pagination
          paginationServer
          paginationTotalRows={totalCount}
          progressPending={getLoading}
          progressComponent={<Loading />}
          paginationRowsPerPageOptions={PaginationHelper.getPaginationRowsOptions(
            totalCount,
            data?.length,
          )}
          paginationPerPage={50}
          onChangePage={(page) =>
            getAll(
              filterEmployeeId,
              filterEmployeeFirstName,
              filterPhoneNumber,
              filterEmail,
              filterStatus,
              start,
              end,
              page,
            )
          }
        />
      </Card>
    </div>
  );
};

export default EmployeesIndex;
