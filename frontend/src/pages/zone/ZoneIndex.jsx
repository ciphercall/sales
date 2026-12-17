import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  filterActionsClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import WaveLoader from "@/components/ui/WaveLoader";
import { useState, useEffect, lazy, Suspense } from "react";
import Modal from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import { toast } from "react-toastify";
import SalesEmployeeFlatService from "@/services/SalesEmployeeFlatService";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import ZoneService from "@/services/ZoneService";
import LocationService from "@/services/LocationService";
import Select2 from "@/components/ui/LayeredSelect";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import { ZoneActionCell } from "./ZoneControls";
import { zoneColumns, zoneSortFields, zoneStatus } from "./zoneColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

const ZoneIndex = () => {
  // zone list
  const [zones, setZones] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [applied, setApplied] = useState(["", ""]);
  const [printPreview, setPrintPreview] = useState(false);
  const reload = () => getAll(...applied);

  //  Call init theme like this

  // Form state
  const [zoneName, setZoneName] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [zonalInCharge, setZonalInCharge] = useState("");
  const [note, setNote] = useState("");

  // sup
  const [district, setDistrict] = useState(null);
  const [selectedDistricts, setSelectedDistricts] = useState([]);
  const [districts, setDistricts] = useState([]);

  const [employee, setEmployee] = useState(null);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [employees, setEmployees] = useState([]);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [districtMap, setDistrictMap] = useState(null);

  // Filtering state
  const [filterZoneName, setFilterZoneName] = useState("");
  const [filterZonalInCharge, setFilterZonalInCharge] = useState("");

  async function getAll(zone = "", incharge = "") {
    setGetLoading(true);
    try {
      const data = await new ZoneService().getAll(zone, incharge);
      setZones(data);
      setApplied([zone, incharge]);
      setPrintPreview(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not load zones.");
    } finally {
      setGetLoading(false);
    }
  }
  async function getSupplements() {
    try {
      const [districtData, employeeData] = await Promise.all([
        new LocationService().getDistricts(),
        new SalesEmployeeFlatService().getAll(),
      ]);
      setDistricts(
        districtData.map((item) => ({ label: item.name, value: item.id })),
      );
      setEmployees(
        employeeData.map((item) => ({
          label: item.employeeName,
          value: item.employeeId,
        })),
      );
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not load zone options.",
      );
    }
  }
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);
  async function handleCreate(event) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});
      if (!selectedDistricts.length)
        throw new Error("Please select a district!");
      if (!selectedEmployees.length)
        throw new Error("Please select an employee!");
      const payload = new FormData();
      payload.append("zoneName", zoneName);
      selectedDistricts.forEach((item) =>
        payload.append("districtIds[]", item.value),
      );
      selectedEmployees.forEach((item) =>
        payload.append("employeeIds[]", item.value),
      );
      payload.append("zonalInCharge", zonalInCharge);
      payload.append("note", note);
      await new ZoneService().create(payload);
      setSuccess("Zone Added!");
      await reload();
      setShowCreateModal(false);
      toast.success("Zone Added!");
      setZoneName("");
      setSelectedDistricts([]);
      setSelectedEmployees([]);
      setZonalInCharge("");
      setNote("");
    } catch (err) {
      setError(
        err?.response?.data?.message || err.message || "Something went wrong",
      );
      setValMsgs(err?.response?.data?.errors || {});
    } finally {
      setLoading(false);
    }
  }
  return (
    <div>
      <SearchFilterCard
        title="Search Zone"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-2"
      >
        <Textinput
          label="Zone Name"
          type="text"
          placeholder={"Zone Name"}
          value={filterZoneName}
          onChange={(e) => setFilterZoneName(e.target.value)}
        />
        <Textinput
          label="Zonal InCharge"
          type="text"
          placeholder={"Zonal InCharge"}
          value={filterZonalInCharge}
          onChange={(e) => setFilterZonalInCharge(e.target.value)}
        />

        <div className={`mt-2 flex flex-wrap items-center justify-between gap-3 md:col-span-2 ${filterActionsClass}`}>
          <div className="flex items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
              isLoading={getLoading}
              disabled={getLoading}
              onClick={() => getAll(filterZoneName, filterZonalInCharge)}
            >
              Search
            </Button>
            <Button
              text="Reset"
              className={`btn-sm ${secondaryFilterButtonClass}`}
              onClick={() => {
                setFilterZoneName("");
                setFilterZonalInCharge("");
                getAll();
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Renderer permissions={[permissions.zone.print]}>
              <Button
                text={printPreview ? "Close Print" : "Print Zones"}
                icon={printPreview ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
                disabled={getLoading}
                onClick={() => setPrintPreview((value) => !value)}
              />
            </Renderer>

            <Renderer permissions={[permissions.zone.create]}>
              <Modal
                labelClass={createFilterButtonClass}
                title="Add Zone"
                label="Add Zone"
                centered
                className="max-w-3xl !rounded-2xl border border-slate-200 dark:border-slate-700"
                themeClass="bg-teal-800 dark:bg-teal-950"
                activeModal={showCreateModal}
                setActiveModal={() => setShowCreateModal(true)}
                onClose={() => setShowCreateModal(false)}
              >
                <form
                  className="text-base text-slate-600 dark:text-slate-300"
                  onSubmit={handleCreate}
                >
                  <Textinput
                    label="Zone"
                    placeholder="Enter Zone Name"
                    type="text"
                    value={zoneName}
                    onChange={(e) => setZoneName(e.target.value)}
                    required
                  />
                  <div className="my-2">
                    <label className="form-label">Districts</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      options={districts}
                      value={selectedDistricts}
                      onChange={setSelectedDistricts}
                      isMulti
                    />
                  </div>
                  <div className="my-2">
                    <label className="form-label">Employees</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      options={employees}
                      value={selectedEmployees}
                      onChange={setSelectedEmployees}
                      isMulti
                    />
                  </div>
                  <Textinput
                    label="zonal InCharge"
                    placeholder="zonal InCharge"
                    type="text"
                    value={zonalInCharge}
                    onChange={(e) => setZonalInCharge(e.target.value)}
                  />
                  <Textarea
                    label="Note"
                    placeholder="Note Details here"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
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
        </div>
      </SearchFilterCard>
      {printPreview ? (
        <Renderer permissions={[permissions.zone.print]}>
          <Suspense
            fallback={
              <div className="flex justify-center p-4">
                <WaveLoader label="Loading print preview" />
              </div>
            }
          >
            <TablePdfViewer
              title="Zones"
              filename="zones.pdf"
              data={zones}
              columns={zoneColumns.filter(
                (column) =>
                  column.key !== "status" ||
                  zones.some((row) => row.status != null),
              )}
              summarySections={[
                {
                  title: "Report",
                  inline: true,
                  fields: [{ label: "Records", value: zones.length }],
                },
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: [
                    { label: "Zone Name", value: applied[0] || "All" },
                    { label: "Zonal InCharge", value: applied[1] || "All" },
                  ],
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          loading={getLoading}
          title="Manage Zones"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={zones} />}
        >
          <GroupedRecordsTable
            data={zones}
            schema={zoneColumns}
            sortFields={zoneSortFields}
            showStatus={zones.some((row) => row.status != null)}
            readStatus={zoneStatus}
            actionCell={ZoneActionCell}
            onReload={reload}
            renderFooter={() => null}
            sortId="zone-sort"
            emptyMessage="No zones found."
          />
        </TableCard>
      )}
    </div>
  );
};
export default ZoneIndex;
