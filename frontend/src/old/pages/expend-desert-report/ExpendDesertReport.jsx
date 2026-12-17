import React, { useState, useEffect } from "react";
import Card from "@/old/components/ui/Card.jsx";
import Button from "@/old/components/ui/Button.jsx";
import Select from "@/old/components/ui/Select.jsx";
import Flatpickr from "react-flatpickr";
import ReactSelect from "react-select";
import Loading from "@/old/components/Loading.jsx";
import { useSelector, useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout.js";
import dayjs from "dayjs";
import ExpendDesertReportService from "@/services/ExpendDesertReportService.js";
import CompanyService from "@/services/CompanyService.js";
import DealerService from "@/services/DealerService.js";
import BankListService from "@/services/BankListService.js";
import PaymentTypeService from "@/services/PaymentTypeService.js";
import { FiRotateCw } from "react-icons/fi";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";
import { Link } from "react-router-dom";
import QSURL from "@/services/QSURL.js";

const ExpendDesertReport = () => {
  const [expendDeserts, setExpendDesertInfos] = useState([]);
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
  const { darkMode } = useSelector((state) => state.layout);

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

      console.log("Received data:", res);
      setExpendDesertInfos(res || []);
    } catch (err) {
      console.error("API fetch failed:", err);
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
    setExpendDesertInfos([]);
    setHasSearched(false);
  };

  return (
    <div className="p-4">
      <h4 className="mb-4 text-lg font-bold">Search Expenditure Report</h4>

      <div className="my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-4">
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
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-purple-600 to-blue-500 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-bl focus:outline-none focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800"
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
              setHasSearched(true);
            }}
          >
            Search
          </Button>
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
        <Renderer permissions={[permissions.expendDesertReport.print]}>
          <Link
            to={new QSURL("/_print/old-accounts/expend-desert-report-print")
              .append("filterDealer", filterDealer?.value)
              .append("filterRecType", filterRecType)
              .append("filterCompany", filterCompany?.value)
              .append("filterPaymentFor", filterPaymentFor?.value)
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
      </div>

      {getLoading && <Loading />}

      {hasSearched && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border text-sm">
            <thead>
              <tr>
                <th className="border p-2">ID</th>
                <th className="border p-2">Voucher No</th>
                <th className="border p-2">Company</th>
                <th className="border p-2">Payment For</th>
                <th className="border p-2">Chart Head Name</th>
                <th className="border p-2">Rec Date</th>
                <th className="border p-2">Bank</th>
                <th className="border p-2">Amount</th>
                <th className="border p-2">Transaction</th>
                <th className="border p-2">Check Info</th>
                <th className="border p-2">Note</th>
              </tr>
            </thead>
            <tbody>
              {expendDeserts.length === 0 ? (
                <tr>
                  <td colSpan="11" className="p-4 text-center">
                    No data found
                  </td>
                </tr>
              ) : (
                expendDeserts.map((item) => (
                  <tr key={item.id} className="text-center">
                    <td className="border p-2">{item.id}</td>
                    <td className="border p-2">{item.voucherNo}</td>
                    <td className="border p-2">{item.companyname}</td>
                    <td className="border p-2">{item.paymentforname}</td>
                    <td className="border p-2">{item.chartofheadname}</td>
                    <td className="border p-2">
                      {dayjs(item.recDate).format("DD/MM/YYYY")}
                    </td>
                    <td className="border p-2">{item.bankname}</td>
                    <td className="border p-2">{item.amount}</td>
                    <td className="border p-2">
                      <div>
                        <strong>TRX ID:</strong> {item.trxId || "-"}
                      </div>
                      <div>
                        <strong>Ref:</strong> {item.ref || "-"}
                      </div>
                    </td>
                    <td className="border p-2">
                      <div>
                        <strong>Ch No:</strong> {item.checkNo || "-"}
                      </div>
                      <div>
                        <strong>Ch D:</strong> {item.checkDate || "-"}
                      </div>
                    </td>
                    <td className="border p-2">{item.note}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ExpendDesertReport;
