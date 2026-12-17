// General imports

import React, { useState, useMemo, useEffect, useRef, } from "react";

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

//import DataTable from 'react-data-table-component';

import { useSelector } from "react-redux";

// For custom dark theme

import initTheme from "@/old/components/ui/data-table-component/CustomTheme.js";

//  for CSV

import ExportCSV from "@/old/components/ui/data-table-component/ExportCSV.jsx";

// for custom styles

import customStyles from "@/old/components/ui/data-table-component/CustomStyles.js";

// Services

import CompanyService from "@/services/CompanyService.js";

import DealerService from "@/services/DealerService.js";

import BankListService from "@/services/BankListService.js";

import { FiRotateCw } from "react-icons/fi";



// specific components

import DeletePaymentPayableDialog from "@/old/components/encaps/payment-payables/DeletePaymentPayableDialog.jsx";

import UpdatePaymentPayableStatus from "@/old/components/encaps/payment-payables/UpdatePaymentPayableStatus.jsx";

import { paymentModeMapping } from "@/old/util/data.js";



import Renderer from "@/old/components/ui/authorization/Renderer.jsx";

import permissions from "@/old/constant/permissions.js";

import dayjs from "dayjs";

import QSURL from "@/services/QSURL.js";



//react prime table

import { DataTable } from "primereact/datatable";

import { Column } from "primereact/column";

import { FaEdit, FaEye } from "react-icons/fa";

import { InputText } from "primereact/inputtext";

import useWidth from "@/old/hooks/useWidth.js";

// Redux

import { handleSidebarCollapsed } from "@/store/layout.js";

import { useDispatch } from "react-redux";

import PaymentPayableInfoService from "@/services/PaymentPayableInfoService.js";

import PaymentTypeService from "@/services/PaymentTypeService.js";

import TrImageService from "@/services/TrImageService.js";



//helper

const getPaymentReceiveStatusLabel = (status) => {

  const statusValue = Number(status);



  if (statusValue === 0) return "Pending";

  if (statusValue === 3) return "Authorized";

  if (statusValue === 1) return "Approved";

  if (statusValue === 2) return "Rejected";



  return "Unknown";

};



const multiStatusOptions = [

  {

    label: "Authorized",

    value: 3,

  },

  {

    label: "Approved",

    value: 1,

  },

  {

    label: "Rejected",

    value: 2,

  },

];



