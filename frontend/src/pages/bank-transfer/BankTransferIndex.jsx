import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  filterToolbarClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import WaveLoader from "@/components/ui/WaveLoader";
import { useState, useEffect, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import dayjs from "dayjs";
import Flatpickr from "react-flatpickr";
import { FiRotateCw } from "react-icons/fi";
import { toast } from "react-toastify";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import BankTransferInfoService from "@/services/BankTransferInfoService";
import { handleSidebarCollapsed } from "@/store/layout";
import { TransferActionCell, TransferStatusCell } from "./TransferControls";
import {
  transferColumns,
  transferSortFields,
  amount,
  money,
  status,
} from "./transferColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const service = new BankTransferInfoService();

export default function BankTransferIndex() {
  const dispatch = useDispatch();
  const [banktransfers, setBankTransfers] = useState([]);
  const [getLoading, setGetLoading] = useState(false);
  const [filterBtInfoId, setFilterBtInfoId] = useState("");
  const [filterTransferMode, setFilterTransferMode] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());
  const [printPreview, setPrintPreview] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState({});
  const formatDate = (value) => {
    const item = Array.isArray(value) ? value[0] : value;
    return item && dayjs(item).isValid()
      ? dayjs(item).format("YYYY-MM-DD")
      : "";
  };
  async function getAll(
    id = "",
    mode = "",
    state = "",
    from = null,
    to = null,
  ) {
    setGetLoading(true);
    try {
      const rows = await service.getAll(
        id,
        mode,
        state,
        formatDate(from),
        formatDate(to),
      );
      setBankTransfers(rows);
      setAppliedFilters({
        "BTR ID": id,
        "Transfer Mode": mode,
        Status: state,
        "Start Date": formatDate(from),
        "End Date": formatDate(to),
      });
    } catch {
      toast.error("Could not load bank transfers.");
    } finally {
      setGetLoading(false);
    }
  }
  const reload = () =>
    getAll(
      appliedFilters["BTR ID"],
      appliedFilters["Transfer Mode"],
      appliedFilters.Status,
      appliedFilters["Start Date"],
      appliedFilters["End Date"],
    );
  useEffect(() => {
    getAll("", "", "", null, dayjs());
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, []);
  const handleResetFilters = () => {
    setFilterBtInfoId("");
    setFilterTransferMode("");
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Bank Transfers"
        className="my-4 grid grid-cols-1 gap-x-4 gap-y-3 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <Textinput
          label="Bt Info Id"
          type="text"
          placeholder={"Bt Info Id"}
          value={filterBtInfoId}
          onChange={(e) => setFilterBtInfoId(e.target.value)}
        />
        <Select
          label="Transfer Mode"
          value={filterTransferMode}
          onChange={(e) => setFilterTransferMode(e.target.value)}
          options={[
            { label: "Cash", value: "Cash" },
            { label: "Online Banking", value: "Online Banking" },
            { label: "Online Transfer", value: "Online Transfer" },
            { label: "Mobile Banking", value: "Mobile Banking" },
            { label: "Pay Order", value: "Pay Order" },
            { label: "Check", value: "Check" },
            { label: "DD", value: "DD" },
            { label: "TT", value: "TT" },
          ]}
        />
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Approved", value: "approved" },
            { label: "Declined", value: "declined" },
            { label: "Pending", value: "pending" },
          ]}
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
        <div className={filterToolbarClass}>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
              isLoading={getLoading}
              disabled={getLoading}
              onClick={() =>
                getAll(
                  filterBtInfoId,
                  filterTransferMode,
                  filterStatus,
                  start,
                  end,
                )
              }
            >
              <Icon icon="heroicons:magnifying-glass" className="text-base" />
              Search
            </Button>
            <Button
              className={`btn-sm ${secondaryFilterButtonClass}`}
              onClick={handleResetFilters}
            >
              <FiRotateCw className="text-base" />
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Renderer permissions={[permissions.btInfo.print]}>
              <Button
                text={printPreview ? "Close Print" : "Print Bank Transfers"}
                icon={printPreview ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
                onClick={() => setPrintPreview((value) => !value)}
              />
            </Renderer>
            <Renderer permissions={[permissions.btInfo.create]}>
              <Link to="/bt-info-create">
                <Button
                  text={"Add Bank Transfer"}
                  icon={"heroicons:plus"}
                  className={`btn-sm ${createFilterButtonClass}`}
                />
              </Link>
            </Renderer>
          </div>
        </div>
      </SearchFilterCard>
      {printPreview ? (
        <Renderer permissions={[permissions.btInfo.print]}>
          <Suspense
            fallback={
              <div className="flex justify-center p-4">
                <WaveLoader label="Loading print preview" />
              </div>
            }
          >
            <TablePdfViewer
              title="Bank Transfers"
              filename="bank-transfers.pdf"
              data={banktransfers}
              columns={transferColumns}
              summarySections={[
                {
                  title: "Report",
                  inline: true,
                  fields: [
                    { label: "Transfers", value: banktransfers.length },
                    {
                      label: "Total Amount",
                      value: money(
                        banktransfers.reduce(
                          (sum, row) => sum + amount(row),
                          0,
                        ),
                      ),
                    },
                  ],
                },
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: Object.entries(appliedFilters)
                    .filter(([, value]) => value)
                    .map(([label, value]) => ({ label, value })),
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          loading={getLoading}
          title="Manage Bank Transfers"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={banktransfers} />}
        >
          <GroupedRecordsTable
            data={banktransfers}
            schema={transferColumns}
            sortFields={transferSortFields}
            totalValue={amount}
            totalKey="amount"
            formatMoney={money}
            readStatus={status}
            sortId="transfer-sort"
            statusCell={TransferStatusCell}
            actionCell={TransferActionCell}
            onReload={reload}
            emptyMessage="No bank transfers found."
          />
        </TableCard>
      )}
    </div>
  );
}
