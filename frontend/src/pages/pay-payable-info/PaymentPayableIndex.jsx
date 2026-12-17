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
import { useState, useMemo, useEffect, useRef, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import ReactSelect from "@/components/ui/LayeredSelect";
import { FiRotateCw } from "react-icons/fi";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import PaymentPayableInfoService from "@/services/PaymentPayableInfoService";
import TrImageService from "@/services/TrImageService";
import CompanyService from "@/services/CompanyService";
import BankListService from "@/services/BankListService";
import { handleSidebarCollapsed } from "@/store/layout";
import { PayableActionCell, PayableStatusCell } from "./PaymentPayableControls";
import {
  payableColumns,
  payableSortFields,
  amount,
  money,
  statusLabel,
} from "./payableColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const multiStatusOptions = [
  { label: "Authorized", value: 3 },
  { label: "Approved", value: 1 },
  { label: "Rejected", value: 2 },
];

export default function PaymentPayableIndex() {
  const dispatch = useDispatch();
  const requestSequence = useRef(0);
  const [ppinfos, setPaymentPayableInfos] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [totalRows, setTotalRows] = useState(0);
  const [selectedRows, setSelectedRows] = useState([]);
  const selectedIds = useMemo(
    () => selectedRows.map((row) => row.id),
    [selectedRows],
  );
  const selectedTotalAmount = selectedRows.reduce(
    (sum, row) => sum + amount(row),
    0,
  );
  const [multiStatus, setMultiStatus] = useState("");
  const [multiStatusLoading, setMultiStatusLoading] = useState(false);
  const [getLoading, setGetLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [companies, setCompanies] = useState([]),
    [dealers, setDealers] = useState([]),
    [banks, setBanks] = useState([]);
  const [filterPpInfoId, setFilterPpInfoId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null),
    [filterCompany, setFilterCompany] = useState(null),
    [filterBank, setFilterBank] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null),
    [end, setEnd] = useState(dayjs().format("YYYY-MM-DD"));
  const [appliedArgs, setAppliedArgs] = useState(["", "", "", "", "", "", ""]);
  const [printRows, setPrintRows] = useState(null),
    [printLoading, setPrintLoading] = useState(false);
  const reload = () => getAll(...appliedArgs, currentPage, rowsPerPage);
  const loadPage = (page, rows) => getAll(...appliedArgs, page, rows);
  function openPrint() {
    setPrintRows(printRows ? null : []);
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
      const startDate =
        start && dayjs(start).isValid()
          ? dayjs(start).format("YYYY-MM-DD")
          : "";
      const endDate =
        end && dayjs(end).isValid() ? dayjs(end).format("YYYY-MM-DD") : "";
      const apiRequest = new PaymentPayableInfoService().getAll(
        filterPpInfoId,
        filterDealer,
        filterCompany,
        filterBank,
        filterStatus,
        startDate,
        endDate,
        page,
        limit,
      );
      const timeoutRequest = new Promise((_, reject) => {
        timeoutId = setTimeout(
          () =>
            reject(
              new Error(
                "Payment Payable API timed out after 25 seconds. Check backend query and Network response time.",
              ),
            ),
          25000,
        );
      });
      const result = await Promise.race([apiRequest, timeoutRequest]);
      if (requestId !== requestSequence.current) return;
      const rows = Array.isArray(result?.mergedData) ? result.mergedData : [];
      setPaymentPayableInfos(rows);
      setCurrentPage(page);
      setRowsPerPage(limit);
      setSelectedRows([]);
      setPrintRows(null);
      setAppliedArgs([
        filterPpInfoId || "",
        filterDealer || "",
        filterCompany || "",
        filterBank || "",
        filterStatus ?? "",
        startDate,
        endDate,
      ]);

      setTotalRows(Number(result?.total ?? 0));
      // Main table does not wait for the transaction image API.
      const paymentIds = rows.map((item) => item?.id).filter(Boolean);
      if (paymentIds.length) {
        new TrImageService()
          .getByTransactionIds("Payment Payable", paymentIds)
          .then((images) => {
            if (requestId !== requestSequence.current || !Array.isArray(images))
              return;
            const imageMap = images.reduce((acc, image) => {
              const trId = String(image?.trId ?? "");
              if (trId && !acc[trId]) acc[trId] = image;
              return acc;
            }, {});
            setPaymentPayableInfos((previous) =>
              previous.map((item) => ({
                ...item,
                trImage: imageMap[String(item?.id)] ?? item?.trImage ?? null,
              })),
            );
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
      setFetchError(
        err?.response?.data?.message ||
          err?.message ||
          "Could not load Payment Payable data.",
      );
    } finally {
      clearTimeout(timeoutId);
      if (requestId === requestSequence.current) setGetLoading(false);
    }
  }
  async function getSupplements() {
    try {
      const [comData, vendorLedgerData, bankData] = await Promise.all([
        new CompanyService().getAll(),
        new PaymentPayableInfoService().getVendorLedgers(),
        new BankListService().getBankList(),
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
      setCompanies(coms);
      setDealers(deals);
      setBanks(bans);
    } catch (err) {
      console.log(err);
    }
  }
  useEffect(() => {
    getAll();
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => {
      requestSequence.current += 1;
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);
  const handleResetFilters = () => {
    setFilterPpInfoId("");
    setFilterDealer(null);
    setFilterCompany(null);
    setFilterBank(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs().format("YYYY-MM-DD"));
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
      const service = new PaymentPayableInfoService();
      const response = await service.updateMultiStatus(payload);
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
      await reload();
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
    <div className="payment-receive-page">
      <SearchFilterCard
        title="Search Payment Payable Info"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-7"
      >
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
          className=""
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
        <div className={`mt-2 flex flex-wrap items-center justify-between gap-3 md:col-span-7 ${filterActionsClass}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
              isLoading={getLoading}
              disabled={getLoading}
              onClick={() => {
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
              className={`btn-sm ${secondaryFilterButtonClass}`}
              onClick={handleResetFilters}
            >
              <FiRotateCw className="text-base" />
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-4">
            <Renderer permissions={[permissions.ppInfo.print]}>
              <Button
                text={printRows ? "Close Print" : "Print Payment Payables"}
                icon={printRows ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printRows ? closePrintButtonClass : secondaryFilterButtonClass}`}
                disabled={getLoading || printLoading}
                isLoading={printLoading}
                onClick={openPrint}
              />
            </Renderer>
            <Renderer permissions={[permissions.ppInfo.create]}>
              <Link to="/pp-info-create">
                <Button
                  text={"Add Payment Payable"}
                  icon={"heroicons:plus"}
                  className={`btn-sm ${createFilterButtonClass}`}
                />
              </Link>
            </Renderer>
          </div>
        </div>
      </SearchFilterCard>
      {fetchError && (
        <div
          role="alert"
          className="my-3 rounded border border-red-400 bg-red-50 p-3 text-red-700"
        >
          <p className="font-semibold">
            Payment Payable data could not be loaded.
          </p>
          <p className="text-sm">{fetchError}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-2 rounded bg-red-600 px-3 py-1 text-sm text-white"
          >
            Retry
          </button>
        </div>
      )}
      {printRows ? (
        <Renderer permissions={[permissions.ppInfo.print]}>
          <Suspense
            fallback={
              <div className="flex justify-center p-4">
                <WaveLoader label="Loading print preview" />
              </div>
            }
          >
            <TablePdfViewer
              onCancel={() => setPrintRows(null)}
              dataSource={{
                total: totalRows,
                pageSize: rowsPerPage,
                currentData: ppinfos,
                fetchPage: (page, limit) =>
                  new PaymentPayableInfoService().getAll(
                    ...appliedArgs,
                    page,
                    limit,
                  ),
              }}
              title="Payment Payables"
              filename="payment-payables.pdf"
              data={printRows}
              columns={payableColumns.filter(
                (column) => column.key !== "image",
              )}
              summaryForData={(partRows) => [
                {
                  title: "Selected Part Totals",
                  inline: true,
                  fields: [
                    { label: "Records", value: partRows.length },
                    {
                      label: "Total Amount",
                      value: money(
                        partRows.reduce((sum, row) => sum + amount(row), 0),
                      ),
                    },
                  ],
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          loading={getLoading}
          title="Manage Payment Payable"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={ppinfos} />}
        >
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-3 pb-3">
              <span className="text-sm font-semibold">
                Selected: {selectedIds.length} · Total Amount:{" "}
                {money(selectedTotalAmount)}
              </span>
              <Renderer permissions={[permissions.ppInfo.approved]}>
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    label="Multi Select Status"
                    value={multiStatus}
                    onChange={(event) => setMultiStatus(event.target.value)}
                    options={multiStatusOptions}
                  />
                  <Button
                    text={
                      multiStatusLoading
                        ? "Updating..."
                        : "Update Selected Status"
                    }
                    onClick={handleMultiStatusUpdate}
                    disabled={multiStatusLoading}
                    className="btn-sm bg-teal-700 text-white"
                  />
                </div>
              </Renderer>
            </div>
          )}
          <GroupedRecordsTable
            data={ppinfos}
            schema={payableColumns}
            sortFields={payableSortFields}
            totalValue={amount}
            totalKey="amount"
            formatMoney={money}
            readStatus={statusLabel}
            sortId="payment-payable-sort"
            statusCell={PayableStatusCell}
            actionCell={PayableActionCell}
            onReload={reload}
            emptyMessage="No payment payables found."
            totalLabel="Total (this page)"
            pagination={{
              first: (currentPage - 1) * rowsPerPage,
              rows: rowsPerPage,
              page: currentPage - 1,
              totalRecords: totalRows,
            }}
            onPageChange={loadPage}
            selectedIds={selectedIds}
            onSelectionChange={(ids) =>
              setSelectedRows(ppinfos.filter((row) => ids.includes(row.id)))
            }
          />
        </TableCard>
      )}
    </div>
  );
}
