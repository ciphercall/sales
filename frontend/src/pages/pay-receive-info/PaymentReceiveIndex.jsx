import "./PaymentReceiveText.css";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  filterActionsClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import WaveLoader from "@/components/ui/WaveLoader";
import { useState, useMemo, useEffect, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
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
import PaymentReceiveInfoService from "@/services/PaymentReceiveInfoService";
import TrImageService from "@/services/TrImageService";
import CompanyService from "@/services/CompanyService";
import DealerService from "@/services/DealerService";
import BankListService from "@/services/BankListService";
import PaymentTypeService from "@/services/PaymentTypeService";
import { handleSidebarCollapsed } from "@/store/layout";
import { paymentModeMapping } from "@/util/data";
import { PaymentActionCell, PaymentStatusCell } from "./PaymentReceiveControls";
import {
  paymentReceiveColumns,
  paymentSortFields,
  amount,
  money,
  statusLabel,
} from "./paymentReceiveColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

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
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [totalRows, setTotalRows] = useState(0);

  //Total
  const [selectedTotalAmount, setSelectedTotalAmount] = useState(0);
  const handleStatusChange = (e) => {
    setStatus(e.target.value); // Set status from event target value
  };

  const handleMultiStatusUpdate = async () => {
    if (status === "" || selectedIds.length === 0) {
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
      await paymentReceiveInfoService.updateMultiStatus(payload);
      toast.success("Statuses updated successfully");
      setSelectedIds([]); // Clear selected rows in UI
      setSelectedTotalAmount(0);
      setStatus(""); // Reset status input
      await reload(); // Refresh the applied filters after the update
      setLoading(false);
    } catch (error) {
      toast.error("Error updating statuses: " + error.message);
      setLoading(false);
    }
  };
  // payment receive info list
  const [prinfos, setPaymentReceiveInfos] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [appliedArgs, setAppliedArgs] = useState([
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    dayjs().format("YYYY-MM-DD"),
  ]);
  const [printRows, setPrintRows] = useState(null);
  const [printLoading, setPrintLoading] = useState(false);
  const reload = () => getAll(...appliedArgs, currentPage, rowsPerPage);
  const loadPage = (page, rows) => getAll(...appliedArgs, page, rows);
  function openPrint() {
    setPrintRows(printRows ? null : []);
  }

  const dispatch = useDispatch();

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
      end = end
        ? dayjs(end).format("YYYY-MM-DD")
        : dayjs().format("YYYY-MM-DD");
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
      setCurrentPage(page);
      setRowsPerPage(limit);
      setSelectedIds([]);
      setSelectedTotalAmount(0);
      setAppliedArgs([
        filterPrInfoId || "",
        filterDealer || "",
        filterCompany || "",
        filterPaymentFor || "",
        filterBank || "",
        filterAmount || "",
        filterStatus ?? "",
        start,
        end,
      ]);
      setPrintRows(null);
      setTotalRows(data.total); // Set total rows for pagination
    } catch (err) {
      toast.error("Could not load payment receives.");
    }
    setGetLoading(false);
  }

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
  const [end, setEnd] = useState(dayjs().format("YYYY-MM-DD"));

  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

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
    setEnd(dayjs().format("YYYY-MM-DD"));

    // Reset pagination and fetch all data
    getAll(
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      dayjs().format("YYYY-MM-DD"),
      1,
      rowsPerPage,
    );
  };
  return (
    <div className="payment-receive-page">
      <SearchFilterCard
        title="Search Payment Receive Info"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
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
        <div></div>
        <div className={`mt-2 flex flex-wrap items-center justify-between gap-3 md:col-span-5 ${filterActionsClass}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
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
            <Renderer permissions={[permissions.prInfo.print]}>
              <Button
                text={printRows ? "Close Print" : "Print Payment Receives"}
                icon={printRows ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printRows ? closePrintButtonClass : secondaryFilterButtonClass}`}
                isLoading={printLoading}
                disabled={printLoading || getLoading}
                onClick={openPrint}
              />
            </Renderer>
            <Renderer permissions={[permissions.prInfo.create]}>
              <Link to="/pr-info-create">
                <Button
                  text={"Add Payment Receive"}
                  icon={"heroicons:plus"}
                  className={`btn-sm ${createFilterButtonClass}`}
                />
              </Link>
            </Renderer>
          </div>
        </div>
      </SearchFilterCard>
      {printRows ? (
        <Renderer permissions={[permissions.prInfo.print]}>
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
                currentData: prinfos,
                fetchPage: (page, limit) =>
                  new PaymentReceiveInfoService().getAll(
                    ...appliedArgs,
                    page,
                    limit,
                  ),
              }}
              title="Payment Receives"
              filename="payment-receives.pdf"
              data={printRows}
              columns={paymentReceiveColumns.filter(
                (column) => column.key !== "image",
              )}
              summaryForData={(partRows) => [
                {
                  title: "Selected Records",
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
          title="Manage Payment Receive"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={prinfos} />}
        >
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-3 pb-3">
              <span className="text-sm font-semibold">
                Selected: {selectedIds.length} · Total Amount:{" "}
                {money(selectedTotalAmount)}
              </span>
              <Renderer permissions={[permissions.prInfo.approved]}>
                {(canAuthorize || canFinalApprove) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={status}
                      onChange={handleStatusChange}
                      options={statusOptions}
                      placeholder="Select Status"
                    />
                    <Button
                      text={loading ? "Updating..." : "Update Selected Status"}
                      onClick={handleMultiStatusUpdate}
                      className="btn-sm bg-teal-700 text-white"
                      disabled={loading}
                    />
                  </div>
                )}
              </Renderer>
            </div>
          )}
          <GroupedRecordsTable
            data={data}
            schema={paymentReceiveColumns}
            sortFields={paymentSortFields}
            totalValue={amount}
            totalKey="amount"
            formatMoney={money}
            readStatus={statusLabel}
            sortId="payment-receive-sort"
            statusCell={PaymentStatusCell}
            actionCell={PaymentActionCell}
            onReload={reload}
            emptyMessage="No payment receives found."
            totalLabel="Total (this page)"
            pagination={{
              first: (currentPage - 1) * rowsPerPage,
              rows: rowsPerPage,
              page: currentPage - 1,
              totalRecords: totalRows,
            }}
            onPageChange={loadPage}
            selectedIds={selectedIds}
            onSelectionChange={(ids) => {
              setSelectedIds(ids);
              setSelectedTotalAmount(
                data
                  .filter((row) => ids.includes(row.id))
                  .reduce((sum, row) => sum + amount(row), 0),
              );
            }}
          />
        </TableCard>
      )}
    </div>
  );
};
export default PaymentReceiveIndex;
