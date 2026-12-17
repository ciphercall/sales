import "@/pages/pay-receive-info/PaymentReceiveText.css";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  filterActionsClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import WaveLoader from "@/components/ui/WaveLoader";
import { useState, useEffect, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import ReactSelect from "@/components/ui/LayeredSelect";
import Flatpickr from "react-flatpickr";
import { FiRotateCw } from "react-icons/fi";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import JournalEntryService from "@/services/JournalEntryService";
import CompanyService from "@/services/CompanyService";
import AccountLedgerNameService from "@/services/AccountLedgerNameService";
import { handleSidebarCollapsed } from "@/store/layout";
import { JournalActionCell, JournalStatusCell } from "./JournalEntryControls";
import {
  journalColumns,
  journalSortFields,
  amount,
  money,
  statusLabel,
} from "./journalColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const service = new JournalEntryService();
const formatDate = (value) => {
  const item = Array.isArray(value) ? value[0] : value;
  return item && dayjs(item).isValid() ? dayjs(item).format("YYYY-MM-DD") : "";
};
export default function JournalEntryIndex() {
  const dispatch = useDispatch();
  const [entries, setEntries] = useState([]);
  const [getLoading, setGetLoading] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [debitHeads, setDebitHeads] = useState([]),
    [creditHeads, setCreditHeads] = useState([]);
  const [filterJrEntryId, setFilterJrEntryId] = useState("");
  const [filterCompany, setFilterCompany] = useState(null),
    [filterDebitHead, setFilterDebitHead] = useState(null),
    [filterCreditHead, setFilterCreditHead] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null),
    [end, setEnd] = useState(dayjs().toDate());
  const [appliedArgs, setAppliedArgs] = useState([
    "",
    "",
    "",
    "",
    "",
    "",
    dayjs().format("YYYY-MM-DD"),
  ]);
  const [printPreview, setPrintPreview] = useState(false);
  async function getAll(
    id = "",
    company = "",
    debit = "",
    credit = "",
    status = "",
    from = null,
    to = dayjs().toDate(),
  ) {
    setGetLoading(true);
    try {
      const args = [
        id,
        company,
        debit,
        credit,
        status,
        formatDate(from),
        formatDate(to),
      ];
      setEntries(await service.getAll(...args));
      setAppliedArgs(args);
      setPrintPreview(false);
    } catch {
      toast.error("Could not load journal entries.");
    } finally {
      setGetLoading(false);
    }
  }
  const reload = () => getAll(...appliedArgs);
  useEffect(() => {
    getAll();
    Promise.all([
      new CompanyService().getAll(),
      new AccountLedgerNameService().getAll(),
    ])
      .then(([companies, heads]) => {
        setCompanies(
          companies.map((item) => ({ label: item.nameEn, value: item.id })),
        );
        const options = heads.map((item) => ({
          label: item.name,
          value: item.id,
        }));
        setDebitHeads(options);
        setCreditHeads(options);
      })
      .catch(() => toast.error("Could not load journal filters."));
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, []);
  const handleResetFilters = () => {
    setFilterJrEntryId("");
    setFilterCompany(null);
    setFilterDebitHead(null);
    setFilterCreditHead(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs().toDate());
    getAll();
  };
  const filterLabels = [
    "Journal No",
    "Company",
    "Debit Head",
    "Credit Head",
    "Status",
    "Start Date",
    "End Date",
  ];
  const appliedFields = appliedArgs
    .map((value, index) => ({
      label: filterLabels[index],
      value:
        index === 1
          ? companies.find((item) => item.value === value)?.label || value
          : index === 2 || index === 3
            ? debitHeads.find((item) => item.value === value)?.label || value
            : index === 4 && value !== ""
              ? statusLabel({ status: value })
              : value,
    }))
    .filter((field) => field.value != null && field.value !== "");
  return (
    <div className="payment-receive-page">
      <SearchFilterCard
        title="Search Journal Entry"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4"
      >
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
          className=""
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
        <div className={`mt-2 flex flex-wrap items-center justify-between gap-3 md:col-span-4 ${filterActionsClass}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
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
              className={`btn-sm ${secondaryFilterButtonClass}`}
              onClick={handleResetFilters}
            >
              <FiRotateCw className="text-base" />
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-4">
            <Renderer permissions={[permissions.jEntry.print]}>
              <Button
                text={printPreview ? "Close Print" : "Print Journal Entries"}
                icon={printPreview ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
                disabled={getLoading}
                onClick={() => setPrintPreview((value) => !value)}
              />
            </Renderer>
            <Renderer permissions={[permissions.jEntry.create]}>
              <Link to="/j-entries-create">
                <Button
                  text={"Add Journal Entry"}
                  icon={"heroicons:plus"}
                  className={`btn-sm ${createFilterButtonClass}`}
                />
              </Link>
            </Renderer>
          </div>
        </div>
      </SearchFilterCard>
      {printPreview ? (
        <Renderer permissions={[permissions.jEntry.print]}>
          <Suspense
            fallback={
              <div className="flex justify-center p-4">
                <WaveLoader label="Loading print preview" />
              </div>
            }
          >
            <TablePdfViewer
              title="Journal Entries"
              filename="journal-entries.pdf"
              data={entries}
              columns={journalColumns}
              summarySections={[
                {
                  title: "Report",
                  inline: true,
                  fields: [
                    { label: "Records", value: entries.length },
                    {
                      label: "Total Amount",
                      value: money(
                        entries.reduce((sum, row) => sum + amount(row), 0),
                      ),
                    },
                  ],
                },
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: appliedFields,
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          loading={getLoading}
          title="Manage Journal Entries"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={entries} />}
        >
          <GroupedRecordsTable
            data={entries}
            schema={journalColumns}
            sortFields={journalSortFields}
            totalValue={amount}
            totalKey="debit"
            formatMoney={money}
            readStatus={statusLabel}
            sortId="journal-entry-sort"
            statusCell={JournalStatusCell}
            actionCell={JournalActionCell}
            onReload={reload}
            emptyMessage="No journal entries found."
          />
        </TableCard>
      )}
    </div>
  );
}
