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
import Checkbox from "@/components/ui/Checkbox";
import { toast } from "react-toastify";
import EffectModal from "@/components/ui/EffectModal";
import dayjs from "dayjs";
import Select2 from "react-select";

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
import EmployeeService from "@/services/EmployeeService";

//specific
import DeleteSalesGroupDialog from "@/components/encaps/emp-sales-groups/DeleteSalesGroupDialog";
import EmpSalesGroupDetails from "@/components/encaps/emp-sales-groups/EmpSalesGroupDetails";
import UpdateSalesGroupModal from "@/components/encaps/emp-sales-groups/UpdateSalesGroupModal";
import UpdateSalesGroupStatus from "@/components/encaps/emp-sales-groups/UpdateSalesGroupStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import EmpSalesGroupService from "@/services/EmpSalesGroupService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const EmpSalesGroupIndex = () => {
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
      selector: (row) => row?.groupName,
      sortable: true,
    },
    {
      name: "Group Location",
      selector: (row) => row?.groupLocation,
      sortable: true,
      wrap: true,
    },
    {
      name: "Group Leader",
      selector: (row) => row?.groupLeader,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },
    {
      name: "Group Supervisor",
      selector: (row) => row?.groupSup,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },
    {
      name: "Manage Employees",
      selector: (row) => row?.employees,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },
    {
      name: "Note",
      selector: (row) => row?.note,
      sortable: true,
    },
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  sales group details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new EmpSalesGroupService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.empSalesGroup.approved]}
            status={row?.status?.status}
          >
            <UpdateSalesGroupStatus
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
            const data = await new EmpSalesGroupService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.empSalesGroup.read]}>
              <EffectModal
                title="EmpSalesGroup Details"
                label="Details"
                labelClass="btn-success"
                onOpen={() => getOne(id)}
              >
                {/* <EmpSalesGroupDetails details={details} /> */}
                <EmpSalesGroupDetails
                  details={details}
                  leaders={leaders}
                  supervisors={supervisors}
                />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.empSalesGroup.update]}>
              <UpdateSalesGroupModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.empSalesGroup.delete]}>
              <DeleteSalesGroupDialog id={id} onSuccess={getAll} name={""} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // Supplementary form states
  const [leaders, setLeaders] = useState([]);
  const [leader, setLeader] = useState(null);
  const [supervisors, setSupervisors] = useState([]);
  const [supervisor, setSupervisor] = useState(null);
  const [employeeList, setEmployeeList] = useState([]);

  // salesGroup list
  const [salesGroups, setSalesGroups] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new EmpSalesGroupService().getAll();
      setSalesGroups(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const leadData = await new EmployeeService().getSalesEmpList();
      const supData = await new EmployeeService().getSalesEmpList();
      const empList = await new EmployeeService().getSalesEmpList();

      const leads = leadData?.map((lead) => ({
        label: `${lead?.employeeName}`,
        value: lead?.employeeId,
      }));

      const sups = supData?.map((sup) => ({
        label: `${sup?.employeeName}`,
        value: sup?.employeeId,
      }));

      setLeaders(leads);
      setSupervisors(sups);
      setEmployeeList(empList);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);

  //   const data = useMemo(
  //     () =>
  //       salesGroups?.map((esg) => ({
  //         ...esg,
  //         groupLeader: esg?.groupLeader || 'N/A',
  //         groupSup: esg?.groupSup || 'N/A',
  //         action: esg?.id,
  //         status: {
  //           id: esg?.id,
  //           status: esg?.status,
  //         },
  //       })),
  //     [salesGroups]
  //   );

  const data = useMemo(() => {
    return salesGroups?.map((esg) => {
      const leaderName =
        leaders.find((l) => l.value === esg?.groupLeader)?.label || "N/A";
      const supervisorName =
        supervisors.find((s) => s.value === esg?.groupSup)?.label || "N/A";

      // Map employee IDs to names
      const employeeNames =
        (esg?.employeeIds || []).map(
          (id) =>
            employeeList.find((e) => e.employeeId === id)?.employeeName || id,
        ) || [];

      const formattedEmployees = employeeNames.join(", ");

      return {
        ...esg,
        groupLeader: leaderName,
        groupSup: supervisorName,
        employees: formattedEmployees,
        action: esg?.id,
        status: {
          id: esg?.id,
          status: esg?.status,
        },
      };
    });
  }, [salesGroups, leaders, supervisors, employeeList]);

  // Form state
  const [groupName, setGroupName] = useState("");
  const [groupLocation, setGroupLocation] = useState("");
  const [groupLeader, setGroupLeader] = useState("");
  const [groupSup, setGroupSup] = useState("");
  const [note, setNote] = useState("");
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
      payload.append("groupName", groupName);
      payload.append("groupLocation", groupLocation);
      payload.append("groupLeader", leader?.value);
      payload.append("groupSup", supervisor?.value);
      payload.append("note", note);
      payload.append("status", status);

      const data = await new EmpSalesGroupService().create(payload);

      const msg = "EmployeeSalesGroup Added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setGroupName("");
      setGroupLocation("");
      setGroupLeader(null);
      setGroupSup(null);
      setNote("");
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
      <h4>Employee Sales Group</h4>
      <div className="my-2 flex justify-end">
        <Renderer permissions={[permissions.empSalesGroup.create]}>
          <Modal
            title="Add Sales Group"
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Textinput
                  label="Group Name"
                  placeholder="Enter Group Name"
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  required
                />
                <Textinput
                  label="Group Location"
                  placeholder="Enter Group Location"
                  type="text"
                  value={groupLocation}
                  onChange={(e) => setGroupLocation(e.target.value)}
                  required
                />
                <div className="">
                  <label className="form-label">Group Leader</label>
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    placeholder="Leader"
                    options={leaders}
                    value={leader}
                    onChange={(selected) => {
                      setLeader(selected);
                      setGroupLeader(selected?.value);
                    }}
                    isDisabled={supLoading}
                    required
                  />
                </div>
                <div className="">
                  <label className="form-label">Group Supervisor</label>
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    placeholder="Supervisor"
                    options={supervisors}
                    value={supervisor}
                    onChange={(selected) => {
                      setSupervisor(selected);
                      setGroupSup(selected?.value);
                    }}
                    isDisabled={supLoading}
                    required
                  />
                </div>

                <Textarea
                  label="Note"
                  placeholder="Note here"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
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
          <ExportCSV data={salesGroups} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Sales Group"
            columns={columns}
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

export default EmpSalesGroupIndex;
