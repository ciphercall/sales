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
import DeleteVehicleDialog from "@/components/encaps/vehicles/DeleteVehicleDialog";
import VehicleDetails from "@/components/encaps/vehicles/VehicleDetails";
import UpdateVehicleModal from "@/components/encaps/vehicles/UpdateVehicleModal";
import UpdateVehicleStatus from "@/components/encaps/vehicles/UpdateVehicleStatus";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import VehicleService from "@/services/VehicleService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const VehicleIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Vehicle No",
      selector: (row) => row?.vehicleNo,
      sortable: true,
    },
    {
      name: "Vehicle Type",
      selector: (row) => row?.vehicleType,
      sortable: true,
      wrap: true,
    },
    {
      name: "Brand",
      selector: (row) => row?.brand,
      sortable: true,
    },
    {
      name: "Model",
      selector: (row) => row?.model,
      sortable: true,
    },
    {
      name: "EngineNo",
      selector: (row) => row?.engineNo,
      sortable: true,
    },
    {
      name: "ChassisNo",
      selector: (row) => row?.chassisNo,
      sortable: true,
    },
    {
      name: "RegNo",
      selector: (row) => row?.registrationNo,
      sortable: true,
    },
    {
      name: "Reg Date",
      selector: (row) => row?.registrationDate,
      sortable: true,
      format: (row) => dayjs(row?.registrationDate)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "Purchase Date",
      selector: (row) => row?.purchaseDate,
      sortable: true,
      format: (row) => dayjs(row?.purchaseDate)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "CapacityKg",
      selector: (row) => row?.capacityKg,
      sortable: true,
    },
    {
      name: "BoxQty",
      selector: (row) => row?.boxQty,
      sortable: true,
    },
    {
      name: "FuelType",
      selector: (row) => row?.fuelType,
      sortable: true,
    },
    {
      name: "CurrMeterReading",
      selector: (row) => row?.currentMeterReading,
      sortable: true,
    },
    {
      name: "Remarks",
      selector: (row) => row?.remarks,
      sortable: true,
    },
    {
      name: "Status",
      width: "10rem",
      selector: (row) => row?.status,
      cell: (row) => {
        //  vehicle details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new VehicleService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.chicksVehicle.approved]}
            status={row?.status?.status}
          >
            <UpdateVehicleStatus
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
            const data = await new VehicleService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.chicksVehicle.read]}>
              <EffectModal
                title="Vehicle Details"
                label="Details"
                labelClass="btn-success"
                className="max-w-4xl"
                onOpen={() => getOne(id)}
              >
                <VehicleDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.chicksVehicle.update]}>
              <UpdateVehicleModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.chicksVehicle.delete]}>
              <DeleteVehicleDialog id={id} onSuccess={getAll} name={""} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // vehicle list
  const [vehicles, setVehicles] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new VehicleService().getAll();
      setVehicles(data);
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
      vehicles?.map((vh) => ({
        ...vh,
        action: vh?.id,
        status: {
          id: vh?.id,
          status: vh?.status,
        },
      })),
    [vehicles],
  );

  // Form state
  const [vehicleNo, setVehicleNo] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [engineNo, setEngineNo] = useState("");
  const [chassisNo, setChassisNo] = useState("");
  const [registrationNo, setRegistrationNo] = useState("");
  const [registrationDate, setRegistrationDate] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [capacityKg, setCapacityKg] = useState("");
  const [boxQty, setBoxQty] = useState("");
  const [fuelType, setFuelType] = useState("");
  const [currentMeterReading, setCurrentMeterReading] = useState("");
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
      payload.append("vehicleNo", vehicleNo);
      payload.append("vehicleType", vehicleType);
      payload.append("brand", brand);
      payload.append("model", model);
      payload.append("engineNo", engineNo);
      payload.append("chassisNo", chassisNo);
      payload.append("registrationNo", registrationNo);
      payload.append("registrationDate", registrationDate);
      payload.append("purchaseDate", purchaseDate);
      payload.append("capacityKg", capacityKg);
      payload.append("boxQty", boxQty);
      payload.append("fuelType", fuelType);
      payload.append("currentMeterReading", currentMeterReading);
      payload.append("remarks", remarks);
      payload.append("status", status);

      const data = await new VehicleService().create(payload);

      const msg = "Vehicle Added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setVehicleNo("");
      setVehicleType("");
      setBrand("");
      setModel("");
      setEngineNo("");
      setChassisNo("");
      setRegistrationNo("");
      setRegistrationDate("");
      setPurchaseDate("");
      setCapacityKg("");
      setBoxQty("");
      setFuelType("");
      setCurrentMeterReading("");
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
      <h4>Vehicle</h4>
      <div className="my-2 flex justify-end">
        <Renderer permissions={[permissions.chicksVehicle.create]}>
          <Modal
            title="Add Vehicle"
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Textinput
                  label="Vehicle No"
                  placeholder="Enter Vehicle No"
                  type="text"
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                  required
                />
                <div>
                  <Select
                    label="Vehicle Type"
                    placeholder="select vehicle type"
                    options={[
                      {
                        label: "Truck",
                        value: "Truck",
                      },
                      {
                        label: "Covered-van (Lover)",
                        value: "Covered-van (Lover)",
                      },
                      {
                        label: "Covered-van(Net)",
                        value: "Covered-van(Net)",
                      },
                      { label: "Pickup", value: "Pickup" },
                      {
                        label: "Van",
                        value: "Van",
                      },
                      { label: "Bike", value: "Bike" },
                      {
                        label: "Others",
                        value: "Others",
                      },
                    ]}
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                  />
                </div>

                <Textinput
                  label="Brand"
                  placeholder="Enter Brand"
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                />
                <Textinput
                  label="Model"
                  placeholder="Enter Model"
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
                <Textinput
                  label="Engine No"
                  placeholder="Enter Engine No"
                  type="text"
                  value={engineNo}
                  onChange={(e) => setEngineNo(e.target.value)}
                />
                <Textinput
                  label="Chassis No"
                  placeholder="Enter Chassis No"
                  type="text"
                  value={chassisNo}
                  onChange={(e) => setChassisNo(e.target.value)}
                />
                <Textinput
                  label="Reg No"
                  placeholder="Enter Reg No"
                  type="text"
                  value={registrationNo}
                  onChange={(e) => setRegistrationNo(e.target.value)}
                  required
                />
                <Textinput
                  label="Reg Date"
                  placeholder="Reg Date"
                  type="date"
                  value={registrationDate}
                  onChange={(e) => setRegistrationDate(e.target.value)}
                  required
                />
                <Textinput
                  label="Purchase Date"
                  placeholder="Purchase Date"
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  required
                />
                <Textinput
                  label="Capacity Kg"
                  placeholder="Enter CapacityKg"
                  type="text"
                  value={capacityKg}
                  onChange={(e) => setCapacityKg(e.target.value)}
                />
                <Textinput
                  label="Box Qty"
                  placeholder="Enter BoxQty"
                  type="text"
                  value={boxQty}
                  onChange={(e) => setBoxQty(e.target.value)}
                />
                <div>
                  <Select
                    label="Fuel Type"
                    placeholder="select fuel type"
                    options={[
                      {
                        label: "Diesel",
                        value: "Diesel",
                      },
                      { label: "Petrol", value: "Petrol" },
                      {
                        label: "CNG",
                        value: "CNG",
                      },
                      { label: "Hybrid", value: "Hybrid" },
                      {
                        label: "Others",
                        value: "Others",
                      },
                    ]}
                    value={fuelType}
                    onChange={(e) => setFuelType(e.target.value)}
                  />
                </div>
                <Textinput
                  label="currMeterReading"
                  placeholder="Enter currMeterReading"
                  type="text"
                  value={currentMeterReading}
                  onChange={(e) => setCurrentMeterReading(e.target.value)}
                />
                <Textarea
                  label="Remarks"
                  placeholder="Remarks here"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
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
          <ExportCSV data={vehicles} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Vehicle"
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

export default VehicleIndex;
