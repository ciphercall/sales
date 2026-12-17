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
import Checkbox from "@/components/ui/Checkbox";
import Loading from "@/components/Loading";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import Select2 from "react-select";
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
import ProductService from "@/services/ProductService";

// specific components
// import UpdateProductModal from "@/components/encaps/products/UpdateProductModal";
// import ProductDetails from "@/components/encaps/products/ProductDetails";
import DeleteProductDialog from "@/components/encaps/products/DeleteProductDialog";
import UpdateProductStatus from "@/components/encaps/products/UpdateProductStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import defaultVector from "../../assets/images/avatar/no-image.svg";
import CategoryService from "@/services/CategoryService";
import SubCategoryService from "@/services/SubCategoryService";
import ChildCategoryService from "@/services/ChildCategoryService";
import UnitService from "@/services/UnitService";
import CompanyService from "@/services/CompanyService";

const ProductImage = ({ imageUrl }) => {
  const handleImageError = (e) => {
    // Set the src to the default vector image URL
    e.target.src = defaultVector;
  };

  return (
    <div className="inline-flex items-center">
      <img
        src={imageUrl}
        className="h-8 w-8 flex-none rounded bg-slate-600 ltr:mr-3 rtl:ml-3"
        alt="Product"
        onError={handleImageError}
      />
    </div>
  );
};

