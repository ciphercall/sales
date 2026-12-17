import WaveLoader from "@/components/ui/WaveLoader";
import { useState, useEffect, lazy, Suspense } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  filterToolbarClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import Select from "@/components/ui/Select";
import Flatpickr from "react-flatpickr";
import ReactSelect from "@/components/ui/LayeredSelect";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import dayjs from "dayjs";
import ExpendDesertReportService from "@/services/ExpendDesertReportService";
import CompanyService from "@/services/CompanyService";
import DealerService from "@/services/DealerService";
import BankListService from "@/services/BankListService";
import PaymentTypeService from "@/services/PaymentTypeService";
import { FiRotateCw } from "react-icons/fi";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { toast } from "react-toastify";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import ReportView from "./ExpenditureReportView";
import {
  reportColumns,
  reportSortFields,
  amount,
  money,
} from "@/components/reports/financialReportColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

const ExpendDesertReport = () => {
  const [prinfos, setPaymentReceiveInfos] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [banks, setBanks] = useState([]);
  const [paymentfors, setPaymentFors] = useState([]);

  const [filterCompany, setFilterCompany] = useState(null);
  const [filterRecType, setFilterRecType] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterPaymentFor, setFilterPaymentFor] = useState(null);
  const [filterBank, setFilterBank] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());
  const [getLoading, setGetLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const dispatch = useDispatch();
  const [appliedArgs, setAppliedArgs] = useState([]);
  const [appliedFilters, setAppliedFilters] = useState({});
  const [printPreview, setPrintPreview] = useState(false);

  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, []);

  const getSupplements = async () => {
    try {
      const comData = await new CompanyService().getAll();
      const dealData = await new DealerService().getDealList();
      const bankData = await new BankListService().getBankList();
      const payData = await new PaymentTypeService().getAll();

      setCompanies(comData.map((c) => ({ label: c.nameEn, value: c.id })));
      setDealers(
        dealData.map((d) => ({
          label: `${d.tradeName} (${d.dealerCode})`,
          value: d.id,
        })),
      );
      setBanks(bankData.map((b) => ({ label: b.bankName, value: b.id })));
      setPaymentFors(payData.map((p) => ({ label: p.name, value: p.id })));
    } catch (err) {
      console.log(err);
    }
  };

  const getAll = async (
    dealerId,
    recType,
    companyId,
    paymentFor,
    paymentType,
    status,
    start,
    end,
  ) => {
    setGetLoading(true);
    try {
      const startFormatted = start ? dayjs(start).format("YYYY-MM-DD") : "";
      const endFormatted = end ? dayjs(end).format("YYYY-MM-DD") : "";

      const res = await new ExpendDesertReportService().getAll(
        companyId,
        recType,
        dealerId,
        paymentFor,
        paymentType,
        status,
        startFormatted,
        endFormatted,
      );

      setPaymentReceiveInfos(res || []);
      setAppliedArgs([
        dealerId,
        recType,
        companyId,
        paymentFor,
        paymentType,
        status,
        startFormatted,
        endFormatted,
      ]);
      setAppliedFilters({
        Company: companies.find((item) => item.value === companyId)?.label,
        "Receive Type": { 1: "Dealer", 2: "Employee", 3: "Vendor" }[recType],
        Dealer: dealers.find((item) => item.value === dealerId)?.label,
        "Payment For": paymentfors.find((item) => item.value === paymentFor)
          ?.label,
        Bank: banks.find((item) => item.value === paymentType)?.label,
        Status: { 0: "Pending", 1: "Approved", 2: "Rejected" }[status],
        "Start Date": startFormatted,
        "End Date": endFormatted,
      });
      setPrintPreview(false);
      setHasSearched(true);
    } catch (err) {
      toast.error("Could not load expenditure report.");
    } finally {
      setGetLoading(false);
    }
  };

  const handleResetFilters = () => {
    setFilterCompany(null);
    setFilterRecType("");
    setFilterDealer(null);
    setFilterPaymentFor(null);
    setFilterBank(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());
    setPaymentReceiveInfos([]);
    setHasSearched(false);
    setPrintPreview(false);
    setAppliedArgs([]);
    setAppliedFilters({});
  };

  return (
    <div>
      <SearchFilterCard
        title="Search Expenditure Report"
        className="my-4 grid grid-cols-1 gap-x-4 gap-y-3 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="z-30">
          <label className="form-label">Company</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={companies}
            value={filterCompany}
            onChange={setFilterCompany}
            isClearable
          />
        </div>
        <Select
          label="RecType"
          value={filterRecType}
          onChange={(e) => setFilterRecType(e.target.value)}
          options={[
            { label: "Dealer", value: 1 },
            { label: "Employee", value: 2 },
            { label: "Vendor", value: 3 },
          ]}
          isClearable={true}
        />
        <div className="z-10">
          <label className="form-label">Dealer</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={dealers}
            value={filterDealer}
            onChange={setFilterDealer}
            isClearable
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
            isClearable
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
            isClearable
          />
        </div>
        <Select
          label="Status"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Pending", value: 0 },
            { label: "Approved", value: 1 },
            { label: "Rejected", value: 2 },
          ]}
          isClearable={true}
        />
        <div>
          <label className="form-label">Start date</label>
          <Flatpickr
            value={start}
            className="form-control py-2"
            onChange={(date) => setStart(date[0])}
            options={{ dateFormat: "d/m/Y" }}
          />
        </div>
        <div>
          <label className="form-label">End date</label>
          <Flatpickr
            value={end}
            className="form-control py-2"
            onChange={(date) => setEnd(date[0])}
            options={{ dateFormat: "d/m/Y" }}
          />
        </div>
        <div className={filterToolbarClass}>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
              isLoading={getLoading}
              disabled={getLoading}
              onClick={() => {
                const isAnyFilterSelected =
                  filterDealer?.value ||
                  filterRecType !== "" ||
                  filterCompany?.value ||
                  filterPaymentFor?.value ||
                  filterBank?.value ||
                  filterStatus !== "" ||
                  start;

                if (!isAnyFilterSelected) {
                  alert("Please select at least one filter before searching.");
                  return;
                }

                getAll(
                  filterDealer?.value,
                  filterRecType,
                  filterCompany?.value,
                  filterPaymentFor?.value,
                  filterBank?.value,
                  filterStatus,
                  start,
                  end,
                );
              }}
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
          <div className="flex flex-wrap items-center justify-end gap-4">
            <Renderer permissions={[permissions.expendDesertReport.print]}>
              <Button
                text={printPreview ? "Close Print" : "Print Report"}
                icon={printPreview ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
                disabled={!hasSearched || getLoading || !prinfos.length}
                onClick={() => setPrintPreview((value) => !value)}
              />
            </Renderer>
          </div>
        </div>
      </SearchFilterCard>
      {(hasSearched || getLoading) &&
        (printPreview ? (
          <Renderer permissions={[permissions.expendDesertReport.print]}>
            <Suspense
              fallback={
                <div className="flex justify-center p-4">
                  <WaveLoader label="Loading print preview" />
                </div>
              }
            >
              <TablePdfViewer
                title="Expenditure Report"
                filename="expenditure-report.pdf"
                data={prinfos}
                columns={reportColumns}
                summarySections={[
                  {
                    title: "Report",
                    inline: true,
                    fields: [
                      { label: "Records", value: prinfos.length },
                      {
                        label: "Total Amount",
                        value: money(
                          prinfos.reduce((sum, row) => sum + amount(row), 0),
                        ),
                      },
                    ],
                  },
                  {
                    title: "Applied Filters",
                    inline: true,
                    fields: Object.entries(appliedFilters)
                      .filter(([, value]) => value != null && value !== "")
                      .map(([label, value]) => ({ label, value })),
                  },
                ]}
              />
            </Suspense>
          </Renderer>
        ) : (
          <TableCard
            loading={getLoading}
            title="Expenditure Report"
            compactHeaderActions
            onReload={() => getAll(...appliedArgs)}
            headerActions={<ExportCSV data={prinfos} />}
          >
            <GroupedRecordsTable
              data={prinfos}
              schema={reportColumns}
              sortFields={reportSortFields}
              totalValue={amount}
              totalKey="amount"
              formatMoney={money}
              sortId="expenditure-report-sort"
              showStatus={false}
              actionCell={ReportView}
              emptyMessage="No expenditure records found."
            />
          </TableCard>
        ))}
    </div>
  );
};
export default ExpendDesertReport;
