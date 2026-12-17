import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect, Suspense } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import ReactSelect from "react-select";
import DeleteUserActivity from "@/components/encaps/user-activity/DeleteUserActivity";
import { toast } from "react-toastify";
import EffectModal from "@/components/ui/EffectModal";
// New data table
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import customStyles from "@/components/ui/data-table-component/CustomStyles";
// Services
import UserActivityService from "@/services/UserActivityService";
// specific components
import { Link } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import UserService from "@/services/UserService";
import { setUser } from "@/store/api/auth/authSlice";
//import dayjs from 'dayjs';
import QSURL from "@/services/QSURL";

const UserActivityIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "U Id",
      selector: (row) => row?.user_id,
      sortable: true,
      width: "5rem",
    },
    {
      name: "User Name",
      selector: (row) => row?.user_name,
      sortable: true,
      width: "8rem",
      wrap: true,
    },
    {
      name: "Module",
      selector: (row) => row?.module_name,
      sortable: true,
      width: "8rem",
      wrap: true,
    },
    {
      name: "Message",
      selector: (row) => row?.message,
      sortable: true,
      width: "10rem",
      wrap: true,
    },
    {
      name: "Created At",
      selector: (row) => row?.created_at,
      sortable: true,
    },
    {
      name: "Updated At",
      selector: (row) => row?.updated_at,
      sortable: true,
    },
  ]?.map((item) => ({ ...item, center: true }));
  const columns = useMemo(() => COLUMNS, []);

  // user-activity list
  const [useractivities, setUserActivities] = useState([]);
  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Supplementary state vars
  const [users, setUsers] = useState([]);

  async function getSupp() {
    try {
      const userOpts = await new UserService().options();
      setUsers(userOpts);
    } catch (err) {
      console.log(err);
    }
  }

  async function getAll(filterUserId, user, filterModuleName) {
    setGetLoading(true);
    try {
      const data = await new UserActivityService().getAll(
        filterUserId,
        user,
        filterModuleName,
      );
      setUserActivities(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupp();
  }, []);

  const deleteAllUserActivities = async () => {
    try {
      const res = await new UserActivityService().deleteAll();
      if (res.message === "All User Activity Deleted Successfully!") {
        toast.success("All User activities have been deleted successfully.");
        getAll();
      }
    } catch (error) {
      toast.error("Failed to delete user activities.");
      console.error(error);
    }
  };

  const data = useMemo(
    () =>
      useractivities?.map((act) => ({
        ...act,
        user: act?.user?.name,
        // action: act?.id,
        // status: {
        //   id: act?.id,
        //   status: act?.status,
        // },
      })),
    [useractivities],
  );

  // Filter states
  const [filterUserId, setFilterUserId] = useState("");
  const [user, setUser] = useState(null);
  // const [filterUserName, setFilterUserName] = useState("");
  const [filterModuleName, setFilterModuleName] = useState("");
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // For the delete dialog
  const [delOpen, setDelOpen] = useState(false);

  return (
    <div>
      <h4>Search User Activity</h4>
      {/* TODO put filter here with user_id, user_name, module_name,*/}
      <SearchFilterCard className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
        <div className="my-2">
          <label className="form-label">User</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={users}
            value={user}
            onChange={setUser}
          />
        </div>
        <div className="mt-2">
          <Textinput
            label="Module Name"
            type="text"
            placeholder={"Module Name"}
            value={filterModuleName}
            onChange={(e) => setFilterModuleName(e.target.value)}
          />
        </div>

        <div></div>

        <div className="flex items-end">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => getAll(user?.value, user?.label, filterModuleName)}
          >
            Search
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.userActivity.print]}>
          <Link
            to={new QSURL("/_print/useraprint")
              .append("userId", user?.value)
              .append("userName", user?.label)
              .append("filterModuleName", filterModuleName)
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
        <Renderer permissions={[permissions.userActivity.delete]}>
          <DeleteUserActivity
            open={delOpen}
            setOpen={setDelOpen}
            title="Delete User Activities"
            label="Delete User Activities"
            onConfirm={deleteAllUserActivities}
            message={"Are you sure you want to delete all activity users?"}
          />
        </Renderer>
      </div>

      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={useractivities} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage User Activity"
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
export default UserActivityIndex;
