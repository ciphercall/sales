import React, { useState, useMemo, useEffect } from "react";
import Card from "@/old/components/ui/Card.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import CompanyService from "@/services/CompanyService.js";
import JournalEntryService from "@/services/JournalEntryService.js";
import { toast } from "react-toastify";
import AccountSubGroupService from "@/services/AccountSubGroupService.js";
import AccountLedgerNameService from "@/services/AccountLedgerNameService.js";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/old/components/ui/Button.jsx";
// specific components
import DeleteJournalEntryDialog from "@/old/components/encaps/journal-entries/DeleteJournalEntryDialog.jsx";
import UpdateJournalEntryStatus from "@/old/components/encaps/journal-entries/UpdateJournalEntryStatus.jsx";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
//react prime table
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { FaEdit, FaEye } from "react-icons/fa";
import { InputText } from "primereact/inputtext";
import useWidth from "@/old/hooks/useWidth.js";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL.js";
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
import Loading from "@/old/components/Loading.jsx";
import Tooltip from "@/old/components/ui/Tooltip.jsx";
import Select from "@/old/components/ui/Select.jsx";
import { FiRotateCw } from "react-icons/fi";

const JournalEntryIndex = () => {
  const { width } = useWidth();

  // payment receive info list
  const [entries, setEntries] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [expandedRows, setExpandedRows] = useState(null);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  console.log("entries", entries);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  //AccountLedgerName
  const [debitHeads, setDebitHeads] = useState([]);
  const [creditHeads, setCreditHeads] = useState([]);
  //AccountSubGroup
  const [debitSubGroups, setDebitSubGroups] = useState([]);
  const [creditSubGroups, setCreditSubGroups] = useState([]);

  const [details, setDetails] = useState(null);

  // Async function to fetch sales return details
  async function getOne(id) {
    try {
      const data = await new JournalEntryService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  async function getAll(
    filterJrEntryId,
    filterCompany,
    filterDebitHead,
    filterCreditHead,
    filterStatus,
    start,
    end,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new JournalEntryService().getAll(
        filterJrEntryId,
        filterCompany,
        filterDebitHead,
        filterCreditHead,
        filterStatus,
        start,
        end,
      );
      setEntries(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();
      const headData = await new AccountLedgerNameService().getAll();
      const subGroupData = await new AccountSubGroupService().getAll();
      const cHeadData = await new AccountLedgerNameService().getAll();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      const ahds = headData?.map((ahd) => ({
        label: ahd?.name,
        value: ahd?.id,
      }));

      const chds = cHeadData?.map((chd) => ({
        label: chd?.name,
        value: chd?.id,
      }));

      const subgrus = subGroupData?.map((asg) => ({
        label: asg?.name,
        value: asg?.id,
      }));
      setCompanies(coms);
      setDebitHeads(ahds);
      setCreditHeads(ahds);
      setDebitSubGroups(subgrus);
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
      entries?.map((jre) => ({
        ...jre,
        company: jre?.company?.nameEn || "N/A",
        debitHead: jre?.debitHead?.name,
        debitSubGroup: jre?.debitSubGroup?.name,
        creditHead: jre?.creditHead?.name,
        creditSubGroup: jre?.creditSubGroup?.name,
        sector: jre?.sector?.name || "-",
        action: jre?.id,
        status: {
          id: jre?.id,
          status: jre?.status,
        },
      })),
    [entries],
  );

  console.log("data", data);

  //Filtering state
  const [filterJrEntryId, setFilterJrEntryId] = useState("");
  const [filterCompany, setFilterCompany] = useState(null);
  const [filterDebitHead, setFilterDebitHead] = useState(null);
  const [filterCreditHead, setFilterCreditHead] = useState(null);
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

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterJrEntryId("");
    setFilterCompany(null);
    setFilterDebitHead(null);
    setFilterCreditHead(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 25,
      page: 0,
      totalRecords: 0,
    });
  };
  return (
    <div>
      <h4>Search Journal Entry</h4>
      <div className="running-filter-border my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-4">
        <Textinput
          label="Journal No"
          type="text"
          placeholder={"Journal No"}
          value={filterJrEntryId}
          onChange={(e) => setFilterJrEntryId(e.target.value)}
        />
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
          <label className="form-label">Debit Head</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={debitHeads}
            value={filterDebitHead}
            onChange={setFilterDebitHead}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Credit Head</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={creditHeads}
            value={filterCreditHead}
            onChange={setFilterCreditHead}
          />
        </div>
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Pending", value: 0 },
            { label: "Approved", value: 1 },
            { label: "Rejected", value: 2 },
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
        <div></div>
        {/* <div></div> */}
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-purple-600 to-blue-500 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-bl focus:outline-none focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800"
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterJrEntryId,
                filterCompany?.value,
                filterDebitHead?.value,
                filterCreditHead?.value,
                filterStatus,
                start,
                end,
              )
            }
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
        <Renderer permissions={[permissions.jEntry.print]}>
          <Link
            to={new QSURL("/_print/old-accounts/j-entry-print")
              .append("filterJrEntryId", filterJrEntryId)
              .append("filterCompany", filterCompany?.value)
              .append("filterDebitHead", filterDebitHead?.value)
              .append("filterCreditHead", filterCreditHead?.value)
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
        <Renderer permissions={[permissions.jEntry.create]}>
          <Link to="/old-accounts/j-entries-create">
            <Button
              text={"Add Journal Entry"}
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
          <ExportCSV data={entries} />
          <DataTable
            value={data}
            showGridlines
            stripedRows
            size="small"
            tableStyle={{ minWidth: "50rem" }}
            paginator
            rows={25}
            className={`custom-table text-sm`}
            rowsPerPageOptions={[25, 50, 75, 100]}
            scrollable // Enable scrollable for non-frozen columns
            dataKey="id"
            editMode="cell"
          >
            <Column
              header="Status"
              className="min-w-32 border border-gray-300"
              body={(rowData) => (
                <Renderer permissions={[permissions.jEntry.approved]}>
                  <UpdateJournalEntryStatus
                    onOpen={() => {}}
                    label={
                      rowData.status.status == 0
                        ? "Pending"
                        : rowData.status.status == 1
                          ? "Approved"
                          : "Rejected"
                    }
                    details={{ id: rowData.id, status: rowData.status.status }}
                    onSuccess={getAll}
                  />
                </Renderer>
              )}
              footer="Status"
              footerClassName="border-0 text-center"
            />
            <Column
              header="JED"
              className="min-w-10 border border-gray-300"
              body={(row) => (
                <Renderer permissions={[permissions.jEntry.read]}>
                  <Link to={`/old-accounts/details-jr-entries/${row?.action}`}>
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
              )}
              footer="JED"
              footerClassName="border-0 text-center"
            />
            {/* Frozen Columns start */}
            <Column
              field="id"
              header="ID"
              sortable
              className="min-w-16 border border-gray-300" // Added border classes
              footer="ID"
              frozen={width > 768} // Mark the column as frozen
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
            {/* <Column
              field="company"
              header="Company"
              sortable
              className="min-w-28 border border-gray-300"
              // frozen={width > 768} // Mark the column as frozen
              footer="Company"
              footerClassName="border-0 text-center"
            /> */}
            <Column
              header="Company & Sector"
              sortable
              className="min-w-52 border border-gray-300"
              body={(rowData) => (
                <div>
                  <span>C: {rowData?.company || "N/A"}</span>
                  <br />
                  <span>S: {rowData?.sector || "-"}</span>
                </div>
              )}
              footer="Company & Sector"
              footerClassName="border-0 text-center"
            />
            <Column
              field="debitSubGroup"
              header="Debit SubGroup"
              sortable
              className="min-w-40 border border-gray-300"
              footer="Debit SubGroup"
              footerClassName="border-0 text-center"
            />
            <Column
              field="debitHead"
              header="Debit Ledger"
              sortable
              className="min-w-40 border border-gray-300"
              footer="Debit Ledger"
              footerClassName="border-0 text-center"
            />
            <Column
              field="creditSubGroup"
              header="Credit SubGroup"
              sortable
              className="min-w-40 border border-gray-300"
              footer="Credit SubGroup"
              footerClassName="border-0 text-center"
            />
            <Column
              field="creditHead"
              header="Credit Ledger"
              sortable
              className="min-w-40 border border-gray-300"
              footer="Credit Ledger"
              footerClassName="border-0 text-center"
            />
            <Column
              field="debit"
              header="Amount"
              sortable
              className="min-w-28 border border-gray-300"
              footer="Amount"
              footerClassName="border-0 text-center"
            />
            {/* <Column
              field="credit"
              header="Credit"
              sortable
              className="min-w-20 border border-gray-300"
              footer="Credit"
              footerClassName="border-0 text-center"
            /> */}
            <Column
              field="voucherDate"
              header="Voucher Date"
              sortable
              className="min-w-40 border border-gray-300"
              body={(rowData) =>
                rowData?.voucherDate && dayjs(rowData.voucherDate).isValid()
                  ? dayjs(rowData.voucherDate).format("MMMM D, YYYY")
                  : "N/A"
              }
              footer="Voucher Date"
              footerClassName="border-0 text-center"
            />
            {/* <Column
              field="approvedDate"
              header="Approve Date"
              sortable
              className="min-w-40 border border-gray-300"
              body={(rowData) =>
                rowData?.approvedDate && dayjs(rowData.approvedDate).isValid()
                  ? dayjs(rowData.approvedDate).format("MMMM D, YYYY")
                  : "N/A"
              }
              footer="Approve Date"
              footerClassName="border-0 text-center"
            /> */}
            <Column
              header="Tr No & Ref"
              sortable
              className="min-w-40 border border-gray-300"
              body={(rowData) => (
                <div>
                  <span>Transaction: {rowData?.trxId || "N/A"}</span>
                  <br />
                  <span>Reference: {rowData?.ref || "N/A"}</span>
                </div>
              )}
              footer="Tr No & Ref"
              footerClassName="border-0 text-center"
            />
            {/* <Column
              field='trxId'
              header='Transaction No'
              sortable
              className='min-w-40 border border-gray-300'
              body={(rowData) => rowData?.trxId || 'N/A'}
              footer='Transaction No'
              footerClassName='border-0 text-center'
            /> */}
            {/* <Column
              field='ref'
              header='Ref'
              sortable
              className='min-w-40 border border-gray-300'
              body={(rowData) => rowData?.ref || 'N/A'}
              footer='Ref'
              footerClassName='border-0 text-center'
            /> */}
            <Column
              header="Check No & Date"
              className="min-w-40 border border-gray-300 font-semibold"
              body={(rowData) => (
                <div>
                  <span>Check No: {rowData?.checkNo || "N/A"}</span>
                  <br />
                  <span>
                    Check D:{" "}
                    {rowData?.checkDate && dayjs(rowData.checkDate).isValid()
                      ? dayjs(rowData.checkDate).format("MMMM D, YYYY")
                      : "N/A"}
                  </span>
                </div>
              )}
              footer="Check No & Date"
              footerClassName="border-0 text-center"
            />

            {/* <Column
              field='checkNo'
              header='Check No'
              sortable
              className='min-w-40 border border-gray-300'
              body={(rowData) => rowData?.checkNo || 'N/A'}
              footer='Check No'
              footerClassName='border-0 text-center'
            />
            <Column
              field='checkDate'
              header='Check Date'
              sortable
              className='min-w-40 border border-gray-300'
              body={(rowData) =>
                rowData?.checkDate && dayjs(rowData.checkDate).isValid()
                  ? dayjs(rowData.checkDate).format('MMMM D, YYYY')
                  : 'N/A'
              }
              footer='Check Date'
              footerClassName='border-0 text-center'
            /> */}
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
                    C: {rowData?.createdBy}
                  </span>
                  <br />
                  <span className="text-green-700 dark:text-green-400">
                    A: {rowData?.appBy}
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
                <Renderer permissions={[permissions.jEntry.approved]}>
                  <UpdateJournalEntryStatus
                    onOpen={() => {}}
                    label={
                      rowData.status.status == 0
                        ? 'Pending'
                        : rowData.status.status == 1
                        ? 'Approved'
                        : 'Rejected'
                    }
                    details={{ id: rowData.id, status: rowData.status.status }}
                    onSuccess={getAll}
                  />
                </Renderer>
              )}
              footer='Status'
              footerClassName='border-0 text-center'
            /> */}

            <Column
              header="Action"
              className="min-w-28"
              footer="Action"
              footerClassName="border-0 text-center"
              body={(row) => (
                <div className="flex justify-center space-x-2 rtl:space-x-reverse">
                  {/* <Renderer permissions={[permissions.jEntry.read]}>
                    <Link to={`/old-accounts/details-jr-entries/${row?.action}`}>
                      <Tooltip
                        content='View'
                        className='max-w-5xl'
                        placement='top'
                        arrow
                        animation='shift-away'
                        theme='success'
                      >
                        <button
                          type='button'
                          className={`action-btn bg-success-600 text-white p-0.5`}
                        >
                          <FaEye color='white' size={15} />
                        </button>
                      </Tooltip>
                    </Link>
                  </Renderer> */}
                  <Renderer permissions={[permissions.jEntry.update]}>
                    <Link to={`/old-accounts/update-jr-entries/${row?.action}`}>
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
                  <Renderer permissions={[permissions.jEntry.delete]}>
                    <DeleteJournalEntryDialog
                      id={row?.action}
                      onSuccess={getAll}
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
export default JournalEntryIndex;
