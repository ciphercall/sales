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
import CategoryService from "@/services/CategoryService";
import SubCategoryService from "@/services/SubCategoryService";

// specific components
import SubCategoryDetails from "@/components/encaps/sub-categories/SubCategoryDetails";
import UpdateSubCategoryModal from "@/components/encaps/sub-categories/UpdateSubCategoryModal";
import DeleteSubCategoryDialog from "@/components/encaps/sub-categories/DeleteSubCategoryDialog";
import UpdateSubCategoryStatus from "@/components/encaps/sub-categories/UpdateSubCategoryStatus";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { getErrorMessage } from "@/lib/errorEnvelope";

const SubCategoryIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "SubCategory Name",
      selector: (row) => row?.subCategoryName,
      sortable: true,
      wrap: true,
    },
    {
      name: "Category",
      selector: (row) => row?.category,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Description",
      selector: (row) => row?.description,
      sortable: true,
      wrap: true,
    },
    {
      name: "Auth By",
      cell: (row) => (
        <div>
          <span className="text-purple-700 dark:text-purple-400">
            C: {row?.crBy}
          </span>
          <br />
          <span className="text-green-700 dark:text-green-400">
            A: {row?.appBy}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  subcategory details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new SubCategoryService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        return (
          <Renderer
            permissions={[permissions.subCategory.approved]}
            status={row?.status?.status}
          >
            <UpdateSubCategoryStatus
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
            const data = await new SubCategoryService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details

        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.subCategory.read]}>
              <EffectModal
                title="SubCategory Details"
                label="Details"
                labelClass="btn-success"
                onOpen={() => getOne(id)}
              >
                <SubCategoryDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.subCategory.update]}>
              <UpdateSubCategoryModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.subCategory.delete]}>
              <DeleteSubCategoryDialog id={id} onSuccess={getAll} name={""} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // subCategory list
  const [subcategories, setSubCategories] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [categories, setCategories] = useState([]);

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new SubCategoryService().getAll();
      setSubCategories(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const cateData = await new CategoryService().getCateList();

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      setCategories(cates);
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
      subcategories?.map((sub) => ({
        ...sub,
        category: sub?.category?.name,
        action: sub?.id,
        status: {
          id: sub?.id,
          status: sub?.status,
        },
      })),
    [subcategories],
  );

  // Form state
  const [subCategoryName, setSubCategoryName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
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
      payload.append("subCategoryName", subCategoryName);
      payload.append("categoryId", categoryId);
      payload.append("description", description);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new SubCategoryService().create(payload);

      const msg = "SubCategory added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setSubCategoryName("");
      setCategoryId("");
      setDescription("");
      setCrBy("");
      setAppBy("");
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
      <h4>SubCategory</h4>
      <div className="my-2 flex justify-end">
        <Renderer permissions={[permissions.subCategory.create]}>
          <Modal
            title="Add SubCategory"
            label="Add SubCategory"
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
                label="SubCategory Name"
                placeholder="Enter SubCategory Name here"
                type="text"
                value={subCategoryName}
                onChange={(e) => setSubCategoryName(e.target.value)}
                required
              />
              <Select
                label="Category"
                placeholder="Select Category"
                options={categories}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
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
          <ExportCSV data={subcategories} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage SubCategory"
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
export default SubCategoryIndex;