const PaymentPayableIndex = () => {

  const { width } = useWidth();

const requestSequence = useRef(0);

  // payment receive info list

  const [ppinfos, setPaymentPayableInfos] = useState([]);



  const [currentPage, setCurrentPage] = useState(1);

  const [rowsPerPage, setRowsPerPage] = useState(100);

  const [totalRows, setTotalRows] = useState(0);

  const [totalItems, setTotalItems] = useState(0);



  // Multi Status

  const [selectedRows, setSelectedRows] = useState([]);

  const [multiStatus, setMultiStatus] = useState("");

  const [multiStatusLoading, setMultiStatusLoading] = useState(false);



  const selectedIds = useMemo(

    () => selectedRows?.map((row) => row?.id).filter(Boolean),

    [selectedRows],

  );



  const selectedTotalAmount = useMemo(() => {

    return selectedRows.reduce((total, row) => {

      const amount = Number(String(row?.amount ?? 0).replace(/,/g, ""));



      return total + (Number.isFinite(amount) ? amount : 0);

    }, 0);

  }, [selectedRows]);



  const [getLoading, setGetLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");



  const { darkMode } = useSelector((state) => state.layout);

  const [isDarkMode, setIsDarkMode] = useState(false);

  const dispatch = useDispatch();



  //  Call init theme like this

  initTheme();



  // Supplementary form states

  const [companies, setCompanies] = useState([]);

  const [dealers, setDealers] = useState([]);

  const [banks, setBanks] = useState([]);

  const [paymentfors, setPaymentFors] = useState(null);

  const [details, setDetails] = useState(null); // State to store sales order details



  async function getOne(id) {

    try {

      const data = await new PaymentPayableInfoService().getOne(id);

      setDetails(data);

    } catch (err) {

      console.log(err);

    }

  }



async function getAll(
    filterPpInfoId,
    filterDealer,
    filterCompany,
    filterBank,
    filterStatus,
    start,
    end,
    page = currentPage,
    limit = rowsPerPage,
  ) {
    const requestId = ++requestSequence.current;
    setGetLoading(true);
    setFetchError("");

    // Stops an indefinitely pending API from locking the index UI.
    // The server-side request may still be running; investigate it separately.
    let timeoutId;
    try {
      const startDate = start && dayjs(start).isValid()
        ? dayjs(start).format("YYYY-MM-DD") : "";
      const endDate = end && dayjs(end).isValid()
        ? dayjs(end).format("YYYY-MM-DD") : "";

      const apiRequest = new PaymentPayableInfoService().getAll(
        filterPpInfoId, filterDealer, filterCompany, filterBank,
        filterStatus, startDate, endDate, page, limit,
      );
      const timeoutRequest = new Promise((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error("Payment Payable API timed out after 25 seconds. Check backend query and Network response time.")),
          25000,
        );
      });
      const result = await Promise.race([apiRequest, timeoutRequest]);
      if (requestId !== requestSequence.current) return;

      const rows = Array.isArray(result?.mergedData) ? result.mergedData : [];
      setPaymentPayableInfos(rows);
      setTotalItems(Number(result?.total ?? 0));
      setTotalRows(Number(result?.total ?? 0));

      // Main table does not wait for the transaction image API.
      const paymentIds = rows.map((item) => item?.id).filter(Boolean);
      if (paymentIds.length) {
        new TrImageService()
          .getByTransactionIds("Payment Payable", paymentIds)
          .then((images) => {
            if (requestId !== requestSequence.current || !Array.isArray(images)) return;
            const imageMap = images.reduce((acc, image) => {
              const trId = String(image?.trId ?? "");
              if (trId && !acc[trId]) acc[trId] = image;
              return acc;
            }, {});
            setPaymentPayableInfos((previous) => previous.map((item) => ({
              ...item,
              trImage: imageMap[String(item?.id)] ?? item?.trImage ?? null,
            })));
          })
          .catch((imageErr) => {
            if (requestId === requestSequence.current) {
              console.error("Payment Payable image fetch error:", imageErr);
            }
          });
      }
    } catch (err) {
      if (requestId !== requestSequence.current) return;
      console.error("Payment Payable fetch error:", err);
      setFetchError(err?.response?.data?.message || err?.message || "Could not load Payment Payable data.");
    } finally {
      clearTimeout(timeoutId);
      if (requestId === requestSequence.current) setGetLoading(false);
    }
  }

  // Handle page change

  const handlePageChange = (page) => {

    setCurrentPage(page);

    getAll(

      filterPpInfoId,

      filterDealer?.value,

      filterCompany?.value,

      filterBank?.value,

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

      filterPpInfoId,

      filterDealer?.value,

      filterCompany?.value,

      filterBank?.value,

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

      const [comData, vendorLedgerData, bankData, payData] = await Promise.all([
        new CompanyService().getAll(),
        new PaymentPayableInfoService().getVendorLedgers(),
        new BankListService().getBankList(),
        new PaymentTypeService().getAll(),
      ]);



      const coms = comData?.map((com) => ({

        label: com?.nameEn,

        value: com?.id,

      }));



      const deals = vendorLedgerData?.map((item) => ({

        label: `${item?.name || "N/A"} (${item?.code || "N/A"})`,



        // IMPORTANT:

        // Payment Payable chartOfHeadId = Account Ledger partyId

        value: item?.partyId,

      }));



      const bans = bankData?.map((ban) => ({

        label: ban?.bankName,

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

      ppinfos?.map((ppi) => ({

        ...ppi,

        company: ppi?.company?.nameEn || "N/A",

        // dealer: `${ppi?.dealer?.tradeName || "N/A"} (${

        //   ppi?.dealer?.dealerCode || "N/A"

        // })`,

        dealer:

          ppi?.paidType === "Vendor"

            ? `${ppi?.vendor?.legalName || "N/A"} (${

                ppi?.vendor?.vendorCode || "N/A"

              })`

            : ppi?.paidType === "Dealer"

              ? `${ppi?.dealer?.tradeName || "N/A"} (${

                  ppi?.dealer?.dealerCode || "N/A"

                })`

              : ppi?.paidType === "Employee"

                ? `${ppi?.employee?.name || "N/A"} (${

                    ppi?.employee?.code || "N/A"

                  })`

                : "N/A",

        bank: `${ppi?.bank?.bankName} (${ppi?.bank?.accountNo})`,

        pFor: ppi?.pFor?.name || "N/A",

        paymentMode: paymentModeMapping[ppi.paymentMode] || "Unknown",

        action: ppi?.id,

        status: {

          id: ppi?.id,

          status: ppi?.status,

        },

      })),

    [ppinfos],

  );



  //Filtering state

  const [filterPpInfoId, setFilterPpInfoId] = useState("");

  const [filterDealer, setFilterDealer] = useState(null);

  const [filterCompany, setFilterCompany] = useState(null);

  const [filterBank, setFilterBank] = useState(null);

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



  //prime react table

  const switchTheme = (theme) => {

    // Remove any existing theme

    const existingThemeLink = document.getElementById("theme-link");

    if (existingThemeLink) {

      existingThemeLink.remove();

    }



    // Create new link element for the theme

    const link = document.createElement("link");

    link.id = "theme-link";

    link.rel = "stylesheet";

    link.href = theme;

    document.head.appendChild(link); // Append new theme link to the document head

  };



  useEffect(() => {

    if (darkMode) {

      switchTheme(

        "https://cdn.jsdelivr.net/npm/primereact/resources/themes/lara-dark-indigo/theme.css",

      );

    } else {

      switchTheme(

        "https://cdn.jsdelivr.net/npm/primereact/resources/themes/lara-light-indigo/theme.css",

      );

    }

  }, [darkMode]);



  // const rowExpansionTemplate = (data) => {

  //   return <PaymentPayInvoiceTable rowData={data} />;

  // };



  const handleResetFilters = () => {
    setFilterPpInfoId("");
    setFilterDealer(null);
    setFilterCompany(null);
    setFilterBank(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());
    setCurrentPage(1);
    setSelectedRows([]);
    getAll("", "", "", "", "", "", "", 1, rowsPerPage);
  };

  const handleMultiStatusUpdate = async () => {

    /*

    |--------------------------------------------------------------------------

    | Validation

    |--------------------------------------------------------------------------

    */

    if (!selectedIds.length) {

      toast.error("Please select at least one Payment Payable.");

      return;

    }



    if (

      multiStatus === "" ||

      multiStatus === null ||

      multiStatus === undefined

    ) {

      toast.error("Please select a status.");

      return;

    }



    try {

      setMultiStatusLoading(true);



      const payload = {

        ids: selectedIds.map((id) => Number(id)),

        status: Number(multiStatus),

      };



      console.log("Multi Status Payload:", payload);



      const service = new PaymentPayableInfoService();



      const response = await service.updateMultiStatus(payload);



      console.log("Multi Status Response:", response);



      toast.success(

        response?.message || "Payment Payable statuses updated successfully.",

      );



      /*

      |--------------------------------------------------------------------------

      | Clear Selection

      |--------------------------------------------------------------------------

      */

      setSelectedRows([]);

      setMultiStatus("");



      /*

      |--------------------------------------------------------------------------

      | Refresh Current Filtered Data

      |--------------------------------------------------------------------------

      */

      await getAll(

        filterPpInfoId,

        filterDealer?.value,

        filterCompany?.value,

        filterBank?.value,

        filterStatus,

        start,

        end,

      );

    } catch (err) {

      console.error("Multi status error:", err);



      /*

       * Backend multiStatus() detailed error `error`

       * field-এ পাঠাচ্ছে।

       */

      const message =

        err?.response?.data?.error ||

        err?.response?.data?.message ||

        err?.message ||

        "Failed to update Payment Payable statuses.";



      toast.error(message);

    } finally {

      setMultiStatusLoading(false);

    }

  };



  return (

    <div>

      <h4>Search Payment Payable Info</h4>

      <div className="running-filter-border my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-7">

        <Textinput

          label="Voucher No"

          type="text"

          placeholder={"Voucher No"}

          value={filterPpInfoId}

          onChange={(e) => setFilterPpInfoId(e.target.value)}

        />

        <div className="z-10">

          <label className="form-label">Vendor</label>



          <ReactSelect

            className="react-select"

            classNamePrefix="select"

            options={dealers}

            value={filterDealer}

            onChange={setFilterDealer}

            placeholder="Select Vendor"

            isClearable

            isSearchable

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

          <label className="form-label">Bank</label>

          <ReactSelect

            className="react-select"

            classNamePrefix="select"

            options={banks}

            value={filterBank}

            onChange={setFilterBank}

          />

        </div>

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

        {/* <div></div> */}

        <div className="mt-2 flex flex-wrap items-end gap-2">

          <Button

            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-purple-600 to-blue-500 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-bl focus:outline-none focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800"

            isLoading={getLoading}

            disabled={getLoading}

            onClick={() => {
                setCurrentPage(1);
                setSelectedRows([]);
                getAll(
                  filterPpInfoId,
                  filterDealer?.value,
                  filterCompany?.value,
                  filterBank?.value,
                  filterStatus,
                  start,
                  end,
                  1,
                  rowsPerPage,
                );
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

        <Renderer permissions={[permissions.ppInfo.print]}>

          <Link

            to={new QSURL("/\_print/old-accounts/pp-info-print")

              .append("filterPpInfoId", filterPpInfoId)

              .append("filterDealer", filterDealer?.value)

              .append("filterCompany", filterCompany?.value)

              .append("filterBank", filterBank?.value)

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

        <Renderer permissions={[permissions.ppInfo.create]}>

          <Link to="/old-accounts/pp-info-create">

            <Button

              text={"Add Payment Payable"}

              icon={"heroicons:plus"}

              className="btn-sm bg-primary-500"

            />

          </Link>

        </Renderer>

      </div>

      {fetchError && (
        <div className="my-3 rounded-md border border-red-400 bg-red-50 p-3 text-red-700 print:hidden">
          <div className="font-semibold">Payment Payable data could not be loaded.</div>
          <div className="text-sm">{fetchError}</div>
          <button
            type="button"
            className="mt-2 rounded bg-red-600 px-3 py-1 text-sm text-white"
            onClick={() => getAll(
              filterPpInfoId, filterDealer?.value, filterCompany?.value,
              filterBank?.value, filterStatus, start, end, currentPage, rowsPerPage,
            )}
          >Retry</button>
        </div>
      )}
      {getLoading ? (

        <Loading />

      ) : (

        <Card>

          {/* Multi Status Header */}

          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">

            {/* Left Side */}

            <div className="flex flex-wrap items-center gap-3">

              <ExportCSV data={ppinfos} />



              {selectedRows.length > 0 && (

                <>

                  <div className="rounded-md bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-900 dark:bg-slate-800 dark:text-slate-100">

                    Selected: {selectedRows.length}

                  </div>



                  <div className="rounded-md bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-900 dark:bg-slate-800 dark:text-slate-100">

                    Total Amount: {selectedTotalAmount.toLocaleString()}

                  </div>

                </>

              )}

            </div>



            {/* Right Side - Multi Status */}

            <Renderer permissions={[permissions.ppInfo.approved]}>

              {selectedRows.length > 0 && (

                <div className="flex flex-wrap items-start gap-3">

                  <div className="min-w-[180px]">

                    <Select

                      label="Multi Select Status"

                      placeholder="Select Status"

                      value={multiStatus}

                      onChange={(e) => setMultiStatus(e.target.value)}

                      options={multiStatusOptions}

                    />

                  </div>



                  {/* Button aligned with select box */}

                  <div className="flex flex-col justify-end">

                    <label className="form-label invisible">Action</label>

                    <Button

                      text={

                        multiStatusLoading ? "Updating..." : "Update Status"

                      }

                      icon="heroicons:check"

                      className="btn-sm whitespace-nowrap bg-info-600"

                      isLoading={multiStatusLoading}

                      disabled={multiStatusLoading}

                      onClick={handleMultiStatusUpdate}

                    />

                  </div>

                </div>

              )}

            </Renderer>

          </div>



          {/* <ExportCSV data={ppinfos} /> */}

          <DataTable

            value={data}

            showGridlines

            stripedRows

            size="small"

            tableStyle={{ minWidth: "50rem" }}

            paginator
            lazy
            rows={rowsPerPage}
            first={(currentPage - 1) * rowsPerPage}
            totalRecords={totalRows}
            onPage={(e) => {
              const nextPage = Math.floor(e.first / e.rows) + 1;
              setSelectedRows([]);
              if (e.rows !== rowsPerPage) {
                handleRowsPerPageChange(e.rows, nextPage);
              } else {
                handlePageChange(nextPage);
              }
            }}

            rowsPerPageOptions={[50, 100, 150, 200]}

            className={`custom-table text-sm`}

            scrollable // Enable scrollable for non-frozen columns

            dataKey="id"

            editMode="cell"

            // Multi Selection

            selection={selectedRows}

            onSelectionChange={(e) => {

              setSelectedRows(e.value || []);

            }}

          >

            {/* <Column

              header="Status"

              className="min-w-32 border border-gray-300"

              body={(rowData) => (

                <Renderer permissions={[permissions.ppInfo.approved]}>

                  <UpdatePaymentPayableStatus

                    onOpen={() => {}}

                    label={

                      rowData.status.status === 0

                        ? "Pending"

                        : rowData.status.status === 1

                          ? "Approved"

                          : "Rejected"

                    }

                    details={{ id: rowData.id, status: rowData.status.status }}

                    onSuccess={() => getAll(filterPpInfoId, filterDealer?.value, filterCompany?.value, filterBank?.value, filterStatus, start, end, currentPage, rowsPerPage)}

                  />

                </Renderer>

              )}

              footer="Status"

              footerClassName="border-0 text-center"

            /> */}

            {/* Multi Select Checkbox */}

            <Column

              selectionMode="multiple"

              headerStyle={{

                width: "3rem",

              }}

              className="border border-gray-300"

              frozen={width > 768}

            />



            <Column

              header="Status"

              className="min-w-32 border border-gray-300"

              body={(rowData) => (

                <Renderer

                  permissions={[permissions.ppInfo.approved]}

                  status={getPaymentReceiveStatusLabel(rowData.status.status)}

                >

                  <UpdatePaymentPayableStatus

                    onOpen={() => {}}

                    label={getPaymentReceiveStatusLabel(rowData.status.status)}

                    details={{

                      id: rowData.id,

                      status: rowData.status.status,

                      authBy: rowData.authBy,

                    }}

                    onSuccess={() => getAll(filterPpInfoId, filterDealer?.value, filterCompany?.value, filterBank?.value, filterStatus, start, end, currentPage, rowsPerPage)}

                  />

                </Renderer>

              )}

              footer="Status"

              footerClassName="border-0 text-center"

            />

            {/* Frozen Columns start */}

            {/* <Column

              header='PPD'

              footer='PPD'

              body={rowExpansionTemplate}

              frozen={width > 768}

            /> */}

            <Column

              field="id"

              header="ID"

              sortable

              className="min-w-16 border border-gray-300" // Added border classes

              frozen={width > 768} // Mark the column as frozen

              footer="ID"

              footerClassName="border-0 text-center"

            />

            <Column

              field="voucherNo"

              header="Voucher No"

              sortable

              className="min-w-28 border border-gray-300"

              frozen={width > 768} // Mark the column as frozen

              footer="Voucher No"

              footerClassName="border-0 text-center"

            />

            <Column

              header="Image"

              className="min-w-20 border border-gray-300"

              footer="Image"

              footerClassName="border-0 text-center"

              body={(rowData) => {

                const image = rowData?.trImage;



                return image?.imageUrl ? (

                  <div className="flex items-center justify-center">

                    <a

                      href={image.imageUrl}

                      target="\_blank"

                      rel="noreferrer"

                      title="View Image"

                    >

                      <img

                        src={image.imageUrl}

                        alt={image?.image || "Payment Payable"}

                        className="h-12 w-12 rounded border border-gray-300 object-cover"

                      />

                    </a>

                  </div>

                ) : (

                  <div className="text-center text-xs text-gray-500">

                    No Image

                  </div>

                );

              }}

            />

            <Column

              field="company"

              header="Company"

              sortable

              className="min-w-28 border border-gray-300"

              //frozen={width > 768} // Mark the column as frozen

              footer="Company"

              footerClassName="border-0 text-center"

            />

            <Column

              field="dealer"

              header="Dealer"

              sortable

              className="min-w-28 border border-gray-300"

              footer="Dealer"

              footerClassName="border-0 text-center"

            />

            <Column

              field="amount"

              header="Amount"

              sortable

              className="min-w-20 border border-gray-300"

              footer="Amount"

              footerClassName="border-0 text-center"

            />

            {/* <Column

              field='paidDate'

              header='Paid Date'

              sortable

              className='min-w-40 border border-gray-300'

              body={(rowData) =>

                dayjs(rowData?.paidDate).format('MMMM D, YYYY')

              }

              footer='Paid Date'

              footerClassName='border-0 text-center'

            /> */}

            <Column

              field="paidDate"

              header="Paid Date"

              sortable

              className="min-w-40 border border-gray-300"

              body={(rowData) =>

                rowData?.paidDate && dayjs(rowData.paidDate).isValid()

                  ? dayjs(rowData.paidDate).format("MMMM D, YYYY")

                  : "N/A"

              }

              footer="Paid Date"

              footerClassName="border-0 text-center"

            />

            <Column

              field="paidType"

              header="Paid Type"

              sortable

              className="min-w-40 border border-gray-300"

              footer="Paid Type"

              footerClassName="border-0 text-center"

            />

            <Column

              field="bank"

              header="Payment Type"

              sortable

              className="min-w-40 border border-gray-300"

              footer="Payment Type"

              footerClassName="border-0 text-center"

            />

            <Column

              field="paymentMode"

              header="Payment Mode"

              sortable

              className="min-w-40 border border-gray-300"

              footer="Payment Mode"

              footerClassName="border-0 text-center"

            />

            <Column

              field="pFor"

              header="Payment For"

              sortable

              className="min-w-40 border border-gray-300"

              footer="Payment For"

              footerClassName="border-0 text-center"

            />

            <Column

              field="invoiceType"

              header="Invoice Type"

              sortable

              className="min-w-40 border border-gray-300"

              footer="Invoice Type"

              footerClassName="border-0 text-center"

            />

            <Column

              field="trxId"

              header="Transaction No"

              sortable

              className="min-w-40 border border-gray-300"

              body={(rowData) => rowData?.trxId || "N/A"}

              footer="Transaction No"

              footerClassName="border-0 text-center"

            />

            <Column

              field="ref"

              header="Ref"

              sortable

              className="min-w-40 border border-gray-300"

              body={(rowData) => rowData?.ref || "N/A"}

              footer="Ref"

              footerClassName="border-0 text-center"

            />

            <Column

              field="checkNo"

              header="Check No"

              sortable

              className="min-w-40 border border-gray-300"

              body={(rowData) => rowData?.checkNo || "N/A"}

              footer="Check No"

              footerClassName="border-0 text-center"

            />

            <Column

              field="checkDate"

              header="Check Date"

              sortable

              className="min-w-40 border border-gray-300"

              body={(rowData) =>

                rowData?.checkDate && dayjs(rowData.checkDate).isValid()

                  ? dayjs(rowData.checkDate).format("MMMM D, YYYY")

                  : "N/A"

              }

              footer="Check Date"

              footerClassName="border-0 text-center"

            />

            <Column

              field="note"

              header="Note"

              className="min-w-40 border border-gray-300"

              footer="Note"

              footerClassName="border-0 text-center"

            />

            <Column

              header="Auth By"

              className="min-w-40 border border-gray-300"

              body={(rowData) => (

                <div>

                  <span className="text-purple-700 dark:text-purple-400">

                    Cr: {rowData?.createdBy}

                  </span>

                  <br />

                  <span className="text-green-700 dark:text-green-400">

                    App: {rowData?.appBy}

                  </span>

                  <br />

                  <span className="text-blue-700 dark:text-blue-400">

                    Auth: {rowData?.authBy}

                  </span>

                </div>

              )}

              footer="Auth By"

              footerClassName="border-0 text-center"

            />

            {/* <Column

              header='Status'

              className='min-w-32 border border-gray-300'

              body={(rowData) => (

                <Renderer permissions={[permissions.ppInfo.approved]}>

                  <UpdatePaymentPayableStatus

                    onOpen={() => {}}

                    label={

                      rowData.status.status === 0

                        ? 'Pending'

                        : rowData.status.status === 1

                        ? 'Approved'

                        : 'Rejected'

                    }

                    details={{ id: rowData.id, status: rowData.status.status }}

                    onSuccess={() => getAll(filterPpInfoId, filterDealer?.value, filterCompany?.value, filterBank?.value, filterStatus, start, end, currentPage, rowsPerPage)}

                  />

                </Renderer>

              )}

              footer='Status'

              footerClassName='border-0 text-center'

            /> */}



            <Column

              header="Action"

              className="min-w-40"

              footer="Action"

              footerClassName="border-0 text-center"

              body={(row) => (

                <div className="flex justify-center space-x-2 rtl:space-x-reverse">

                  <Renderer permissions={[permissions.ppInfo.read]}>

                    <Link to={`/old-accounts/details-pp-info/${row?.action}`}>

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

                  <Renderer permissions={[permissions.ppInfo.update]}>

                    <Link to={`/old-accounts/update-pp-info/${row?.action}`}>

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

                  <Renderer permissions={[permissions.ppInfo.delete]}>

                    <DeletePaymentPayableDialog

                      id={row?.action}

                      onSuccess={() => getAll(filterPpInfoId, filterDealer?.value, filterCompany?.value, filterBank?.value, filterStatus, start, end, currentPage, rowsPerPage)}

                      name={""}

                    />

                  </Renderer>

                </div>

              )}

            />

          </DataTable>

        </Card>

      )}

    </div>

  );

};

export default PaymentPayableIndex;
