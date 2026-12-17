// General imports
import React, { useState, useMemo, useEffect } from "react";
import Card from "@/old/components/ui/Card.jsx";
import Icon from "@/old/components/ui/Icon.jsx";
import Tooltip from "@/old/components/ui/Tooltip.jsx";
import Modal from "@/old/components/ui/Modal.jsx";
import Select from "@/old/components/ui/Select.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Fileinput from "@/old/components/ui/Fileinput.jsx";
import Checkbox from "@/old/components/ui/Checkbox.jsx";
import Loading from "@/old/components/Loading.jsx";
import Button from "@/old/components/ui/Button.jsx";
import Alert from "@/old/components/ui/Alert.jsx";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import Select2 from "react-select";
import EffectModal from "@/old/components/ui/EffectModal.jsx";
import { Link } from "react-router-dom";
// New data table
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/old/components/ui/data-table-component/CustomTheme.js";
//  for CSV
import ExportCSV from "@/old/components/ui/data-table-component/ExportCSV.jsx";
// for custom styles
import customStyles from "@/old/components/ui/data-table-component/CustomStyles.js";
import PaymentInvoiceData from "@/old/components/encaps/payment-receives/payment-receive/PaymentInvoiceData.jsx";
import PaymentInvoiceTable from "@/old/components/encaps/payment-receives/payment-receive/PaymentInvoiceTable.jsx";

// Services
import PaymentReceiveInfoService from "@/services/PaymentReceiveInfoService.js";
import TrImageService from "@/services/TrImageService.js";
import CompanyService from "@/services/CompanyService.js";
import DealerService from "@/services/DealerService.js";
import BankListService from "@/services/BankListService.js";

// specific components
import DeletePaymentReceiveDialog from "@/old/components/encaps/payment-receives/DeletePaymentReceiveDialog.jsx";
import UpdatePaymentReceiveStatus from "@/old/components/encaps/payment-receives/UpdatePaymentReceiveStatus.jsx";
import { FiRotateCw } from "react-icons/fi";
import { FaEdit, FaEye } from "react-icons/fa";
import useWidth from "@/old/hooks/useWidth.js";

import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL.js";

// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import PaymentTypeService from "@/services/PaymentTypeService.js";
import { paymentModeMapping } from "@/old/util/data.js";

//helper
const getPaymentReceiveStatusLabel = (status) => {
  const statusValue = Number(status);

  if (statusValue === 0) return "Pending";
  if (statusValue === 3) return "Authorized";
  if (statusValue === 1) return "Approved";
  if (statusValue === 2) return "Rejected";

  return "Unknown";
};

//
const getPermissionNames = (permissionSource) => {
  if (Array.isArray(permissionSource)) {
    return permissionSource
      .map((item) => {
        if (typeof item === "string") return item;

        return item?.name || item?.permission || item?.slug || item?.key;
      })
      .filter(Boolean);
  }

  if (permissionSource && typeof permissionSource === "object") {
    return Object.entries(permissionSource)
      .filter(([, value]) => Boolean(value))
      .map(([key]) => key);
  }

  return [];
};
//

