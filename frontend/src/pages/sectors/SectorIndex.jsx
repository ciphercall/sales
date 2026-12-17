// General imports
import React, { useState, useMemo, useEffect } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import Checkbox from "@/components/ui/Checkbox";
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import Alert from "@/components/ui/Alert";
import Select from "@/components/ui/Select";
import { toast } from "react-toastify";
import EffectModal from "@/components/ui/EffectModal";

// New data table
import DataTable from "react-data-table-component";

// Services
import SectorService, {
  formatSectorCode,
  toSectorCode,
  normalizeSectorFlag,
} from "@/services/SectorService";

// specific components
import UpdateSectorModal from "@/components/encaps/sectors/UpdateSectorModal";
import DeleteSectorDialog from "@/components/encaps/sectors/DeleteSectorDialog";
import SectorDetails from "@/components/encaps/sectors/SectorDetails";
import UpdateSectorStatus from "@/components/encaps/sectors/UpdateSectorStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import customStyles from "@/components/ui/data-table-component/CustomStyles";
import CompanyService from "@/services/CompanyService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const SectorIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Company",
      selector: (row) => row?.company,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Sec Name",
      selector: (row) => row?.name,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      // Canonical cross-project identifier, assigned by the HRM sync.
      name: "Code",
      selector: (row) => toSectorCode(row),
      sortable: true,
      width: "6.5rem",
      cell: (row) => (
        <span className="font-mono text-xs text-slate-700 dark:text-slate-200">
          {formatSectorCode(row)}
        </span>
      ),
    },
    // {
    //   name: "Is Farm",
    //   selector: (row) => row?.isFarm,
    //   sortable: true,
    //   cell: (row) => (
    //     <span>{!!parseInt(row?.isFarm) ? "Farm" : "Not Farm"}</span>
    //   ),
    // },
    // {
    //   name: "Sales Point",
    //   selector: (row) => row?.isSalesPoint,
    //   sortable: true,
    //   width: "8.5rem",
    //   cell: (row) => (
    //     <span>
    //       {!!parseInt(row?.isSalesPoint) ? "Sales Point" : "Not Sales Point"}
    //     </span>
    //   ),
    // },

    {
  name: "Is Farm",
  selector: (row) => normalizeSectorFlag(row?.isFarm),
  sortable: true,
  cell: (row) => (
    <span>
      {normalizeSectorFlag(row?.isFarm) === 1
        ? "Farm"
        : "Not Farm"}
    </span>
  ),
},
{
  name: "Sales Point",
  selector: (row) => normalizeSectorFlag(row?.isSalesPoint),
  sortable: true,
  width: "8.5rem",
  cell: (row) => (
    <span>
      {normalizeSectorFlag(row?.isSalesPoint) === 1
        ? "Sales Point"
        : "Not Sales Point"}
    </span>
  ),
},
    // {
    //   name: 'SalesPoint Type',
    //   selector: (row) => row?.sectorType || 'N/A',
    //   sortable: true,
    //   wrap: true,
    //   width: '10.5rem',
    // },
    {
      name: "Type",
      cell: (row) => (
        <div>
          <span className="">S Point: {row?.sectorType || "-"}</span>
          <br />
          <span className="">Store: {row?.storeType || "-"}</span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "10rem",
    },
    {
      name: "Sales PointName",
      selector: (row) => row?.salesPointName,
      sortable: true,
      wrap: true,
      width: "10.5rem",
    },
    {
      name: "F & C DepotCost",
      cell: (row) => (
        <div>
          <span className="text-green-700 dark:text-green-400">
            Feed: {row?.feedDepotCost || "N/A"}
          </span>
          <br />
          <span className="text-blue-700 dark:text-blue-400">
            Chicks: {row?.chicksDepotCost || "N/A"}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Incharge Info",
      cell: (row) => (
        <div>
          <span className="text-green-700 dark:text-green-400">
            Name: {row?.inchargeName || "N/A"}
          </span>
          <br />
          <span className="text-blue-700 dark:text-blue-400">
            Phone: {row?.inchargePhone || "N/A"}
          </span>
          <br />
          <span className="text-purple-700 dark:text-purple-400">
            Add: {row?.inchargeAddress || "N/A"}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Description",
      selector: (row) => row?.description,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  Sector details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new SectorService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        return (
          <Renderer
            permissions={[permissions.sector.approved]}
            status={row?.status?.status}
          >
            <UpdateSectorStatus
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
            const data = await new SectorService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        // EffectModal is for showing details
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.sector.read]}>
              <EffectModal
                title="Sales Point Details"
                label="Details"
                className="max-w-4xl"
                labelClass="btn-success"
                onOpen={() => getOne(id)}
              >
                <SectorDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.sector.update]}>
              <UpdateSectorModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.sector.delete]}>
              <DeleteSectorDialog
                id={id}
                onSuccess={getAll}
                name={row?.name}
                code={row?.sectorCode}
              />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // Sector list
  const [sectors, setSectors] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [companies, setCompanies] = useState([]);

  // Search (name, code, company, incharge ...) — the canonical sector code is
  // part of the searchable text.
  const [search, setSearch] = useState("");

  const data = useMemo(() => {
    const rows =
      sectors?.map((sec) => ({
        ...sec,
        company: sec?.company?.nameEn,
        action: sec?.id,
        status: {
          id: sec?.id,
          status: sec?.status,
        },
      })) || [];

    const term = search.trim().toLowerCase();

    if (!term) return rows;

    return rows.filter((row) =>
      [
        row?.id,
        row?.name,
        formatSectorCode(row, ""),
        row?.company,
        row?.salesPointName,
        row?.sectorType,
        row?.storeType,
        row?.inchargeName,
        row?.inchargePhone,
        row?.inchargeAddress,
        row?.description,
      ].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [sectors, search]);

  // CSV uses the filtered/mapped rows with friendly headers (and a `Code`
  // column) instead of the raw API payload.
  const csvData = useMemo(
    () =>
      data.map((row) => ({
        ID: row?.id ?? "",
        Code: formatSectorCode(row, ""),
        Company: row?.company ?? "",
        "Sector Name": row?.name ?? "",
        // "Is Farm": !!Number(row?.isFarm) ? "Farm" : "Not Farm",
        // "Sales Point": !!Number(row?.isSalesPoint)
        //   ? "Sales Point"
        //   : "Not Sales Point",
        "Is Farm": normalizeSectorFlag(row?.isFarm) === 1
  ? "Farm"
  : "Not Farm",

"Sales Point": normalizeSectorFlag(row?.isSalesPoint) === 1
  ? "Sales Point"
  : "Not Sales Point",
        "Sales Point Type": row?.sectorType ?? "",
        Store: row?.storeType ?? "",
        "Sales Point Name": row?.salesPointName ?? "",
        "Feed Depot Cost": row?.feedDepotCost ?? "",
        "Chicks Depot Cost": row?.chicksDepotCost ?? "",
        "Incharge Name": row?.inchargeName ?? "",
        "Incharge Phone": row?.inchargePhone ?? "",
        "Incharge Address": row?.inchargeAddress ?? "",
        Description: row?.description ?? "",
        Status: row?.status?.status ?? "",
      })),
    [data],
  );

  // Form state
  const [companyId, setCompanyId] = useState("");
  const [name, setName] = useState("");
  const [isFarm, setIsFarm] = useState(false);
  const [isSalesPoint, setIsSalesPoint] = useState(false);
  const [salesPointName, setSalesPointName] = useState("");
  const [feedDepotCost, setFeedDepotCost] = useState("");
  const [chicksDepotCost, setChicksDepotCost] = useState("");
  const [sectorType, setSectorType] = useState("");
  const [inchargeName, setInchargeName] = useState("");
  const [inchargePhone, setInchargePhone] = useState("");
  const [inchargeAddress, setInchargeAddress] = useState("");
  const [storeType, setStoreType] = useState("");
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
      payload.append("companyId", companyId);
      payload.append("name", name);
      // payload.append("isFarm", isFarm ? 1 : 0);
      // payload.append("isSalesPoint", isSalesPoint ? 1 : 0);
      payload.append("isFarm", normalizeSectorFlag(isFarm));

payload.append(
  "isSalesPoint",
  normalizeSectorFlag(isSalesPoint)
);
      payload.append("salesPointName", salesPointName);
      payload.append("feedDepotCost", feedDepotCost);
      payload.append("chicksDepotCost", chicksDepotCost);
      payload.append("sectorType", sectorType);
      payload.append("inchargeName", inchargeName);
      payload.append("inchargePhone", inchargePhone);
      payload.append("inchargeAddress", inchargeAddress);
      payload.append("storeType", storeType);
      payload.append("description", description);
      payload.append("status", status);

      const data = await new SectorService().create(payload);

      const msg = "Sector added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setCompanyId("");
      setName("");
      // setIsFarm("");
      // setSalesPointName("");
      setIsFarm(false);
setIsSalesPoint(false);
      setFeedDepotCost("");
      setChicksDepotCost("");
      setSectorType("");
      setInchargeName("");
      setInchargePhone("");
      setInchargeAddress("");
      setStoreType("");
      setDescription("");
      setStatus("");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new SectorService().getAll();
      setSectors(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      setCompanies(coms);
    } catch (err) {
      console.log(err);
    }
  }
  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);

  return (
    <div>
      <h4>Sales Point</h4>
      <div className="center my-2 flex justify-end">
        <Renderer permissions={[permissions.sector.create]}>
          <Modal
            title="Add Sector"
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
                <div>
                  <Select
                    label="Company"
                    placeholder="Select company"
                    options={companies}
                    value={companyId}
                    onChange={(e) => setCompanyId(e.target.value)}
                  />
                </div>
                <div>
                  <Textinput
                    label="Name"
                    placeholder="Enter Name here"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="my-2">
                {/* sectorCode is owned by the HRM sync — read-only here, never posted. */}
                <Textinput
                  label="Sector Code"
                  type="text"
                  value="Auto-assigned"
                  readonly
                  className="cursor-not-allowed bg-slate-100 dark:bg-slate-700"
                  description="Assigned automatically by the HRM sync. It cannot be edited here."
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* <div>
                  <Checkbox
                    label="Is Farm"
                    type="checkbox"
                    value={isFarm}
                    onChange={() => setIsFarm(!isFarm)}
                    activeClass="outline-1 outline-primary-500 bg-primary-500"
                  />
                </div>
                <div>
                  <Checkbox
                    label="Is Sales Point"
                    type="checkbox"
                    value={isSalesPoint}
                    onChange={() => setIsSalesPoint(!isSalesPoint)}
                    activeClass="outline-1 outline-primary-500 bg-primary-500"
                  />
                </div> */}
                <div>
    <Checkbox
      label="Is Farm"
      type="checkbox"
      value={normalizeSectorFlag(isFarm) === 1}
      onChange={() =>
        setIsFarm((prev) => normalizeSectorFlag(prev) !== 1)
      }
      activeClass="outline-1 outline-primary-500 bg-primary-500"
    />
  </div>

  <div>
    <Checkbox
      label="Is Sales Point"
      type="checkbox"
      value={normalizeSectorFlag(isSalesPoint) === 1}
      onChange={() =>
        setIsSalesPoint((prev) =>
          normalizeSectorFlag(prev) !== 1
        )
      }
      activeClass="outline-1 outline-primary-500 bg-primary-500"
    />
  </div>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
                <div>
                  <Select
                    label="SalesPoint Type"
                    placeholder="select sales point type"
                    options={[
                      {
                        label: "Chicks",
                        value: "Chicks",
                      },
                      { label: "Feed", value: "Feed" },
                      { label: "Egg", value: "Egg" },
                      {
                        label: "Live Bird",
                        value: "Live Bird",
                      },
                      {
                        label: "Cull Bird",
                        value: "Cull Bird",
                      },
                      {
                        label: "Fertilizer",
                        value: "Fertilizer",
                      },
                      {
                        label: "Feed And Chicks",
                        value: "Feed And Chicks",
                      },
                    ]}
                    value={sectorType}
                    onChange={(e) => setSectorType(e.target.value)}
                  />
                </div>
                <div>
                  <Textinput
                    label="Sales PointName"
                    placeholder="Enter Name here"
                    type="text"
                    value={salesPointName}
                    onChange={(e) => setSalesPointName(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Textinput
                    label="Feed DepotCost"
                    placeholder="Enter Feed DepotCost"
                    type="text"
                    value={feedDepotCost}
                    onChange={(e) => setFeedDepotCost(e.target.value)}
                  />
                </div>
                <div>
                  <Textinput
                    label="Chicks DepotCost"
                    placeholder="Enter Chicks DepotCost"
                    type="text"
                    value={chicksDepotCost}
                    onChange={(e) => setChicksDepotCost(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
                <div>
                  <Textinput
                    label="Incharge Name"
                    placeholder="Enter Incharge Name"
                    type="text"
                    value={inchargeName}
                    onChange={(e) => setInchargeName(e.target.value)}
                  />
                </div>
                <div>
                  <Textinput
                    label="Incharge Phone"
                    placeholder="Enter Incharge Phone"
                    type="number"
                    value={inchargePhone}
                    onChange={(e) => setInchargePhone(e.target.value)}
                  />
                </div>
                <div>
                  <Textarea
                    label="Incharge Address"
                    placeholder="Address here"
                    type="text"
                    value={inchargeAddress}
                    onChange={(e) => setInchargeAddress(e.target.value)}
                  />
                </div>
                <div>
                  <Select
                    label="Store"
                    placeholder="select store"
                    options={[
                      {
                        label: "Main Store",
                        value: "Main Store",
                      },
                      { label: "Sub Store", value: "Sub Store" },
                      { label: "No Store", value: "No Store" },
                    ]}
                    value={storeType}
                    onChange={(e) => setStoreType(e.target.value)}
                  />
                </div>
                <div>
                  <Textarea
                    label="Description"
                    placeholder="Description Details here"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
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
          <div className="my-2 flex flex-wrap items-center justify-between gap-2">
            <Textinput
              type="text"
              placeholder="Search by name, code, company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
            />
            <ExportCSV data={csvData} />
          </div>

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Sales Point"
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
export default SectorIndex;
