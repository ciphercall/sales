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
import AccountGroupService from "@/services/AccountGroupService";
import AccountClassService from "@/services/AccountClassService";

// specific components
import UpdateAccountGroupModal from "@/components/encaps/acc-group/UpdateAccountGroupModal";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { getErrorMessage } from "@/lib/errorEnvelope";

const AccountGroupIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Group Name",
      selector: (row) => row?.name,
      sortable: true,
      wrap: true,
    },
    {
      name: "Class",
      selector: (row) => row?.class,
      sortable: true,
      wrap: true,
      width: "12rem",
    },
    {
      name: "Description",
      selector: (row) => row?.description,
      sortable: true,
      wrap: true,
    },
    {
      name: "Action",
      width: "4.5rem",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new AccountGroupService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details

        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.accGroup.update]}>
              <UpdateAccountGroupModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // account group list
  const [agroups, setAccountGroups] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [aclass, setAccountClass] = useState([]);

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new AccountGroupService().getAll();
      setAccountGroups(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const classData = await new AccountClassService().getAll();

      const cls = classData?.map((acl) => ({
        label: acl?.name,
        value: acl?.id,
      }));

      setAccountClass(cls);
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
      agroups?.map((gru) => ({
        ...gru,
        class: gru?.accountClass?.name,
        action: gru?.id,
      })),
    [agroups],
  );

  // Form state
  const [name, setName] = useState("");
  const [classId, setClassId] = useState("");
  const [description, setDescription] = useState("");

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
      payload.append("classId", classId);
      payload.append("description", description);

      const data = await new AccountGroupService().create(payload);

      const msg = "Account Group added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setName("");
      setClassId("");
      setDescription("");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  return (
    <div>
      <h4>Account Group</h4>
      <div className="my-2 flex justify-end">
        <Renderer permissions={[permissions.accGroup.create]}>
          <Modal
            title="Add AccountGroup"
            label="Add Account Group"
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
                label="Group Name"
                placeholder="Enter Group Name here"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Select
                label="Class"
                placeholder="Select class"
                options={aclass}
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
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
          <ExportCSV data={agroups} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Account Group"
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
export default AccountGroupIndex;
