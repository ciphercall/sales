import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect } from "react";
import GlobalFilter from "../table/react-tables/GlobalFilter";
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
import { toast } from "react-toastify";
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
import UpdateUserStatusModal from "@/components/encaps/users/UpdateUserStatusModal";
import UserService from "@/services/UserService";
import DeleteUserDialog from "@/components/encaps/users/DeleteUserDialog";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import defaultVector from "../../assets/images/avatar/no-image.svg";
import EmployeeService from "@/services/EmployeeService";
import ReactSelect from "react-select";
import CategoryService from "@/services/CategoryService";
import RoleService from "@/services/RoleService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import QSURL from "@/services/QSURL";

const UserImage = ({ imageUrl }) => {
  const handleImageError = (e) => {
    // Set the src to the default vector image URL
    e.target.src = defaultVector;
  };

  return (
    <div className="inline-flex items-center">
      <img
        src={imageUrl}
        className="h-8 w-8 flex-none rounded bg-slate-600 ltr:mr-3 rtl:ml-3"
        alt="User"
        onError={handleImageError}
      />
    </div>
  );
};

const SignatureImage = ({ imageUrl }) => {
  const handleImageError = (e) => {
    // Set the src to the default vector image URL
    e.target.src = defaultVector;
  };

  return (
    <div className="inline-flex items-center">
      <img
        src={imageUrl}
        className="h-8 w-8 flex-none rounded bg-slate-600 ltr:mr-3 rtl:ml-3"
        alt="Signature"
        onError={handleImageError}
      />
    </div>
  );
};