const PaymentReceiveIndex = () => {
  const [selectedIds, setSelectedIds] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false); // State to manage clearing selected rows
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(100);
  const [totalRows, setTotalRows] = useState(0);

  //Total
  const [selectedTotalAmount, setSelectedTotalAmount] = useState(0);
  const parseAmount = (v) => {
    const n = Number(String(v ?? 0).replace(/,/g, ""));
    return Number.isFinite(n) ? n : 0;
  };
  // Handle selected rows
  const handleSelectedRowsChange = (state) => {
    const rows = state.selectedRows || [];

    const ids = rows.map((row) => row.id);
    setSelectedIds(ids);

    const total = rows.reduce((sum, row) => sum + parseAmount(row.amount), 0);
    setSelectedTotalAmount(total); // total update
  };
  //Total

  // Handle selected rows
  // const handleSelectedRowsChange = (state) => {
  //   const ids = state.selectedRows.map((row) => row.id);
  //   setSelectedIds(ids);
  // };

  const handleStatusChange = (e) => {
    setStatus(e.target.value); // Set status from event target value
  };

  const handleMultiStatusUpdate = async () => {
    if (!status || selectedIds.length === 0) {
      toast.error("Please select at least one record and a status.");
      return;
    }
    try {
      setLoading(true);
      const payload = {
        status,
        ids: selectedIds,
      };
      // Use the service class method instead of directly using axios
      const paymentReceiveInfoService = new PaymentReceiveInfoService();
      const response =
        await paymentReceiveInfoService.updateMultiStatus(payload);
      toast.success("Statuses updated successfully");
      setSelectedIds([]); // Clear selected rows in UI
      setSelectedTotalAmount(0);
      setToggleCleared(!toggleCleared); // Additional toggle to force DataTable to clear selected rows
      setStatus(""); // Reset status input
      await getAll(); // Refresh table data after the update
      setLoading(false);
    } catch (error) {
      toast.error("Error updating statuses: " + error.message);
      setLoading(false);
    }
  };
  // Columns for showing data
  const COLUMNS = [
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  PaymentReceive details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new PaymentReceiveInfoService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          // <Renderer
          //   permissions={[permissions.prInfo.approved]}
          //   status={
          //     row.status.status === 0
          //       ? "Pending"
          //       : row.status.status === 1
          //         ? "Approved"
          //         : "Rejected"
          //   }
          // >
          //   <UpdatePaymentReceiveStatus
          //     onOpen={() => {}}
          //     label={
          //       row.status.status === 0
          //         ? "Pending"
          //         : row.status.status === 1
          //           ? "Approved"
          //           : "Rejected"
          //     }
          //     details={{
          //       id: row.id,
          //       status: row.status.status,
          //     }}
          //     onSuccess={getAll}
          //   />
          // </Renderer>

          <Renderer
            permissions={[permissions.prInfo.approved]}
            status={getPaymentReceiveStatusLabel(row.status.status)}
          >
            <UpdatePaymentReceiveStatus
              onOpen={() => {}}
              label={getPaymentReceiveStatusLabel(row.status.status)}
              details={{
                id: row.id,
                status: row.status.status,
                authBy: row.authBy,
              }}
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
    // {
    //   name: 'Voucher No',
    //   selector: (row) => row?.voucherNo,
    //   sortable: true,
    //   wrap: true,
    //   width: '9rem',
    // },
    {
      name: "Voucher",
      cell: (row) => (
        <div>
          {/* voucher No */}
          <span className="text-xs font-semibold text-green-600 dark:text-green-400">
            V No: {row?.voucherNo || "N/A"}
          </span>
          <br />
          {/* Check Date */}
          <span className="text-xs">
            V Date:{" "}
            {row?.recDate && dayjs(row.recDate).isValid()
              ? dayjs(row.recDate).format("MMMM D, YYYY")
              : "N/A"}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Image",
      cell: (row) => {
        const imageUrl = row?.trImage?.imageUrl;

        if (!imageUrl) {
          return <span className="text-xs text-gray-400">No Image</span>;
        }

        return (
          <a
            href={imageUrl}
            target="_blank"
            rel="noreferrer"
            title={row?.trImage?.image || "Payment Receive Image"}
            className="inline-flex items-center justify-center"
          >
            <img
              src={imageUrl}
              alt={row?.trImage?.image || "Payment Receive"}
              className="h-12 w-12 rounded border border-gray-300 object-cover dark:border-gray-600"
              loading="lazy"
            />
          </a>
        );
      },
      width: "5.5rem",
      center: true,
    },
    {
      name: "Company & PayFor",
      cell: (row) => (
        <div>
          <span className="text-xs text-blue-600 dark:text-blue-400">
            Com: {row?.company}
          </span>
          <br />
          <span className="text-xs">P For: {row?.pFor}</span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "10.5rem",
    },
    // {
    //   name: 'Company',
    //   selector: (row) => row?.company,
    //   sortable: true,
    //   width: '9rem',
    //   wrap: true,
    // },
    // {
    //   name: 'P For',
    //   selector: (row) => row?.pFor,
    //   sortable: true,
    //   width: '9rem',
    //   wrap: true,
    // },
    {
      name: "Dealer",
      selector: (row) => row?.dealer,
      sortable: true,
      width: "9rem",
      wrap: true,
    },
    {
      name: "Bank",
      selector: (row) => row?.bank,
      sortable: true,
      width: "10rem",
      wrap: true,
    },
    {
      name: "Amount",
      selector: (row) => row?.amount,
      sortable: true,
      width: "8rem",
      wrap: true,
    },
    // {
    //   name: 'Voucher Date',
    //   selector: (row) => row?.recDate,
    //   sortable: true,
    //   format: (row) => dayjs(row?.recDate)?.format('MMMM D, YYYY'),
    //   wrap: true,
    //   width: '9rem',
    // },
    {
      name: "Transaction Details",
      cell: (row) => (
        <div>
          <span className="text-blue-600 dark:text-blue-400">
            Rec. Type: {row?.recType}
          </span>
          <br />
          <span className="text-green-700 dark:text-green-400">
            P. Mode: {row?.paymentMode}
          </span>
          <br />
          <span className="text-xs text-gray-800 dark:text-gray-200">
            Inv Type: {row.invoiceType}
          </span>
          <br />
          <span className="text-xs text-gray-800 dark:text-gray-200">
            Pay Con: {row.paymentConcern}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "10.5rem",
    },
    {
      name: "Payment Info",
      cell: (row) => (
        <div>
          {/* Transaction No */}
          <span className="text-xs">Trx No: {row?.trxId || "N/A"}</span>
          <br />
          {/* Reference */}
          <span className="text-xs">Ref: {row?.ref || "N/A"}</span>
          <br />
          {/* Check No */}
          <span className="text-xs">Check No: {row?.checkNo || "N/A"}</span>
          <br />
          {/* Check Date */}
          <span className="text-xs">
            Date:{" "}
            {row?.checkDate && dayjs(row.checkDate).isValid()
              ? dayjs(row.checkDate).format("MMMM D, YYYY")
              : "N/A"}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "10.5rem",
    },

    {
      name: "Note",
      selector: (row) => row?.note,
      sortable: true,
      wrap: true,
      width: "11.5rem",
    },
    {
      name: "Auth By",
      cell: (row) => (
        <div>
          <span className="text-purple-700 dark:text-purple-400">
            Cr: {row?.createdBy}
          </span>
          <br />
          <span className="text-info-700 dark:text-info-400">
            App Cr: {row?.appCreatedBy}
          </span>
          <br />
          <span className="text-green-700 dark:text-green-400">
            App: {row?.appBy}
          </span>
          <br />
          <span className="text-blue-700 dark:text-blue-400">
            Auth: {row?.authBy}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "10rem",
    },
    {
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new PaymentReceiveInfoService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.prInfo.read]}>
              <Link to={`/old-accounts/details-pr-info/${row?.action}`}>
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
            <Renderer permissions={[permissions.prInfo.update]}>
              <Link to={`/old-accounts/update-pr-info/${row?.action}`}>
                <Tooltip
                  content="Update"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="warning"
                >
                  <button
                    type="button"
                    className={`action-btn bg-warning-600 p-0.5`}
                  >
                    <FaEdit size={14} color="white" />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.prInfo.delete]}>
              <DeletePaymentReceiveDialog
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

  // payment receive info list
  const [prinfos, setPaymentReceiveInfos] = useState([]);

  const [totalItems, setTotalItems] = useState(0);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //console.log('prinfos', prinfos);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [banks, setBanks] = useState([]);
  const [paymentfors, setPaymentFors] = useState(null);

  async function getAll(
    filterPrInfoId,
    filterDealer,
    filterCompany,
    filterPaymentFor,
    filterBank,
    filterAmount,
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
      const data = await new PaymentReceiveInfoService().getAll(
        filterPrInfoId,
        filterDealer,
        filterCompany,
        filterPaymentFor,
        filterBank,
        filterAmount,
        filterStatus,
        start,
        end,
        page,
        limit,
      );
      console.log("Fetched data sector and date:", data);

      const paymentRows = data?.mergedData || [];

      /*
       * Load Payment Receive images from tr_images in ONE request
       * for only the rows visible on the current page.
       */
      let trImages = [];

      const paymentReceiveIds = paymentRows
        .map((item) => item?.id)
        .filter(Boolean);

      if (paymentReceiveIds.length > 0) {
        try {
          trImages = await new TrImageService().getByTransactionIds(
            "Payment Receive",
            paymentReceiveIds,
          );
        } catch (imageErr) {
          console.error("Failed to load Payment Receive images:", imageErr);
        }
      }

      /*
       * TrImageController returns newest images first.
       * If more than one image exists for the same trId,
       * keep the newest one for the index thumbnail.
       */
      const trImageMap = new Map();

      (trImages || []).forEach((image) => {
        const key = String(image?.trId ?? "");

        if (key && !trImageMap.has(key)) {
          trImageMap.set(key, image);
        }
      });

      const rowsWithImages = paymentRows.map((row) => ({
        ...row,
        trImage: trImageMap.get(String(row?.id)) || null,
      }));

      setPaymentReceiveInfos(rowsWithImages);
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
      filterPrInfoId,
      filterDealer?.value,
      filterCompany?.value,
      filterPaymentFor?.value,
      filterBank?.value,
      filterAmount,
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
      filterPrInfoId,
      filterDealer?.value,
      filterCompany?.value,
      filterPaymentFor?.value,
      filterBank?.value,
      filterAmount,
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
      const comData = await new CompanyService().getComList();
      const dealData = await new DealerService().getDealList();
      const bankData = await new BankListService().getBankList();
      const payData = await new PaymentTypeService().getAll();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const bans = bankData?.map((ban) => ({
        //label: ban?.bankName,
        label: ban?.shortName,
        value: ban?.id,
      }));

      const pays = payData?.map((pay) => ({
        label: pay?.name,
        value: pay?.id,
      }));

      setCompanies(coms);
      setDealers(deals);
      setBanks(bans);
      setPaymentFors(pays);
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
      prinfos?.map((pri) => ({
        ...pri,
        company: pri?.company?.nameEn || "N/A",
        dealer: `${pri?.dealer?.tradeName || "N/A"} (${
          pri?.dealer?.dealerCode || "N/A"
        })`,
        // bank: `${pri?.bank?.bankName}`,
        bank: `${pri?.bank?.shortName}`,
        // bank: `${pri?.bank?.bankName} (${pri?.bank?.accountNo})`,
        pFor: pri?.pFor?.name || "N/A",
        paymentMode: paymentModeMapping[pri.paymentMode] || "Unknown",
        paymentConcern: pri?.payConcern?.employeeName || "N/A",
        appCreatedBy: pri?.appCreatedBy?.employeeName || "-",

        action: pri?.id,
        status: {
          id: pri?.id,
          status: pri?.status,
        },
      })),
    [prinfos],
  );

  //Filtering state
  const [filterPrInfoId, setFilterPrInfoId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterCompany, setFilterCompany] = useState(null);
  const [filterPaymentFor, setFilterPaymentFor] = useState(null);
  const [filterBank, setFilterBank] = useState(null);
  const [filterAmount, setFilterAmount] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [status, setStatus] = useState("");
  const [details, setDetails] = useState(null); // State to store sales order details

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  //
  const auth = useSelector((state) => state.auth);
  const { user } = auth;

  const isSuperAdmin = Number(user?.isSuperAdmin ?? 0) === 1;

  const permissionSource =
    auth?.permissions || user?.permissions || user?.role?.permissions || [];

  const permissionNames = getPermissionNames(permissionSource);

  const canAuthorize =
    isSuperAdmin || permissionNames.includes(permissions.prInfo.authorized);

  const canFinalApprove =
    isSuperAdmin || permissionNames.includes(permissions.prInfo.finalApproved);

  const statusOptions = [
    { label: "Pending", value: 0 },

    ...(canAuthorize ? [{ label: "Authorized", value: 3 }] : []),

    ...(canFinalApprove ? [{ label: "Approved", value: 1 }] : []),

    { label: "Rejected", value: 2 },
  ];
  //

  // const statusOptions = [
  //   { label: "Pending", value: 0 },
  //   { label: "Authorized", value: 3 },
  //   { label: "Approved", value: 1 },
  //   { label: "Rejected", value: 2 },
  // ];

  const handleResetFilters = async () => {
    // Clear all filter states
    setFilterPrInfoId("");
    setFilterDealer(null);
    setFilterCompany(null);
    setFilterPaymentFor(null);
    setFilterBank(null);
    setFilterAmount("");
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    getAll();
  };
  return (
    <div>
      <h4>Search Payment Receive Info</h4>
      <div className="running-filter-border my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-5">
        <Textinput
          label="Voucher No"
          type="text"
          placeholder={"Voucher No"}
          value={filterPrInfoId}
          onChange={(e) => setFilterPrInfoId(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Dealer</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={dealers}
            value={filterDealer}
            onChange={setFilterDealer}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Company</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={companies}
            value={filterCompany}
            onChange={setFilterCompany}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Payment For</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={paymentfors}
            value={filterPaymentFor}
            onChange={setFilterPaymentFor}
          />
        </div>

        <div className="z-10">
          <label className="form-label">Payment Type</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={banks}
            value={filterBank}
            onChange={setFilterBank}
          />
        </div>
        <Textinput
          label="Amount"
          type="number"
          placeholder={"Amount"}
          value={filterAmount}
          onChange={(e) => setFilterAmount(e.target.value)}
        />
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Pending", value: 0 },
            { label: "Authorized", value: 3 },
            { label: "Approved", value: 1 },
            { label: "Rejected", value: 2 },
          ]}
          className="my-2"
        />
        <div className="">
          <label className="form-label">Start date</label>
          <input
            type="date"
            value={start || ""}
            onChange={(e) => setStart(e.target.value)}
            className="form-control bg-white py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
          />
        </div>
        <div className="">
          <label className="form-label">End date</label>
          <input
            type="date"
            value={end || ""}
            onChange={(e) => setEnd(e.target.value)}
            className="form-control bg-white py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
          />
        </div>
        <div></div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-purple-600 to-blue-500 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-bl focus:outline-none focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800"
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => {
              getAll(
                filterPrInfoId,
                filterDealer?.value,
                filterCompany?.value,
                filterPaymentFor?.value,
                filterBank?.value,
                filterAmount,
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
            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-br focus:outline-none focus:ring-4 focus:ring-purple-300 dark:focus:ring-purple-800"
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </div>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.prInfo.print]}>
          <Link
            to={new QSURL("/_print/old-accounts/pr-info-print")
              .append("filterPrInfoId", filterPrInfoId)
              .append("filterDealer", filterDealer?.value)
              .append("filterCompany", filterCompany?.value)
              .append("filterPaymentFor", filterPaymentFor?.value)
              .append("filterBank", filterBank?.value)
              .append("filterAmount", filterAmount)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .get()}
          >
            <Button
              text={"Print"}
              icon={"heroicons:printer"}
              className="btn-sm bg-success-600"
              textColor="text-black"
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.prInfo.create]}>
          <Link to="/old-accounts/pr-info-create">
            <Button
              text={"Add Payment Receive"}
              icon={"heroicons:plus"}
              className="btn-sm bg-primary-500"
            />
          </Link>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            {/*  Left: Export + Total */}
            <div className="flex flex-wrap items-center gap-3">
              <ExportCSV data={prinfos} />

              {selectedIds.length > 0 && (
                <div className="rounded-md bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                  Total Amount: {selectedTotalAmount.toLocaleString()}
                </div>
              )}
            </div>

            {/*  Right: Multi Select Status  */}
            <Renderer permissions={[permissions.prInfo.approved]}>
              {/* {selectedIds.length > 0 && (
                <div className="flex items-center gap-3">
                  <div>
                    <h6 className="font-semibold">Multi Select Status</h6>
                    <Select
                      value={status}
                      onChange={handleStatusChange}
                      options={statusOptions}
                      placeholder="Select Option"
                      className="block w-full rounded-lg border border-blue-600 p-2.5 text-sm"
                    />
                  </div>

                  <Button
                    text={loading ? "Updating..." : "Update Status"}
                    onClick={handleMultiStatusUpdate}
                    className="rounded bg-green-600 px-2 py-1 text-white"
                    disabled={loading}
                  />
                </div>
              )} */}
              {(canAuthorize || canFinalApprove) && selectedIds.length > 0 && (
                <div className="flex items-center gap-3">
                  <div>
                    <h6 className="font-semibold">Multi Select Status</h6>

                    <Select
                      value={status}
                      onChange={handleStatusChange}
                      options={statusOptions}
                      placeholder="Select Option"
                      className="block w-full rounded-lg border border-blue-600 p-2.5 text-sm"
                    />
                  </div>

                  <Button
                    text={loading ? "Updating..." : "Update Status"}
                    onClick={handleMultiStatusUpdate}
                    className="rounded bg-green-600 px-2 py-1 text-white"
                    disabled={loading}
                  />
                </div>
              )}
            </Renderer>
          </div>

          <DataTable
            theme={darkMode ? "solarized" : "default"}
            title="Manage Payment Receive"
            columns={columns}
            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={data}
            customStyles={customStyles}
            pagination
            paginationServer
            paginationTotalRows={totalRows}
            paginationDefaultPage={currentPage}
            paginationPerPage={rowsPerPage}
            paginationRowsPerPageOptions={[100, 150, 200]}
            onChangePage={handlePageChange}
            onChangeRowsPerPage={handleRowsPerPageChange}
            selectableRows
            onSelectedRowsChange={handleSelectedRowsChange}
            clearSelectedRows={toggleCleared}
          />
        </Card>
      )}
    </div>
  );
};
export default PaymentReceiveIndex;
