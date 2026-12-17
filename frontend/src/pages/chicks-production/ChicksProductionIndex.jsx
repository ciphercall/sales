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
import ChicksProductionData from "@/components/encaps/chicks-productions/chicks-production/ChicksProductionData";

// Services
import ProductService from "@/services/ProductService";
import FlockService from "@/services/FlockService";

// specific components
import DeleteChicksProductionDialog from "@/components/encaps/chicks-productions/DeleteChicksProductionDialog";
import UpdateChicksProductionStatus from "@/components/encaps/chicks-productions/UpdateChicksProductionStatus";
import { FiRotateCw } from "react-icons/fi";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import ChildCategoryService from "@/services/ChildCategoryService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import ChicksProductionService from "@/services/ChicksProductionService";
import BreedService from "@/services/BreedService";
import { FaEdit, FaEye } from "react-icons/fa";
import ProductionSettingService from "@/services/ProductionSettingService";

const ChicksProductionIndex = () => {
  const [selectedIds, setSelectedIds] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false); // State to manage clearing selected rows
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(100);
  const [totalRows, setTotalRows] = useState(0);

  // Handle selected rows
  const handleSelectedRowsChange = (state) => {
    const ids = state.selectedRows.map((row) => row.id);
    setSelectedIds(ids);
  };

  const handleStatusChange = (e) => {
    setStatus(e.target.value); // Set status from event target value
  };

  //multiStatus
  const fetchDetailsForSelected = async (ids) => {
    const svc = new ChicksProductionService();
    const all = await Promise.all(ids.map((id) => svc.getOne(id)));

    const pickRoot = (res) => res?.data ?? res ?? {};
    const pickDetailsArray = (root) =>
      root?.details ||
      root?.productionDetails ||
      root?.data?.productionDetails ||
      [];

    const byDetailId = new Map();
    const perProd = [];

    all.forEach((res) => {
      const root = pickRoot(res);

      const productionId =
        Number(root?.id ?? root?.productionId ?? root?.data?.id ?? 0) || 0;

      const totalEggSetting = Number(
        root?.totalEggSetting ??
          root?.total_egg_setting ??
          root?.totalEggQty ??
          0,
      );

      const arr = pickDetailsArray(root) || [];

      const normalizedDetails = arr.map((d) => ({
        id: d?.id,
        approxQty: Number(d?.approxQty ?? d?.approx_qty ?? 0),
        finalQty: Number(d?.finalQty ?? d?.final_qty ?? 0),
      }));

      normalizedDetails.forEach((d) => {
        if (d?.id) byDetailId.set(d.id, d);
      });

      perProd.push({
        productionId,
        totalEggSetting,
        details: normalizedDetails,
      });
    });

    return {
      details: Array.from(byDetailId.values()),
      perProd,
    };
  };

  const handleMultiStatusUpdate = async () => {
    if (!status || selectedIds.length === 0) {
      toast.error("Please select at least one record and a status.");
      return;
    }

    try {
      setLoading(true);

      const payload = { status, ids: selectedIds, details: [] };

      if (status === "finalized" || status === "approx") {
        const { details, perProd } = await fetchDetailsForSelected(selectedIds);

        if (!details.length) {
          toast.error("No details found for the selected productions.");
          setLoading(false);
          return;
        }

        const messages = [];

        perProd.forEach((prod) => {
          const tes = Number(prod.totalEggSetting || 0);

          let sumApprox = 0;
          let sumFinal = 0;
          let allApproxZero = true;
          let allFinalZero = true;

          prod.details.forEach((d) => {
            const approx = Number(d.approxQty || 0);
            const final = Number(d.finalQty || 0);

            sumApprox += approx;
            sumFinal += final;
            if (approx > 0) allApproxZero = false;
            if (final > 0) allFinalZero = false;

            if (approx > tes) {
              messages.push(
                `P:${prod.productionId} D:${d.id} → approx(${approx}) > totalEggSetting(${tes})`,
              );
            }
            if (final > tes) {
              messages.push(
                `P:${prod.productionId} D:${d.id} → final(${final}) > totalEggSetting(${tes})`,
              );
            }
            if (approx === 0 && final === 0) {
              messages.push(
                `P:${prod.productionId} D:${d.id} → approx & final both 0`,
              );
            }
          });

          if (sumApprox > tes) {
            messages.push(
              `P:${prod.productionId} → sum(approx)=${sumApprox} > totalEggSetting(${tes})`,
            );
          }
          if (sumFinal > tes) {
            messages.push(
              `P:${prod.productionId} → sum(final)=${sumFinal} > totalEggSetting(${tes})`,
            );
          }

          if (status === "finalized") {
            if (sumFinal === 0 || allFinalZero) {
              messages.push(
                `P:${prod.productionId} → cannot finalize when final qty is 0`,
              );
            }
          }

          if (status === "approx") {
            if (sumApprox === 0 || allApproxZero) {
              messages.push(
                `P:${prod.productionId} → cannot set Approx when approx qty is 0`,
              );
            }
            if (allFinalZero) {
              messages.push(
                `P:${prod.productionId} → all final qty are 0; Approx not allowed`,
              );
            }
          }
        });

        if (messages.length) {
          const firstFew = messages.slice(0, 6).join("\n");
          toast.error(
            `Validation failed. Fix these before ${status}:\n${firstFew}${
              messages.length > 6 ? `\n(+${messages.length - 6} more)` : ""
            }`,
          );
          setLoading(false);
          return;
        }

        payload.details = details;
      }

      const chicksProductionService = new ChicksProductionService();
      await chicksProductionService.updateMultiStatus(payload);

      toast.success("Statuses updated successfully");
      setSelectedIds([]);
      setToggleCleared((v) => !v);
      setStatus("");
      await getAll();
    } catch (error) {
      toast.error("Error updating statuses: " + (error?.message || "Unknown"));
    } finally {
      setLoading(false);
    }
  };

  const COLUMNS = [
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        const [details, setDetails] = useState(null);

        async function getOne(id) {
          try {
            const data = await new ChicksProductionService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.chicksFarmProduction.approved]}
            status={row?.status?.status}
          >
            <UpdateChicksProductionStatus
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
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "3rem",
    },
    {
      name: "Production Id",
      selector: (row) => row?.productionId,
      sortable: true,
      wrap: true,
      width: "6rem",
    },
    {
      name: "Egg Source",
      selector: (row) => row?.eggSource,
      sortable: true,
      wrap: true,
      width: "6rem",
    },
    {
      name: "Hatchery",
      selector: (row) => row?.hatchery,
      sortable: true,
      width: "9rem",
      wrap: true,
    },
    {
      name: "Hatch Date",
      selector: (row) => row?.hatchDate,
      sortable: true,
      format: (row) => dayjs(row?.hatchDate)?.format("MMMM D, YYYY"),
      wrap: true,
      width: "9rem",
    },
    {
      name: "Setting",
      cell: (row) => (
        <div>
          <span className="">S N: {row?.settingId}</span>
          <br />
          <span className="">
            S D:{" "}
            {row?.settingDate && dayjs(row.settingDate).isValid()
              ? dayjs(row.settingDate).format("MMMM D, YYYY")
              : "N/A"}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },

    {
      name: "Flock & Breed",
      cell: (row) => (
        <div>
          <span className="">Flock: {row?.flock}</span>
          <br />
          <span className="">Breed: {row?.breed}</span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Color",
      selector: (row) => row?.color,
      sortable: true,
      width: "9rem",
      wrap: true,
    },
    {
      name: "T Egg Setting",
      selector: (row) => row?.totalEggSetting,
      sortable: true,
      width: "9rem",
      wrap: true,
    },
    {
      name: "Note",
      selector: (row) => row?.note,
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
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new ChicksProductionService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.chicksFarmProduction.read]}>
              <Link to={`/details-ch-pro/${row?.action}`}>
                <Tooltip
                  content="View"
                  className="max-w-5xl"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="success"
                >
                  <button
                    type="button"
                    className={`action-btn bg-success-600 p-0.5 text-white`}
                  >
                    <FaEye color="white" size={15} />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.chicksFarmProduction.update]}>
              <Link to={`/update-chicks-production/${row?.action}`}>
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
            <Renderer permissions={[permissions.chicksFarmProduction.delete]}>
              <DeleteChicksProductionDialog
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

  // farm-ch-production list
  const [farmchicksproductions, setFarmChicksProductions] = useState([]);

  const [totalItems, setTotalItems] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [flocks, setFlocks] = useState([]);
  const [settings, setSettings] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [hatcheries, setHatcheries] = useState([]);
  const [hatchery, setHatchery] = useState(null);
  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  async function getAll(
    filterChicksProduction,
    filterHatchery,
    filterChildCategory,
    filterProduct,
    filterSetting,
    filterFlock,
    filterStatus,
    start,
    end,
    page = currentPage,
    limit = rowsPerPage,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new ChicksProductionService().getAll(
        filterChicksProduction,
        filterHatchery,
        filterChildCategory,
        filterProduct,
        filterSetting,
        filterFlock,
        filterStatus,
        start,
        end,
        page,
        limit,
      );
      console.log("Fetched data sector and date:", data);
      //setFarmChicksProductions(data);
      setFarmChicksProductions(data.mergedData);
      setTotalItems(data.total);
      setTotalRows(data.total); // Set total rows for pagination
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page);
    getAll(
      filterChicksProduction,
      filterHatchery?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterSetting?.value,
      filterFlock?.value,
      filterStatus,
      start,
      end,
      page,
      rowsPerPage,
    );
  };

  // Handle rows per page change
  const handleRowsPerPageChange = (newRowsPerPage, page) => {
    setRowsPerPage(newRowsPerPage);
    setCurrentPage(1); // Reset to first page when changing rows per page
    getAll(
      filterChicksProduction,
      filterHatchery?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterSetting?.value,
      filterFlock?.value,
      filterStatus,
      start,
      end,
      1, // Always go to first page when changing rows per page
      newRowsPerPage,
    );
  };

  // Helper data
  async function getSupplements() {
    try {
      const proData = await new ProductService().getChildCateProApproveList();
      const secData = await new SectorService().getSectorTypeFilterList();
      const chiData = await new ChildCategoryService().getChicksChildCateList();
      const FlockData = await new FlockService().getAll();
      const breedData = await new BreedService().getAll();
      //const setData = await new ProductionSettingService().getAll();
      const setData =
        await new ProductionSettingService().getFilterSettingIds();

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      const secs = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      const chis = chiData?.map((chi) => ({
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      const flocs = FlockData?.map((flo) => ({
        label: flo?.flockName,
        value: flo?.id,
      }));

      const brds = breedData?.map((brd) => ({
        label: brd?.breedName,
        value: brd?.id,
      }));

      const setts = setData?.map((set) => ({
        label: set?.settingID,
        value: set?.settingID,
      }));

      setProducts(pros);
      setHatcheries(secs);
      setChildCategories(chis);
      setFlocks(flocs);
      setBreeds(brds);
      setSettings(setts);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const data = useMemo(
    () =>
      farmchicksproductions?.map((chp) => ({
        ...chp,
        product: `${chp?.product?.productName}`,
        hatchery: chp?.hatchery?.name,
        flock: chp?.flock?.flockName,
        breed: chp?.breed?.breedName,
        action: chp?.id,
        status: {
          id: chp?.id,
          status: chp?.status,
        },
      })),
    [farmchicksproductions],
  );
  // Form state
  const [eggSource, setEggSource] = useState("");
  const [settingId, setSettingId] = useState("");
  const [settingDate, setSettingDate] = useState("");
  const [hatcheryId, setHatcheryId] = useState("");
  const [hatchDate, setHatchDate] = useState("");
  const [breedId, setBreedId] = useState("");
  const [flockId, setFlockId] = useState("");
  const [color, setColor] = useState("");
  const [totalEggSetting, setTotalEggSetting] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  //Filtering state
  const [filterChicksProduction, setFilterChicksProduction] = useState("");
  const [filterHatchery, setFilterHatcheryId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterSetting, setFilterSetting] = useState(null);
  const [filterFlock, setFilterFlock] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId),
    );
    //console.log('Filtered Products:', filtered);
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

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
      payload.append("productId", productId);
      payload.append("hatcheryId", hatchery?.value);
      payload.append("hatchDate", hatchDate);
      payload.append("totalEggQty", totalEggQty);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new ChicksProductionService().create(payload);

      const msg = "Farm Chicks Production added successfully!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setProductId("");
      setHatcheryId("");
      setDate("");
      setQty("");
      setNote("");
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

  const statusOptions = [
    { label: "Pending", value: "pending" },
    { label: "Finalized", value: "finalized" },
    { label: "Approx", value: "approx" },
    { label: "Declined", value: "declined" },
  ];

  // Calculate total qty (your existing function)
  const calculateTotalQty = () => {
    return {
      approx: farmchicksproductions.reduce((total, item) => {
        return (
          total +
          item?.productSummaries?.reduce(
            (sum, ps) => sum + (parseFloat(ps.totalApproxQty) || 0),
            0,
          )
        );
      }, 0),
      final: farmchicksproductions.reduce((total, item) => {
        return (
          total +
          item?.productSummaries?.reduce(
            (sum, ps) => sum + (parseFloat(ps.totalFinalQty) || 0),
            0,
          )
        );
      }, 0),
    };
  };

  // Here: calculate total once per render
  const total = calculateTotalQty();

  const groupedProductions = farmchicksproductions.reduce((acc, item) => {
    item?.productSummaries?.forEach((summary) => {
      const key = `${item?.hatchery?.name || "Unknown Sector"}__${
        summary?.productName || "Unknown Product"
      }`;

      if (!acc[key]) {
        acc[key] = {
          productName: summary.productName,
          sectorName: sectorLabel(item?.hatchery, "Unknown Sector"),
          totalApproxQty: parseFloat(summary.totalApproxQty) || 0,
          totalFinalQty: parseFloat(summary.totalFinalQty) || 0,
        };
      } else {
        acc[key].totalApproxQty += parseFloat(summary.totalApproxQty) || 0;
        acc[key].totalFinalQty += parseFloat(summary.totalFinalQty) || 0;
      }
    });

    return acc;
  }, {});

  const groupedArray = Object.values(groupedProductions);

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterChicksProduction("");
    setFilterHatcheryId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterSetting(null);
    setFilterFlock(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 100,
      page: 0,
      totalRecords: 0,
    });

    // Reload all data unfiltered
    // getAll('', '', '', '', '', '', '', '', dayjs(), 1, 50);
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Farm Chicks Production"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Production Id"
          type="text"
          placeholder={"Production Id"}
          value={filterChicksProduction}
          onChange={(e) => setFilterChicksProduction(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Hatchery</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={hatcheries}
            value={filterHatchery}
            onChange={setFilterHatcheryId}
          />
        </div>
        <div className="z-10">
          <label className="form-label"> Child Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={childCategories}
            value={filterChildCategory}
            onChange={(selected) => {
              //console.log('Selected ChildCategoryID:', selected?.value);
              setFilterChildCategoryId(selected);
              setChildCategoryId(selected?.value || "");
              setFilterProductId(null); // Reset Product selection
            }}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Product</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={filteredProducts}
            value={filterProduct}
            onChange={setFilterProductId}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Setting</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={settings}
            value={filterSetting}
            onChange={setFilterSetting}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Flock</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={flocks}
            value={filterFlock}
            onChange={setFilterFlock}
          />
        </div>
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Finalized", value: "finalized" },
            { label: "Declined", value: "declined" },
            { label: "Approx", value: "approx" },
            { label: "Pending", value: "pending" },
          ]}
          className="my-2"
        />
        <div className="">
          <label className="form-label">Start date</label>
          <Flatpickr
            value={start}
            placeholder="YYYY-MM-DD"
            options={{
              dateFormat: "Y-m-d",
            }}
            className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-1.5 hover:border-gray-400"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div className="">
          <label className="form-label">End date</label>
          <Flatpickr
            value={end}
            placeholder="YYYY-MM-DD"
            options={{
              dateFormat: "Y-m-d",
            }}
            className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-1.5 hover:border-gray-400"
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div></div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => {
              getAll(
                filterChicksProduction,
                filterHatchery?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterSetting?.value,
                filterFlock?.value,
                filterStatus,
                start,
                end,
              );
              setHasSearched(true);
            }}
          >
            Search
          </Button>
          {/* Reset Button */}
          <Button
            className={`btn-sm ${secondaryFilterButtonClass}`}
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.chicksFarmProduction.print]}>
          <Link
            to={new QSURL("/_print/chicks-production-print")
              .append("filterChicksProduction", filterChicksProduction)
              .append("filterHatchery", filterHatchery?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterSetting", filterSetting?.value)
              .append("filterFlock", filterFlock?.value)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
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
        <Renderer permissions={[permissions.chicksFarmProduction.create]}>
          <Link to="/chicks-production-create">
            <Button
              text={"Add Farm Chicks Production"}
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
          <ExportCSV data={farmchicksproductions} />
          <Renderer permissions={[permissions.chicksFarmProduction.status]}>
            {selectedIds.length > 0 && (
              <div className="float-right mb-4 flex items-center">
                <div className="mr-4">
                  <h6 className="font-semibold">Multi Select Status</h6>
                  <Select
                    value={status}
                    onChange={handleStatusChange}
                    options={statusOptions}
                    placeholder="Select Option"
                    className="block w-full rounded-lg border border-blue-600 p-2.5 text-sm text-gray-900 ring-blue-500 focus:border-blue-500 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 dark:focus:border-blue-500 dark:focus:ring-blue-500"
                  />
                </div>
                <Button
                  text={loading ? "Updating..." : "Update Status"}
                  onClick={handleMultiStatusUpdate}
                  className="mt-67 rounded bg-green-600 px-2 py-1 text-white"
                  disabled={loading}
                />
              </div>
            )}
          </Renderer>

          {hasSearched && (
            <div>
              <div>
                <h5 style={{ fontSize: "16px" }}>Total Production</h5>
              </div>

              <div>
                {Object.values(
                  groupedArray.reduce((acc, item) => {
                    const {
                      sectorName,
                      productName,
                      totalApproxQty,
                      totalFinalQty,
                    } = item;

                    if (!acc[sectorName]) {
                      acc[sectorName] = {
                        sectorName,
                        products: [],
                        totalApproxQty: 0,
                        totalFinalQty: 0,
                      };
                    }

                    acc[sectorName].products.push({
                      productName,
                      totalApproxQty,
                      totalFinalQty,
                    });
                    acc[sectorName].totalApproxQty += totalApproxQty;
                    acc[sectorName].totalFinalQty += totalFinalQty;

                    return acc;
                  }, {}),
                ).map((group, index) => (
                  <div
                    key={index}
                    style={{
                      border: "1px solid green",
                      padding: "5px",
                      borderRadius: "8px",
                      marginBottom: "5px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: "5px",
                      }}
                    >
                      <div style={{ fontWeight: "bold", fontSize: "14px" }}>
                        {group.sectorName}
                      </div>
                      <div
                        style={{
                          fontWeight: "bold",
                          backgroundColor: "#eaffea",
                          padding: "2px 4px",
                          borderRadius: "6px",
                          border: "1px solid green",
                          color: "#006400",
                          fontSize: "12px",
                        }}
                      >
                        Total Approx: {group.totalApproxQty} | Final:{" "}
                        {group.totalFinalQty}
                      </div>
                    </div>

                    <div
                      style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}
                    >
                      {group.products.map((p, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            padding: "5px 10px",
                            borderRadius: "4px",
                            fontWeight: "bold",
                            fontSize: "13px",
                          }}
                        >
                          <span>{p.productName}</span>
                          <span style={{ margin: "0 4px" }}>-</span>
                          <span>
                            Approx: {p.totalApproxQty} | Final:{" "}
                            {p.totalFinalQty}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Overall Total at Bottom */}
              <div
                style={{
                  marginTop: "5px",
                  paddingTop: "5px",
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <div
                  style={{
                    fontWeight: "bold",
                    padding: "2px 4px",
                    border: "1px solid green",
                    borderRadius: "6px",
                    backgroundColor: "#f6fff6",
                    color: "#006400",
                    fontSize: "12px",
                  }}
                >
                  {/* Use total object values here */}
                  Total Approx: {total.approx} | Total Final: {total.final}
                </div>
              </div>
            </div>
          )}

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Chicks Production"
            columns={columns}
            // These two lines for fixed header and scroll size

            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
            paginationServer // Enable server-side pagination
            paginationTotalRows={totalRows} // Total rows from backend
            paginationDefaultPage={currentPage} // Current page
            paginationPerPage={rowsPerPage} // Rows per page
            paginationRowsPerPageOptions={[100, 150, 200, 250]} // Rows per page options
            onChangePage={handlePageChange} // Handle page change
            onChangeRowsPerPage={handleRowsPerPageChange} // Handle rows per page change
            selectableRows
            onSelectedRowsChange={handleSelectedRowsChange}
            clearSelectedRows={toggleCleared} // Clear selected rows after update
            expandableRows
            expandableRowsComponent={ChicksProductionData}
          />
        </Card>
      )}
    </div>
  );
};
export default ChicksProductionIndex;