const UsersIndex = () => {
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Name",
      selector: (row) => row?.name,
      sortable: true,
      wrap: true,
    },
    {
      name: "Username",
      selector: (row) => row?.username,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Image",
      selector: (row) => <UserImage imageUrl={row?.user?.image} />,
    },
    {
      name: "Email",
      selector: (row) => row?.email,
      sortable: true,
      wrap: true,
    },
    {
      name: "Sup Admin",
      selector: (row) => row?.isSuperAdmin,
      sortable: true,
      width: "8.5rem",
    },
    {
      name: "Admin",
      selector: (row) => row?.isAdmin,
      sortable: true,
    },
    {
      name: "Banned",
      selector: (row) => row?.isBanned,
      sortable: true,
    },
    {
      name: "U Type",
      selector: (row) => row?.userType,
      sortable: true,
      wrap: true,
    },
    {
      name: "Emp Name",
      selector: (row) => row?.employeeName,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Company",
      selector: (row) => row?.company,
      sortable: true,
      width: "8.5rem",
    },
    {
      name: "Department",
      selector: (row) => row?.department,
      sortable: true,
      width: "8.5rem",
    },
    {
      name: "Designation",
      selector: (row) => row?.designation,
      sortable: true,
      width: "8.5rem",
    },
    {
      name: "Sectors",
      selector: (row) => row?.sectors,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Categories",
      selector: (row) => row?.categories,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Roles",
      selector: (row) => row?.roles,
      sortable: true,
      wrap: true,
    },
    {
      name: "Signature",
      selector: (row) => (
        <SignatureImage imageUrl={row?.signatureImg?.signature} />
      ),
    },
    {
      name: "IP Address",
      selector: (row) => row?.ipAddress,
      sortable: true,
      wrap: true,
    },
    {
      name: "Note",
      selector: (row) => row?.note,
      sortable: true,
      wrap: true,
    },
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        const { id, status } = row?.status;

        return (
          <Renderer permissions={[permissions.user.approved]}>
            <UpdateUserStatusModal
              onOpen={() => {}}
              label={!!Number(status) ? "Active" : "Inactive"}
              details={{ id, status }}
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
        //const id = row.cell.value;
        const { id } = row;
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.user.read]}>
              <Link to={`/user-details/${id}`}>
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
            <Renderer permissions={[permissions?.user.update]}>
              <Link to={`/update-user/${id}`}>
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

            <Renderer permissions={[permissions.user.delete]}>
              <DeleteUserDialog id={id} onSuccess={getAll} name={""} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));
  const columns = useMemo(() => COLUMNS, []);

  const [users, setUsers] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  //option state
  // Options states
  const [roles, setRoles] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [categories, setCategories] = useState([]);

  const [selectedRoles, setSelectedRoles] = useState([]);
  const [selectedSectors, setSelectedSectors] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedCategories, setSelectedCategories] = useState([]);
  // Filtering state
  const [filterUserName, setFilterUserName] = useState("");
  const [filterEmail, setFilterEmail] = useState("");
  const [filterEmployee, setFilterEmployee] = useState(null);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  async function getAll(filterUserName, filterEmail, filterEmployee) {
    setGetLoading(true);
    try {
      const list = await new UserService().getAll(
        filterUserName,
        filterEmail,
        filterEmployee,
      );
      setUsers(list);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  async function getSupplements() {
    try {
      const sectorsList = await new SectorService().options();
      const rolesList = await new RoleService().options();
      const empData = await new EmployeeService().getSalesEmpList();
      const categoryList = await new CategoryService().options();

      // console.log("sectors:", sectorsList);
      // console.log('roles:', rolesList);

      const emps = empData?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
      }));

      setEmployees(emps);
      setRoles(rolesList);
      setSectors(sectorsList);
      setCategories(categoryList);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);

  const data = useMemo(
    () =>
      users?.map((user) => ({
        id: user?.id,
        name: user?.name,
        username: user?.username,
        email: user?.email,
        isSuperAdmin: !!Number(user?.isSuperAdmin) ? "Yes" : "No",
        isAdmin: !!Number(user?.isAdmin) ? "Yes" : "No",
        isBanned: !!Number(user?.isBanned) ? "Yes" : "No",
        userType: user?.employeeId ? "Employee" : "System Administrator",
        employeeName: user?.employeeName || "N/A",
        company: user?.employee?.company?.name || "N/A",
        department: user?.employee?.department?.name || "N/A",
        designation: user?.employee?.designation?.name || "N/A",
        sectors:
          user?.sectors?.map((sector) => sectorLabel(sector)).join(", ") ||
          "N/A",
        categories:
          user?.categories?.map((category) => category?.name).join(", ") ||
          "N/A",
        roles: user?.roles?.map((role) => role?.roleName).join(", ") || "N/A",
        user: {
          image: user?.image,
        },
        signatureImg: {
          signature: user?.signature,
        },
        ipAddress: user?.ipAddress,
        note: user?.note,
        status: {
          id: user?.id,
          status: user?.status,
        },
        action: user?.id,
      })),
    [users],
  );

  return (
    <div>
      <SearchFilterCard
        title="Search User"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-3"
      >
        <Textinput
          label="User Name"
          type="text"
          placeholder={"User Name"}
          value={filterUserName}
          onChange={(e) => setFilterUserName(e.target.value)}
        />
        <Textinput
          label="Email"
          type="text"
          placeholder={"Email"}
          value={filterEmail}
          onChange={(e) => setFilterEmail(e.target.value)}
        />
        <div>
          <label className="form-label">Employee</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={employees}
            value={filterEmployee}
            onChange={setFilterEmployee}
          />
        </div>
        <div className="flex items-end">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(filterUserName, filterEmail, filterEmployee?.value)
            }
          >
            Search
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.user.print]}>
          {/* <Link to='/_print/userprint'>
            <Button
              text={'Print'}
              icon={'heroicons:printer'}
              className='bg-success-600 btn-sm'
              textColor='text-black'
            />
          </Link> */}
          <Link
            to={new QSURL("/_print/userprint")
              .append("filterUserName", filterUserName)
              .append("filterEmail", filterEmail)
              .append("filterEmployee", filterEmployee?.value)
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
        <Renderer permissions={[permissions.user.create]}>
          <Link to="/create-user">
            <Button
              text={"add"}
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
          <ExportCSV data={users} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage User"
            columns={columns}
            // These two lines for fixed header and scroll size
            paginationRowsPerPageOptions={[30, 50, 100]}
            paginationPerPage={30}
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

export default UsersIndex;
