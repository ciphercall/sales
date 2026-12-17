import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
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
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import Checkbox from "@/components/ui/Checkbox";
import { toast } from "react-toastify";
import EffectModal from "@/components/ui/EffectModal";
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

// Services
import ChicksZoneService from "@/services/ChicksZoneService";
import LocationService from "@/services/LocationService";
import Select2 from "react-select";
import EmployeeService from "@/services/EmployeeService";

//specific
import DeleteChicksZoneDialog from "@/components/encaps/chicks-zones/DeleteChicksZoneDialog";
import ChicksZoneDetails from "@/components/encaps/chicks-zones/ChicksZoneDetails";
import UpdateChicksZoneModal from "@/components/encaps/chicks-zones/UpdateChicksZoneModal";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import QSURL from "@/services/QSURL";
import { getErrorMessage } from "@/lib/errorEnvelope";

const ChicksZoneIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Zone Name",
      selector: (row) => row?.zoneName,
      sortable: true,
    },
    {
      name: "Location",
      selector: (row) => row?.districts,
      sortable: true,
      wrap: true,
    },
    {
      name: "Zonal Head",
      selector: (row) => row?.heads,
      sortable: true,
      wrap: true,
    },
    {
      name: "Zonal Member",
      selector: (row) => row?.members,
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
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new ChicksZoneService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.chicksZone.read]}>
              <EffectModal
                title="Chicks Zone Details"
                label="Details"
                labelClass="btn-success"
                onOpen={() => getOne(id)}
              >
                <ChicksZoneDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.chicksZone.update]}>
              <UpdateChicksZoneModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.chicksZone.delete]}>
              <DeleteChicksZoneDialog
                id={row?.action}
                onSuccess={getAll}
                name={""}
              />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // chicks zone list
  const [zones, setZones] = useState([]);

  // Supplementary form states
  const [district, setDistrict] = useState(null);
  const [selectedDistricts, setSelectedDistricts] = useState([]);
  const [districts, setDistricts] = useState([]);

  const [head, setHead] = useState(null);
  const [selectedHeads, setSelectedHeads] = useState([]);
  const [heads, setHeads] = useState([]);

  const [member, setMember] = useState(null);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [members, setMembers] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Form state
  const [zoneName, setZoneName] = useState("");
  const [location, setLocation] = useState("");
  const [zonalHead, setZonalHead] = useState("");
  const [zonalMember, setZonalMember] = useState("");
  const [note, setNote] = useState("");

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
  // const [filterZonalHead, setFilterZonalHead] = useState("");
  // const [filterZonalMember, setFilterZonalMember] = useState("");

  async function getAll(filterZoneName) {
    setGetLoading(true);
    try {
      const data = await new ChicksZoneService().getAll(
        filterZoneName,
        // filterZonalHead,
        // filterZonalMember,
      );
      setZones(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const disData = await new LocationService().getDistricts();
      //const empHeadData = await new EmployeeService().getSalesEmpList();
      const empHeadData = await new EmployeeService().withoutProductionFarm();
      //const empMemData = await new EmployeeService().getSalesEmpList();
      const empMemData = await new EmployeeService().withoutProductionFarm();

      const dis = disData?.map((dis) => ({
        label: dis?.name,
        value: dis?.id,
      }));

      // const heads = empHeadData?.map((hds) => ({
      //   label: `${hds?.employeeName}`,
      //   value: hds?.id,
      // }));

      // const members = empMemData?.map((mem) => ({
      //   label: `${mem?.employeeName}`,
      //   value: mem?.id,
      // }));

      const heads = empHeadData
        ?.filter((hds) => hds?.departmentName === "Sales & Marketing")
        ?.map((hds) => ({
          label: `${hds?.employeeName}`,
          value: hds?.id,
        }));

      const members = empMemData
        ?.filter((mem) => mem?.departmentName === "Sales & Marketing")
        ?.map((mem) => ({
          label: `${mem?.employeeName}`,
          value: mem?.id,
        }));

      setDistricts(dis);
      setHeads(heads);
      setMembers(members);
    } catch (err) {
      console.log(err);
    }
  }
  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);

  // Expensive calculation, runs only when employees state changes
  const data = useMemo(
    () =>
      zones?.map((zn) => ({
        ...zn,
        districts: zn?.districts?.map((dis) => dis?.name)?.join(", "),
        heads: zn?.heads?.map((hds) => hds?.employeeName)?.join(", "),
        members: zn?.members?.map((mem) => mem?.employeeName)?.join(", "),
        action: zn?.id,
      })),
    [zones],
  );

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      if (selectedDistricts.length === 0) {
        throw new Error("Please select a district!");
      }
      if (selectedHeads.length === 0) {
        throw new Error("Please select a head!");
      }
      if (selectedMembers.length === 0) {
        throw new Error("Please select a member!");
      }

      const payload = new FormData();
      payload.append("zoneName", zoneName);

      selectedDistricts.forEach((dis) => {
        payload.append("locationIds[]", dis?.value);
      });
      selectedHeads.forEach((hds) => {
        payload.append("headIds[]", hds?.value);
      });
      selectedMembers.forEach((mem) => {
        payload.append("memberIds[]", mem?.value);
      });

      payload.append("note", note);

      const data = await new ChicksZoneService().create(payload);

      const msg = "Chicks Zone Added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setZoneName("");
      setLocation("");
      setZonalHead("");
      setZonalMember("");
      setNote("");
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
        title="Search Chicks Zone"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-3"
      >
        <Textinput
          label="Zone Name"
          type="text"
          placeholder={"Zone Name"}
          value={filterZoneName}
          onChange={(e) => setFilterZoneName(e.target.value)}
        />
        {/* <Textinput
          label="Zonal Head"
          type="text"
          placeholder={"Zonal Head"}
          value={filterZonalHead}
          onChange={(e) => setFilterZonalHead(e.target.value)}
        /> */}

        {/* <Textinput
          label="Zonal Member"
          type="text"
          placeholder={"Zonal Member"}
          value={filterZonalMember}
          onChange={(e) => setFilterZonalMember(e.target.value)}
        /> */}

        <div className="flex items-end">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => getAll(filterZoneName)}
          >
            Search
          </Button>
        </div>
      </SearchFilterCard>

      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.chicksZone.print]}>
          <Link
            to={new QSURL("/_print/c-zone-print")
              .append("filterZoneName", filterZoneName)
              // .append("filterZonalHead", filterZonalHead)
              // .append("filterZonalMember", filterZonalMember)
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

        <Renderer permissions={[permissions.chicksZone.create]}>
          <Modal
            labelClass={createFilterButtonClass}
            title="Add Chicks Zone"
            label="Add Chicks Zone"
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
                label="Chicks Zone"
                placeholder="Enter Zone Name"
                type="text"
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                required
              />
              <div className="my-2">
                <label className="form-label">Locations</label>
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
                <label className="form-label">Zonal Head</label>
                <Select2
                  className="react-select"
                  classNamePrefix="select"
                  options={heads}
                  value={selectedHeads}
                  onChange={setSelectedHeads}
                  isMulti
                />
              </div>
              <div className="my-2">
                <label className="form-label">Zonal Member</label>
                <Select2
                  className="react-select"
                  classNamePrefix="select"
                  options={members}
                  value={selectedMembers}
                  onChange={setSelectedMembers}
                  isMulti
                />
              </div>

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
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={zones} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Chicks Zone"
            columns={columns}
            // These two lines for fixed header and scroll size

            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
            paginationRowsPerPageOptions={[25, 50, 75, 100]}
            paginationPerPage={25}
          />
        </Card>
      )}
    </div>
  );
};

export default ChicksZoneIndex;