const ProductIndex = () => {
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
    // {
    //   name: 'P Id',
    //   selector: (row) => row?.productId,
    //   sortable: true,
    // },
    {
      name: "P Id & ShortName",
      cell: (row) => (
        <div>
          <span className="">P Id: {row?.productId}</span>
          <br />
          <span className="">P SName: {row?.shortName || "N/A"}</span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Product Name",
      selector: (row) => row?.productName,
      sortable: true,
      wrap: true,
      width: "10.5rem",
    },
    {
      name: "Unit",
      selector: (row) => row?.unit,
      sortable: true,
      wrap: true,
      width: "6rem",
    },
    {
      name: "SizeOrWeight",
      selector: (row) => row?.sizeOrWeight,
      sortable: true,
      wrap: true,
    },
    {
      name: "Price",
      selector: (row) => row?.basePrice,
      sortable: true,
      wrap: true,
    },
    {
      name: "Image",
      selector: (row) => <ProductImage imageUrl={row?.product?.image} />,
    },
    {
      name: "Category",
      selector: (row) => row?.category,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "SubCategory",
      selector: (row) => row?.subCategory,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "ChildCategory",
      selector: (row) => row?.childCategory,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },

    {
      name: "SN",
      selector: (row) => row?.sn,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Qr Code",
      selector: (row) => row?.qrCode,
      sortable: true,
      width: "7rem",
    },
    {
      name: "Batch No",
      selector: (row) => row?.batchNo,
      sortable: true,
      width: "7rem",
    },

    {
      name: "Warranty",
      selector: (row) => row?.warranty,
      sortable: true,
      wrap: true,
      width: "8rem",
    },
    {
      name: "MinStock",
      selector: (row) => row?.minStock,
      sortable: true,
      wrap: true,
      width: "8rem",
    },
    {
      name: "Product Type",
      selector: (row) => row?.productType,
      sortable: true,
      wrap: true,
      width: "10.5rem",
    },
    {
      name: "P Form",
      selector: (row) => row?.productForm,
      sortable: true,
      wrap: true,
      width: "8rem",
    },

    {
      name: "Description",
      selector: (row) => row?.description,
      sortable: true,
      wrap: true,
      width: "9rem",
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
        //  Product details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new ProductService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.product.approved]}
            status={row?.status?.status}
          >
            <UpdateProductStatus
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
            const data = await new ProductService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.product.read]}>
              <Link to={`/product-details/${row?.action}`}>
                <Tooltip
                  content="View"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="success"
                >
                  <button type="button" className={`action-btn bg-success-600`}>
                    <Icon icon="heroicons:eye" />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.product.update]}>
              <Link to={`/update-product/${row?.action}`}>
                <Tooltip
                  content="Update"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="warning"
                >
                  <button type="button" className={`action-btn bg-warning-600`}>
                    <Icon icon="heroicons:pencil-square" />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.product.delete]}>
              <DeleteProductDialog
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

  // Product list
  const [products, setProducts] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubCategories] = useState([]);
  const [childcategories, setChildCategories] = useState([]);
  const [units, setUnits] = useState([]);

  async function getAll(
    filterProductId,
    filterProductName,
    filterCategory,
    filterSubCategory,
    filterChildCategory,
    filterStatus,
  ) {
    setGetLoading(true);
    try {
      const data = await new ProductService().getAll(
        filterProductId,
        filterProductName,
        filterCategory,
        filterSubCategory,
        filterChildCategory,
        filterStatus,
      );
      setProducts(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();
      const cateData = await new CategoryService().getCateList();
      const subData = await new SubCategoryService().getSubActiveList();
      const chiData = await new ChildCategoryService().getChildActiveList();
      const uniData = await new UnitService().getAll();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const subs = subData?.map((sub) => ({
        label: sub?.subCategoryName,
        value: sub?.id,
      }));

      const chils = chiData?.map((chi) => ({
        label: chi?.childCategoryName,
        value: chi?.id,
      }));

      const units = uniData?.map((uni) => ({
        label: uni?.name,
        value: uni?.id,
      }));

      setCompanies(coms);
      setCategories(cates);
      setSubCategories(subs);
      setChildCategories(chils);
      setUnits(units);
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
      products?.map((pro) => ({
        ...pro,
        company: pro?.company?.nameEn,
        category: pro?.category?.name,
        subCategory: pro?.subCategory?.subCategoryName,
        childCategory: pro?.childCategory?.childCategoryName,
        unit: pro?.unit?.name,
        product: {
          image: pro?.image,
        },
        action: pro?.id,
        status: {
          id: pro?.id,
          status: pro?.status,
        },
      })),
    [products],
  );

  // Form state
  const [productName, setProductName] = useState("");
  const [productType, setProductType] = useState("");
  const [sn, setSn] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [batchNo, setBatchNo] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [childCategoryId, setChildCategoryId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [image, setImage] = useState(null);
  const [basePrice, setBasePrice] = useState("");
  const [sizeOrWeight, setSizeOrWeight] = useState("");
  const [productForm, setProductForm] = useState("");
  const [warranty, setWarranty] = useState("");
  const [minStock, setMinStock] = useState("");
  const [description, setDescription] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [filterProductId, setFilterProductId] = useState("");
  const [filterProductName, setFilterProductName] = useState("");
  const [filterCategory, setFilterCategoryId] = useState(null);
  const [filterSubCategory, setFilterSubCategoryId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");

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
      payload.append("productName", productName);
      payload.append("productType", productType);
      payload.append("sn", sn);
      payload.append("qrCode", qrCode);
      payload.append("batchNo", batchNo);
      payload.append("companyId", companyId);
      payload.append("categoryId", categoryId);
      payload.append("subCategoryId", subCategoryId);
      payload.append("childCategoryId", childCategoryId);
      payload.append("unitId", unitId);
      payload.append("image", image);
      payload.append("basePrice", basePrice);
      payload.append("sizeOrWeight", sizeOrWeight);
      payload.append("productForm", productForm);
      payload.append("warranty", warranty);
      payload.append("minStock", minStock);
      payload.append("description", description);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new ProductService().create(payload);

      const msg = "Product added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setProductName("");
      setProductType("");
      setSn("");
      setQrCode("");
      setBatchNo("");
      setCompanyId("");
      setCategoryId("");
      setSubCategoryId("");
      setChildCategoryId("");
      setUnitId("");
      setImage("");
      setSizeOrWeight("");
      setBasePrice("");
      setProductForm("");
      setWarranty("");
      setMinStock("");
      setDescription("");
      setCrBy("");
      setAppBy("");
      setStatus("");
    } catch (err) {
      console.log(err);
      setError(
        err?.message || err?.response?.data?.message || "Something went wrong!",
      );
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  return (
    <div>
      <SearchFilterCard
        title="Search Product"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-6"
      >
        <Textinput
          label="Product Id"
          type="text"
          placeholder={"Product Id"}
          value={filterProductId}
          onChange={(e) => setFilterProductId(e.target.value)}
        />
        <Textinput
          label="Product Name"
          type="text"
          placeholder={"Product Name"}
          value={filterProductName}
          onChange={(e) => setFilterProductName(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={categories}
            value={filterCategory}
            onChange={setFilterCategoryId}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Sub Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={subcategories}
            value={filterSubCategory}
            onChange={setFilterSubCategoryId}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Child Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={childcategories}
            value={filterChildCategory}
            onChange={setFilterChildCategoryId}
          />
        </div>
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Approved", value: "approved" },
            { label: "Declined", value: "declined" },
            { label: "Pending", value: "pending" },
          ]}
          className="my-2"
        />
        <div className="flex items-end">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterProductId,
                filterProductName,
                filterCategory?.value,
                filterSubCategory?.value,
                filterChildCategory?.value,
                filterStatus,
              )
            }
          >
            Search
          </Button>
        </div>
      </SearchFilterCard>

      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.product.print]}>
          <Link
            to={new QSURL("/_print/products-print")
              .append("filterProductId", filterProductId)
              .append("filterProductName", filterProductName)
              .append("filterCategory", filterCategory?.value)
              .append("filterSubCategory", filterSubCategory?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterStatus", filterStatus)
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
        <Renderer permissions={[permissions.product.create]}>
          <Link to="/product-create-form">
            <Button
              text={"Add Product"}
              icon={"heroicons:plus"}
              className={`btn-sm ${createFilterButtonClass}`}
            />
          </Link>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={products} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Product"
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
export default ProductIndex;
