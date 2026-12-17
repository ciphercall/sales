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
import QuantityTypeService from "@/services/QuantityTypeService";

//specific
import DeleteQuantityTypeDialog from "@/components/encaps/quantity-types/DeleteQuantityTypeDialog";
import QuantityTypeDetails from "@/components/encaps/quantity-types/QuantityTypeDetails";
import UpdateQuantityTypeModal from "@/components/encaps/quantity-types/UpdateQuantityTypeModal";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { getErrorMessage } from "@/lib/errorEnvelope";

const QuantityTypeIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Quantity Name",
      selector: (row) => row?.name,
      sortable: true,
    },
    {
      name: "Code Name",
      selector: (row) => row?.codeName,
      sortable: true,
    },

    {
      name: "Note",
      selector: (row) => row?.note,
      sortable: true,
      wrap: true,
    },
    // {
    //   name: 'Status',
    //   selector: row => row?.status,
    //   cell: row => {
    //     //  leaveType details
    //     const [details, setDetails] = useState(null);

    //     // Get details
    //     async function getOne(id) {
    //       try {
    //         const data = await new LeaveTypeService().getOne(id);
    //         setDetails(data);
    //       } catch (err) {
    //         console.log(err);
    //       }
    //     }

    //     return (
    //       <Renderer
    //         permissions={[permissions.leaveType.approved]}
    //         status={row?.status?.status}
    //       >
    //         <LeaveTypeStatusUpdate
    //           onOpen={() => getOne(row?.status?.id)}
    //           label={row?.status?.status}
    //           details={details}
    //           onSuccess={getAll}
    //         />
    //       </Renderer>
    //     );
    //   }
    // },
    {
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new QuantityTypeService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.quantityType.read]}>
              <EffectModal
                title="Quantity Type Details"
                label="Details"
                labelClass="btn-success"
                onOpen={() => getOne(id)}
              >
                <QuantityTypeDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.quantityType.update]}>
              <UpdateQuantityTypeModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.quantityType.delete]}>
              <DeleteQuantityTypeDialog id={id} onSuccess={getAll} name={""} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // QuantityType list
  const [qtypes, setQuantityType] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new QuantityTypeService().getAll();
      setQuantityType(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
  }, []);

  // Expensive calculation, runs only when employees state changes
  const data = useMemo(
    () =>
      qtypes?.map((qt) => ({
        ...qt,
        action: qt?.id,
        // status: {
        //   id: qt?.id,
        //   status: qt?.status
        // }
      })),
    [qtypes],
  );

  // Form state
  const [name, setName] = useState("");
  const [codeName, setCodeName] = useState("");
  const [note, setNote] = useState("");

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
      payload.append("codeName", codeName);
      payload.append("note", note);

      const data = await new QuantityTypeService().create(payload);

      const msg = "Quantity Type Added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setName("");
      setCodeName("");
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
      <h4>Quantity Type</h4>
      <div className="my-2 flex justify-end">
        <Renderer permissions={[permissions.quantityType.create]}>
          <Modal
            title="Add QuantityType"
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
                label="Quantity Name"
                placeholder="Enter Quantity Name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Textinput
                label="Code Name"
                placeholder="Code Name here"
                type="text"
                value={codeName}
                onChange={(e) => setCodeName(e.target.value)}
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
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={qtypes} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Quantity Type"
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

export default QuantityTypeIndex;
