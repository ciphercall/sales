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
// specific components
import DeleteLabourPaymentDialog from "@/components/encaps/labour-payments/DeleteLabourPaymentDialog";
import UpdateLabourPaymentStatus from "@/components/encaps/labour-payments/UpdateLabourPaymentStatus";
import LabourPaymentDetails from "@/components/encaps/labour-payments/LabourPaymentDetails";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import { FiRotateCw } from "react-icons/fi";

// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import LabourInfoService from "@/services/LabourInfoService";
import LabourPaymentService from "@/services/LabourPaymentService";

const LabourPaymentIndex = () => {
  //
  const printLabourDetails = (row, details) => {
    if (!Array.isArray(details) || details.length === 0) {
      toast.error("No Labour Details found!");
      return;
    }

    const totalQty = details.reduce(
      (sum, item) => sum + Number(item?.qty || 0),
      0,
    );

    const totalAmount = details.reduce(
      (sum, item) => sum + Number(item?.bAmount || 0),
      0,
    );

    const labourName =
      typeof row?.labInfo === "string"
        ? row.labInfo
        : row?.labInfo?.labourName || "";

    // HTML safe text
    const esc = (value) =>
      String(value ?? "-")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

    const detailRows = details
      .map(
        (item, index) => `
          <tr>
            <td>${index + 1}</td>
  
            <td>
              ${item?.tDate ? dayjs(item.tDate).format("DD-MM-YYYY") : "-"}
            </td>
  
            <td>
              <strong>${esc(item?.transactionId)}</strong>
              <br>
              <small>${esc(item?.transactionType)}</small>
            </td>
  
            <td>${esc(item?.workType)}</td>
  
            <td>${esc(item?.depot?.name)}</td>
  
            <td class="number">
              ${Number(item?.qty || 0).toLocaleString()}
            </td>
  
            <td class="number">
              ${Number(item?.bAmount || 0).toLocaleString()}
            </td>
  
            <td class="center">
              ${esc(item?.payStatus || "Due")}
            </td>
          </tr>
        `,
      )
      .join("");

    const printWindow = window.open("", "_blank", "width=1200,height=800");

    if (!printWindow) {
      toast.error("Please allow popups to print Labour Details.");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
  
      <html>
        <head>
          <title>Labour Details - ${esc(labourName)}</title>
  
          <style>
            @page {
              size: A4 landscape;
              margin: 10mm;
            }
  
            * {
              box-sizing: border-box;
            }
  
            body {
              font-family: Arial, sans-serif;
              color: #000;
              margin: 0;
              padding: 0;
              font-size: 12px;
            }
  
            .title {
              text-align: center;
              margin-bottom: 15px;
            }
  
            .title h2 {
              margin: 0 0 5px;
              font-size: 20px;
            }
  
            .title p {
              margin: 2px 0;
            }
  
            .summary {
              width: 100%;
              border: 1px solid #444;
              padding: 8px;
              margin-bottom: 10px;
            }
  
            .summary-row {
              display: flex;
              justify-content: space-between;
              gap: 15px;
            }
  
            table {
              width: 100%;
              border-collapse: collapse;
            }
  
            th,
            td {
              border: 1px solid #444;
              padding: 5px 6px;
              vertical-align: middle;
            }
  
            th {
              background: #eee;
              text-align: center;
              font-weight: bold;
            }
  
            td {
              font-size: 11px;
            }
  
            .number {
              text-align: right;
            }
  
            .center {
              text-align: center;
            }
  
            tfoot td {
              font-weight: bold;
              background: #f5f5f5;
            }
  
            tr {
              page-break-inside: avoid;
            }
  
            thead {
              display: table-header-group;
            }
  
            .footer {
              margin-top: 12px;
              display: flex;
              justify-content: space-between;
            }
          </style>
        </head>
  
        <body>
  
          <div class="title">
            <h2>Labour Details</h2>
  
            <p>
              <strong>Labour:</strong>
              ${esc(labourName)}
            </p>
  
            <p>
              Payment ID: ${esc(row?.id)}
            </p>
          </div>
  
          <div class="summary">
            <div class="summary-row">
  
              <span>
                <strong>Bill Period:</strong>
                ${
                  row?.billStartDate
                    ? dayjs(row.billStartDate).format("DD-MM-YYYY")
                    : "-"
                }
                -
                ${
                  row?.billEndDate
                    ? dayjs(row.billEndDate).format("DD-MM-YYYY")
                    : "-"
                }
              </span>
  
              <span>
                <strong>Entries:</strong>
                ${details.length}
              </span>
  
              <span>
                <strong>Total Qty:</strong>
                ${totalQty.toLocaleString()}
              </span>
  
              <span>
                <strong>Total Amount:</strong>
                ${totalAmount.toLocaleString()}
              </span>
  
            </div>
          </div>
  
          <table>
            <thead>
              <tr>
                <th style="width: 4%">SL</th>
                <th style="width: 10%">Date</th>
                <th style="width: 20%">Transaction</th>
                <th style="width: 15%">Work Type</th>
                <th style="width: 19%">Depot</th>
                <th style="width: 10%">Qty</th>
                <th style="width: 10%">Amount</th>
                <th style="width: 12%">Pay Status</th>
              </tr>
            </thead>
  
            <tbody>
              ${detailRows}
            </tbody>
  
            <tfoot>
              <tr>
                <td colspan="5" class="number">
                  Total
                </td>
  
                <td class="number">
                  ${totalQty.toLocaleString()}
                </td>
  
                <td class="number">
                  ${totalAmount.toLocaleString()}
                </td>
  
                <td></td>
              </tr>
            </tfoot>
          </table>
  
          <div class="footer">
            <span>
              Total Entries: ${details.length}
            </span>
  
            <span>
              Printed: ${dayjs().format("DD-MM-YYYY hh:mm A")}
            </span>
          </div>
  
        </body>
      </html>
    `);

    printWindow.document.close();

    printWindow.focus();

    setTimeout(() => {
      printWindow.print();

      printWindow.onafterprint = () => {
        printWindow.close();
      };
    }, 300);
  };

  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Labour",
      selector: (row) => row?.labInfo,
      sortable: true,
      wrap: true,
    },
    {
      name: "Bill S Date",
      selector: (row) => row?.billStartDate,
      sortable: true,
      format: (row) => dayjs(row?.billStartDate)?.format("MMMM D, YYYY"),
      wrap: true,
      width: "9rem",
    },
    {
      name: "Bill E Date",
      selector: (row) => row?.billEndDate,
      sortable: true,
      format: (row) => dayjs(row?.billEndDate)?.format("MMMM D, YYYY"),
      wrap: true,
      width: "9rem",
    },
    {
      name: "Payment Date",
      selector: (row) => row?.paymentDate,
      sortable: true,
      format: (row) => dayjs(row?.paymentDate)?.format("MMMM D, YYYY"),
      wrap: true,
      width: "9rem",
    },
    {
      name: "Total Qty",
      selector: (row) => row?.totalQty,
      sortable: true,
      wrap: true,
    },
    {
      name: "T Amount",
      selector: (row) => row?.totalAmount,
      sortable: true,
      wrap: true,
    },

    {
      name: "Price Info",
      selector: (row) => row?.priceInfo,
      sortable: true,
    },
    {
      name: "Labour Details",
      cell: (row) => {
        const details = Array.isArray(row?.labourDetails)
          ? row.labourDetails
          : [];

        const totalQty = details.reduce(
          (sum, item) => sum + Number(item?.qty || 0),
          0,
        );

        const totalAmount = details.reduce(
          (sum, item) => sum + Number(item?.bAmount || 0),
          0,
        );

        return (
          <div className="w-full py-1 text-xs">
            {/* Compact Summary */}
            <div className="flex flex-col items-center justify-center gap-1">
              <div className="font-semibold">{details.length} Entries</div>

              <div className="whitespace-nowrap">
                <span className="text-blue-600 dark:text-blue-400">
                  Qty: {totalQty.toLocaleString()}
                </span>

                <span className="mx-1 text-gray-400">|</span>

                <span className="text-green-600">
                  Amt: {totalAmount.toLocaleString()}
                </span>
              </div>

              {details.length > 0 && (
                <EffectModal
                  title={`Labour Details - ${row?.labInfo || ""}`}
                  label={`View (${details.length})`}
                  className="max-w-6xl"
                  labelClass="btn-primary btn-sm"
                  onOpen={() => {}}
                >
                  {/* Print only this Labour Details */}
                  <div className="mb-3 flex justify-end">
                    <Button
                      text="Print Details"
                      icon="heroicons:printer"
                      className="btn-sm bg-success-600 text-white"
                      onClick={() => printLabourDetails(row, details)}
                    />
                  </div>

                  <div className="max-h-[65vh] overflow-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800">
                        <tr>
                          <th className="border p-2">SL</th>
                          <th className="border p-2">Date</th>
                          <th className="border p-2">Transaction</th>
                          <th className="border p-2">Work Type</th>
                          <th className="border p-2">Depot</th>
                          <th className="border p-2">Qty</th>
                          <th className="border p-2">Amount</th>
                          <th className="border p-2">Pay Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {details.map((item, index) => (
                          <tr key={item?.id ?? index}>
                            <td className="border p-2 text-center">
                              {index + 1}
                            </td>

                            <td className="whitespace-nowrap border p-2 text-center">
                              {dayjs(item?.tDate).format("DD-MM-YYYY")}
                            </td>

                            <td className="border p-2">
                              <div className="font-medium text-blue-600 dark:text-blue-400">
                                {item?.transactionId}
                              </div>

                              <div className="text-xs text-gray-500">
                                {item?.transactionType}
                              </div>
                            </td>

                            <td className="border p-2">{item?.workType}</td>

                            <td className="border p-2">
                              {item?.depot?.name || "-"}
                            </td>

                            <td className="border p-2 text-right font-semibold">
                              {Number(item?.qty || 0).toLocaleString()}
                            </td>

                            <td className="border p-2 text-right font-semibold">
                              {Number(item?.bAmount || 0).toLocaleString()}
                            </td>

                            <td className="border p-2 text-center">
                              <span
                                className={`font-semibold ${
                                  item?.payStatus === "Paid"
                                    ? "text-green-600"
                                    : "text-orange-500"
                                }`}
                              >
                                {item?.payStatus || "Due"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>

                      <tfoot>
                        <tr className="font-bold">
                          <td colSpan={5} className="border p-2 text-right">
                            Total
                          </td>

                          <td className="border p-2 text-right">
                            {totalQty.toLocaleString()}
                          </td>

                          <td className="border p-2 text-right">
                            {totalAmount.toLocaleString()}
                          </td>

                          <td className="border p-2"></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </EffectModal>
              )}
            </div>
          </div>
        );
      },
      width: "13rem",
      wrap: true,
    },
    {
      name: "Note",
      selector: (row) => row?.note,
      sortable: true,
      width: "10.5rem",
    },
    {
      name: "Bill Status",
      selector: (row) => row?.billStatus,
      cell: (row) => (
        <span
          className={`font-bold capitalize ${
            row?.billStatus === "Paid"
              ? "text-green-600"
              : row?.billStatus === "Due"
                ? "text-orange-500"
                : "text-red-600"
          }`}
        >
          {row?.billStatus}
        </span>
      ),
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
        //  Labour payment details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new LabourPaymentService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.labPayment.approved]}
            status={row?.status?.status}
          >
            <UpdateLabourPaymentStatus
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
            const data = await new LabourPaymentService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.labPayment.read]}>
              <EffectModal
                title="Labour Payment Details"
                label="Details"
                className="max-w-4xl"
                labelClass="btn-success"
                // Or any of the sizes: 'sm', 'md', 'lg', 'xl', '2xl', 'full'
                onOpen={() => getOne(id)}
              >
                <LabourPaymentDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.labPayment.update]}>
              <Link to={`/update-lab-payment/${row?.action}`}>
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
            <Renderer permissions={[permissions.labPayment.delete]}>
              <DeleteLabourPaymentDialog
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

  // lab payment list
  const [labPayments, setLabPayments] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [labInfos, setLabInfos] = useState([]);

  async function getAll(filterLabour, filterStatus, start, end) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new LabourPaymentService().getAll(
        filterLabour,
        filterStatus,
        start,
        end,
      );
      setLabPayments(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const labData = await new LabourInfoService().getAll();

      const lbs = labData?.map((lab) => ({
        label: lab?.labourName,
        value: lab?.id,
      }));

      setLabInfos(lbs);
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
      labPayments?.map((lbp) => ({
        ...lbp,
        labInfo: lbp?.labInfo?.labourName,
        action: lbp?.id,
        status: {
          id: lbp?.id,
          status: lbp?.status,
        },
      })),
    [labPayments],
  );

  // Form state
  const [labourId, setLabourId] = useState("");
  const [billStartDate, setBillStartDate] = useState("");
  const [billEndDate, setBillEndDate] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [totalQty, setTotalQty] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [priceInfo, setPriceInfo] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [billStatus, setBillStatus] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [filterLabour, setFilterLabour] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());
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
      payload.append("labourId", labourId);
      payload.append("billStartDate", billStartDate);
      payload.append("billEndDate", billEndDate);
      payload.append("paymentDate", paymentDate);
      payload.append("totalQty", totalQty);
      payload.append("totalAmount", totalAmount);
      payload.append("priceInfo", priceInfo);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("billStatus", billStatus);
      payload.append("status", status);

      const data = await new LabourPaymentService().create(payload);

      const msg = "Labour Payment added!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setLabourId("");
      setBillStartDate("");
      setBillEndDate("");
      setPaymentDate("");
      setTotalQty("");
      setTotalAmount("");
      setPriceInfo("");
      setNote("");
      setCrBy("");
      setAppBy("");
      setBillStatus("");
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
  const handleResetFilters = () => {
    // Clear all filter states
    setFilterLabour(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 50,
      page: 0,
      totalRecords: 0,
    });
  };
  return (
    <div>
      <h4>Search Labour Payment</h4>
      {/* <div className="my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-4"> */}
      <SearchFilterCard className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div className="z-10">
          <label className="form-label">Labour</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={labInfos}
            value={filterLabour}
            onChange={setFilterLabour}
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
        <div className="">
          <label className="form-label">Start date</label>
          <Flatpickr
            value={start}
            className="form-control py-2"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div className="">
          <label className="form-label">End date</label>
          <Flatpickr
            value={end}
            className="form-control py-2"
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(filterLabour?.value, filterStatus, start, end)
            }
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
        <Renderer permissions={[permissions.labPayment.print]}>
          <Link
            to={new QSURL("/_print/lab-payment-print")
              .append("filterLabour", filterLabour?.value)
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
        <Renderer permissions={[permissions.labPayment.create]}>
          <Link to="/lab-payment-create">
            <Button
              text={"Add Labour Payment"}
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
          <ExportCSV data={labPayments} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Labour Payment"
            columns={columns}
            paginationRowsPerPageOptions={[25, 50, 100]}
            paginationPerPage={25}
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
export default LabourPaymentIndex;
