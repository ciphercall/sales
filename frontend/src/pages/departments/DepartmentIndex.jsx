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
import DepartmentService from "@/services/DepartmentService";

// specific components
import UpdateDepartmentModal from "@/components/encaps/departments/UpdateDepartmentModal";
import DeleteDepartmentDialog from "@/components/encaps/departments/DeleteDepartmentDialog";
import DepartmentDetails from "@/components/encaps/departments/DepartmentDetails";
import UpdateDepartmentStatus from "@/components/encaps/departments/UpdateDepartmentStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { getErrorMessage } from "@/lib/errorEnvelope";

const DepartmentIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Department Name",
      selector: (row) => row?.name,
      sortable: true,
      wrap: true,
    },
    {
      name: "Location",
      selector: (row) => row?.depLocation,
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
        //  department details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new DepartmentService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        return (
          <Renderer
            permissions={[permissions.department.approved]}
            status={row?.status?.status}
          >
            <UpdateDepartmentStatus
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
            const data = await new DepartmentService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        // EffectModal is for showing details
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.department.read]}>
              <EffectModal
                title="Department Details"
                label="Details"
                labelClass="btn-success"
                onOpen={() => getOne(id)}
              >
                <DepartmentDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.department.update]}>
              <UpdateDepartmentModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.department.delete]}>
              <DeleteDepartmentDialog id={id} onSuccess={getAll} name={""} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // Sector list
  const [departments, setDepartments] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new DepartmentService().getAll();
      setDepartments(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
  }, []);

  const data = useMemo(
    () =>
      departments?.map((dep) => ({
        ...dep,
        action: dep?.id,
        status: {
          id: dep?.id,
          status: dep?.status,
        },
      })),
    [departments],
  );

  // Form state
  const [name, setName] = useState("");
  const [depLocation, setDepLocation] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("");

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
      payload.append("depLocation", depLocation);
      payload.append("description", description);
      payload.append("status", status);

      const data = await new DepartmentService().create(payload);

      const msg = "Department added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setName("");
      setDepLocation("");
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
      <h4>Department</h4>
      <div className="my-2 flex justify-end">
        <Renderer permissions={[permissions.department.create]}>
          <Modal
            title="Add Department"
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
                label="Name"
                placeholder="Enter Name here"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Textinput
                label="Department Location"
                placeholder="Enter Department Location"
                type="text"
                value={depLocation}
                onChange={(e) => setDepLocation(e.target.value)}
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
          <ExportCSV data={departments} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Department"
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
export default DepartmentIndex;
