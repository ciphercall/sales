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
import DeleteRouteDialog from "@/components/encaps/roads/DeleteRouteDialog";
import RouteDetails from "@/components/encaps/roads/RouteDetails";
import UpdateRouteModal from "@/components/encaps/roads/UpdateRouteModal";
import UpdateRouteStatus from "@/components/encaps/roads/UpdateRouteStatus";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import RouteService from "@/services/RouteService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const RouteIndex = () => {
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
      width: "9rem",
      wrap: true,
    },
    {
      name: "Route Detail",
      selector: (row) => row?.routeDetail,
      sortable: true,
      width: "10rem",
      wrap: true,
    },
    {
      name: "Source",
      selector: (row) => row?.sourceLocation,
      sortable: true,
      wrap: true,
    },
    {
      name: "Destination",
      selector: (row) => row?.destinationLocation,
      sortable: true,
      wrap: true,
    },
    {
      name: "Distance (Km)",
      selector: (row) => row?.estimatedDistanceKm,
      sortable: true,
    },
    {
      name: "Time (Min)",
      selector: (row) => row?.estimatedTimeMinutes,
      sortable: true,
    },
    {
      name: "Route Type",
      selector: (row) => row?.routeType,
      sortable: true,
    },
    {
      name: "Remarks",
      selector: (row) => row?.remarks,
      sortable: true,
      wrap: true,
    },
    {
      name: "Status",
      // width: "10rem",
      selector: (row) => row?.status,
      cell: (row) => {
        //  route details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new RouteService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.chicksRoute.approved]}
            status={row?.status?.status}
          >
            <UpdateRouteStatus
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
      selector: (row) => row?.action,
      cell: (row) => {
        const [details, setDetails] = useState(null);
        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new RouteService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.chicksRoute.read]}>
              <EffectModal
                title="Route Details"
                label="Details"
                labelClass="btn-success"
                className="max-w-4xl"
                onOpen={() => getOne(id)}
              >
                <RouteDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.chicksRoute.update]}>
              <UpdateRouteModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.chicksRoute.delete]}>
              <DeleteRouteDialog id={id} onSuccess={getAll} name={""} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // route list
  const [routes, setRoutes] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new RouteService().getAll();
      setRoutes(data);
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
      routes?.map((rt) => ({
        ...rt,
        action: rt?.id,
        status: {
          id: rt?.id,
          status: rt?.status,
        },
      })),
    [routes],
  );

  // Form state
  const [name, setName] = useState("");
  const [routeDetail, setRouteDetail] = useState("");
  const [sourceLocation, setSourceLocation] = useState("");
  const [destinationLocation, setDestinationLocation] = useState("");
  const [estimatedDistanceKm, setEstimatedDistanceKm] = useState("");
  const [estimatedTimeMinutes, setEstimatedTimeMinutes] = useState("");
  const [routeType, setRouteType] = useState("");
  const [remarks, setRemarks] = useState("");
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
      payload.append("routeDetail", routeDetail);
      payload.append("sourceLocation", sourceLocation);
      payload.append("destinationLocation", destinationLocation);
      payload.append("estimatedDistanceKm", estimatedDistanceKm);
      payload.append("estimatedTimeMinutes", estimatedTimeMinutes);
      payload.append("routeType", routeType);
      payload.append("remarks", remarks);
      payload.append("status", status);

      const data = await new RouteService().create(payload);

      const msg = "Route Added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      // Reset form state
      setName("");
      setRouteDetail("");
      setSourceLocation("");
      setDestinationLocation("");
      setEstimatedDistanceKm("");
      setEstimatedTimeMinutes("");
      setRouteType("");
      setRemarks("");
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
      <h4>Road</h4>
      <div className="my-2 flex justify-end">
        <Renderer permissions={[permissions.chicksRoute.create]}>
          <Modal
            title="Add Road"
            label="Add"
            className="max-w-3xl"
            themeClass="bg-primary-500"
            activeModal={showCreateModal}
            setActiveModal={() => setShowCreateModal(true)}
            onClose={() => setShowCreateModal(false)}
          >
            <form
              className="text-base text-slate-600 dark:text-slate-300"
              onSubmit={handleCreate}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Textinput
                  label="Road Name"
                  placeholder="Enter road name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <Textinput
                  label="Source Location"
                  placeholder="Enter source"
                  type="text"
                  value={sourceLocation}
                  onChange={(e) => setSourceLocation(e.target.value)}
                  required
                />
                <Textinput
                  label="Destination Location"
                  placeholder="Enter destination"
                  type="text"
                  value={destinationLocation}
                  onChange={(e) => setDestinationLocation(e.target.value)}
                  required
                />
                <Textinput
                  label="Distance (Km)"
                  placeholder="Enter estimated distance"
                  type="number"
                  value={estimatedDistanceKm}
                  onChange={(e) => setEstimatedDistanceKm(e.target.value)}
                />
                <Textinput
                  label="Time (Minutes)"
                  placeholder="Enter estimated time"
                  type="number"
                  value={estimatedTimeMinutes}
                  onChange={(e) => setEstimatedTimeMinutes(e.target.value)}
                />

                <div>
                  <Select
                    label="Road Type"
                    placeholder="e.g.Local..."
                    options={[
                      {
                        label: "Highway",
                        value: "Highway",
                      },
                      {
                        label: "Local",
                        value: "Local",
                      },
                      { label: "Regional", value: "Regional" },
                      {
                        label: "Intercity",
                        value: "Intercity",
                      },
                    ]}
                    value={routeType}
                    onChange={(e) => setRouteType(e.target.value)}
                  />
                </div>
                <Textarea
                  label="Road Detail"
                  placeholder="Enter road details"
                  value={routeDetail}
                  onChange={(e) => setRouteDetail(e.target.value)}
                />
                <Textarea
                  label="Remarks"
                  placeholder="Any notes..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>

              {success && (
                <Alert label={success} className="alert-success my-2" />
              )}
              {error && <Alert label={error} className="alert-danger my-2" />}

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
          <ExportCSV data={routes} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Road"
            columns={columns}
            // These two lines for fixed header and scroll size
            paginationRowsPerPageOptions={[50, 100, 150, 200]}
            paginationPerPage={50}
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

export default RouteIndex;
