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

//specific
import DeleteFlockDialog from "@/components/encaps/flocks/DeleteFlockDialog";
import FlockDetails from "@/components/encaps/flocks/FlockDetails";
import UpdateFlockModal from "@/components/encaps/flocks/UpdateFlockModal";
import UpdateFlockStatus from "@/components/encaps/flocks/UpdateFlockStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import FlockService from "@/services/FlockService";
import SectorService from "@/services/SectorService";
import { sectorLabel, toSectorCode } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const FlockIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Flock Name",
      selector: (row) => row?.flockName,
      sortable: true,
    },
    {
      name: "Sector",
      selector: (row) => row?.sector,
      sortable: true,
      wrap: true,
    },
    {
      name: "Flock Type",
      selector: (row) => row?.flockType,
      sortable: true,
    },
    {
      name: "Flock Date",
      selector: (row) => row?.flockStartDate,
      sortable: true,
      format: (row) => dayjs(row?.flockStartDate)?.format("MMMM D, YYYY"),
      wrap: true,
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
        //  flock details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new FlockService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.flock.approved]}
            status={row?.status?.status}
          >
            <UpdateFlockStatus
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
            const data = await new FlockService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.flock.read]}>
              <EffectModal
                title="Flock Details"
                label="Details"
                labelClass="btn-success"
                onOpen={() => getOne(id)}
              >
                <FlockDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.flock.update]}>
              <UpdateFlockModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.flock.delete]}>
              <DeleteFlockDialog id={id} onSuccess={getAll} name={""} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // Supplementary form states
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  // flock list
  const [flocks, setFlocks] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new FlockService().getAll();
      setFlocks(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      // const secData = await new SectorService().getSecList();
      const secData = await new SectorService().getFarmFilterList();

      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${
        //   !!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'
        // })`,
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      setSectors(secs);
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
      flocks?.map((fl) => ({
        ...fl,
        sector: sectorLabel(fl?.sector),

        sectorCode: toSectorCode(fl?.sector),
        action: fl?.id,
        status: {
          id: fl?.id,
          status: fl?.status,
        },
      })),
    [flocks],
  );

  // Form state
  const [flockName, setFlockName] = useState("");
  const [flockType, setFlockType] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [flockStartDate, setFlockStartDate] = useState("");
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
      payload.append("flockName", flockName);
      payload.append("flockType", flockType);
      payload.append("sectorId", sector?.value);
      payload.append("flockStartDate", flockStartDate);
      payload.append("note", note);
      payload.append("status", status);

      const data = await new FlockService().create(payload);

      const msg = "Flock Added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setFlockName("");
      setFlockType("");
      setSector(null);
      setFlockStartDate("");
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
      <h4>Flock</h4>
      <div className="my-2 flex justify-end">
        <Renderer permissions={[permissions.flock.create]}>
          <Modal
            title="Add Flock"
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
                  label="Flock Name"
                  placeholder="Enter Flock Name"
                  type="text"
                  value={flockName}
                  onChange={(e) => setFlockName(e.target.value)}
                  required
                />
                <div className="">
                  <label className="form-label">Sector</label>
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    placeholder="Sector"
                    options={sectors}
                    value={sector}
                    onChange={(selected) => {
                      setSector(selected);
                      setSectorId(selected?.value);
                    }}
                    isDisabled={supLoading}
                    required
                  />
                </div>
                <div>
                  <Select
                    label="Flock Type"
                    placeholder="select flock type"
                    options={[
                      {
                        label: "Breeder",
                        value: "Breeder",
                      },
                      { label: "Broiler", value: "Broiler" },
                      {
                        label: "Layer",
                        value: "Layer",
                      },
                      { label: "Sonali", value: "Sonali" },
                      {
                        label: "Live Bird",
                        value: "Live Bird",
                      },
                      {
                        label: "Cull Bird",
                        value: "Cull Bird",
                      },
                    ]}
                    value={flockType}
                    onChange={(e) => setFlockType(e.target.value)}
                  />
                </div>
                <Textinput
                  label="Flock Date"
                  placeholder="Flock Date"
                  type="date"
                  value={flockStartDate}
                  onChange={(e) => setFlockStartDate(e.target.value)}
                  required
                />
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
          <ExportCSV data={flocks} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Flock"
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

export default FlockIndex;
