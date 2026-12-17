import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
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
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import { toast } from "react-toastify";
import ReactSelect from "react-select";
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
import DesignationService from "@/services/DesignationService";
import DepartmentService from "@/services/DepartmentService";

// specific components
import DesignationDetails from "@/components/encaps/designations/DesignationDetails";
import UpdateDesignationModal from "@/components/encaps/designations/UpdateDesignationModal";
import DeleteDesignationDialog from "@/components/encaps/designations/DeleteDesignationDialog";
import UpdateDesignationStatus from "@/components/encaps/designations/UpdateDesignationStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { getErrorMessage } from "@/lib/errorEnvelope";

const DesignationIndex = () => {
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
      selector: (row) => row?.name,
      sortable: true,
      wrap: true,
    },
    {
      name: "Department",
      selector: (row) => row?.department,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Leave C Day",
      selector: (row) => row?.leaveCount,
      sortable: true,
      wrap: true,
    },
    {
      name: "Description",
      selector: (row) => row?.description,
      sortable: true,
      wrap: true,
    },
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  designation details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new DesignationService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        return (
          <Renderer
            permissions={[permissions.designation.approved]}
            status={row?.status?.status}
          >
            <UpdateDesignationStatus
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
            const data = await new DesignationService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details

        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.designation.read]}>
              <EffectModal
                title="Designation Details"
                label="Details"
                labelClass="btn-success"
                onOpen={() => getOne(id)}
              >
                <DesignationDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.designation.update]}>
              <UpdateDesignationModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.designation.delete]}>
              <DeleteDesignationDialog id={id} onSuccess={getAll} name={""} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // Guest list
  const [designations, setDesignations] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [departments, setDepartments] = useState([]);

  async function getAll(filterName, department) {
    setGetLoading(true);
    try {
      const data = await new DesignationService().getAll(
        filterName,
        department,
      );
      setDesignations(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const depData = await new DepartmentService().getAll();

      const deps = depData?.map((dep) => ({
        label: dep?.name,
        value: dep?.id,
      }));

      setDepartments(deps);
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
      designations?.map((deg) => ({
        ...deg,
        department: deg?.department?.name,
        action: deg?.id,
        status: {
          id: deg?.id,
          status: deg?.status,
        },
      })),
    [designations],
  );

  // Form state
  const [name, setName] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [leaveCount, setLeaveCount] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [filterName, setFilterName] = useState("");
  const [department, setDepartment] = useState(null);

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
      payload.append("name", name);
      payload.append("departmentId", departmentId);
      payload.append("leaveCount", leaveCount);
      payload.append("description", description);
      payload.append("status", status);

      const data = await new DesignationService().create(payload);

      const msg = "Designation added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setName("");
      setDepartmentId("");
      setLeaveCount("");
      setDescription("");
      setStatus("");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  return (
    <div>
      <SearchFilterCard
        title="Search Designation"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-2"
      >
        <Textinput
          label="Designation Name"
          type="text"
          placeholder={"Designation Name"}
          value={filterName}
          onChange={(e) => setFilterName(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Department</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={departments}
            value={department}
            onChange={setDepartment}
          />
        </div>
        <div className="flex items-end">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => getAll(filterName, department?.value)}
          >
            Search
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end">
        <Renderer permissions={[permissions.designation.create]}>
          <Modal
            labelClass={createFilterButtonClass}
            title="Add Designation"
            label="Add"
            className="max-w-xl"
            themeClass="bg-primary-500"
            activeModal={showCreateModal}
            setActiveModal={() => setShowCreateModal(true)}
            onClose={() => setShowCreateModal(false)}
          >
            <form
              className="text-base text-slate-600 dark:text-slate-300"
              onSubmit={handleCreate}
            >
              <Textinput
                label="Designation Name"
                placeholder="Enter Name here"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Select
                label="Department"
                placeholder="Select Department"
                options={departments}
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                required
              />
              <Textinput
                label="Leave Count Days"
                placeholder="Enter Leave Count Days"
                type="text"
                value={leaveCount}
                onChange={(e) => setLeaveCount(e.target.value)}
                required
              />
              <Textarea
                label="Description"
                placeholder="Description Details here"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              {success ? (
                <Alert label={success} className="alert-success my-2" />
              ) : null}
              {error ? (
                <Alert label={error} className="alert-danger my-2" />
              ) : null}

              <div className="flex justify-end">
                <Button
                  className="btn-primary my-2"
                  type="submit"
                  isLoading={loading}
                >
                  Create
                </Button>
              </div>
            </form>
          </Modal>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={designations} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Designation"
            columns={columns}
            // These two lines for fixed header and scroll size

            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={data}
            paginationRowsPerPageOptions={[25, 50, 100]}
            paginationPerPage={25} // Setting the initial page size to 10
            customStyles={customStyles}
            pagination
          />
        </Card>
      )}
    </div>
  );
};
export default DesignationIndex;
