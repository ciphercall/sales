import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import React, { useState, useEffect } from "react";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import Button from "@/components/ui/Button";
import DealerLedgerService from "@/services/DealerLedgerService";
import AccountLedgerNameService from "@/services/AccountLedgerNameService";
import { Link } from "react-router-dom";
const TYPE_OPTIONS = [
  { value: 7, label: "Wastage" },
  { value: 8, label: "Others" },
];
const WsDealerLedgerIndex = () => {
  const [ledgerData, setLedgerData] = useState({
    previousBalance: 0,
    reportData: [],
  });
  const [heads, setHeads] = useState([]);
  const [head, setHead] = useState(null);
  const [fromDate, setStart] = useState(null);
  const [toDate, setEnd] = useState(dayjs());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [typeOpt, setTypeOpt] = useState(TYPE_OPTIONS[0]);
  const dispatch = useDispatch();

  const formattedFromDate = fromDate?.length
    ? dayjs(fromDate[0]).format("YYYY-MM-DD")
    : "";
  const formattedToDate =
    toDate && dayjs(Array.isArray(toDate) ? toDate[0] : toDate).isValid()
      ? dayjs(Array.isArray(toDate) ? toDate[0] : toDate).format("YYYY-MM-DD")
      : "";

  async function getSupplements(selectedType = 7) {
    try {
      const ledgerService = new AccountLedgerNameService();
      const headData =
        Number(selectedType) === 8
          ? await ledgerService.getOthersDLedgerNames()
          : await ledgerService.getWsDLedgerNames();
      const ahds = (headData || []).map((ahd) => ({
        label: ahd?.name,
        value: ahd?.id,
        // Support common ledger API shapes without hardcoding any company.
        companyId:
          ahd?.companyId ?? ahd?.company_id ?? ahd?.company?.id ?? null,
      }));
      setHeads(ahds);
    } catch (err) {
      toast.error("Failed to load ChartOfHeads!");
      console.error(err);
    }
  }

  async function getData(selectedHeadId, selectedFromDate, selectedToDate) {
    if (!selectedHeadId) {
      toast.error("Please select Chart Of Head!");
      return;
    }
    if (!selectedFromDate || !selectedToDate) {
      toast.error("Please select From Date and To Date!");
      return;
    }
    if (dayjs(selectedToDate).isBefore(dayjs(selectedFromDate))) {
      toast.error("To Date cannot be earlier than From Date!");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload = {
        chartOfHeadId: selectedHeadId,
        fromDate: selectedFromDate,
        toDate: selectedToDate,
        categoryId: Number(typeOpt?.value ?? 7),
      };
      const data = await new DealerLedgerService().wsDealerLedgerReport(
        payload,
      );
      setLedgerData(data);
    } catch (err) {
      setError("Failed to load ledger data. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  // Load dealer/ledger heads according to selected Type.
  useEffect(() => {
    let active = true;
    setHeads([]);
    setHead(null);
    setLedgerData({ previousBalance: 0, reportData: [] });
    setError(null);

    const loadHeads = async () => {
      try {
        const ledgerService = new AccountLedgerNameService();
        const headData =
          Number(typeOpt?.value) === 8
            ? await ledgerService.getOthersDLedgerNames()
            : await ledgerService.getWsDLedgerNames();
        if (!active) return;
        const list = Array.isArray(headData)
          ? headData
          : Array.isArray(headData?.data)
            ? headData.data
            : [];
        setHeads(
          list.map((ahd) => ({
            label: ahd?.name,
            value: ahd?.id,
            companyId:
              ahd?.companyId ?? ahd?.company_id ?? ahd?.company?.id ?? null,
          })),
        );
      } catch (err) {
        if (active) {
          toast.error("Failed to load ChartOfHeads!");
          console.error(err);
        }
      }
    };
    loadHeads();
    return () => {
      active = false;
    };
  }, [typeOpt?.value]);

  return (
    <div>
      <h5>Ws Dealer Ledger</h5>
      <SearchFilterCard className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div>
          <label>Type</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            value={typeOpt}
            options={TYPE_OPTIONS}
            onChange={setTypeOpt}
            placeholder="Select Type"
            isClearable={false}
          />
        </div>
        <div>
          <label>Select Chart Of Head</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            value={head}
            options={heads}
            onChange={setHead}
            placeholder="Select Dealer Ledger"
            isDisabled={!typeOpt}
          />
        </div>
        <div>
          <label>From Date</label>
          <Flatpickr
            value={fromDate}
            className="form-control py-2"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div>
          <label>To Date</label>
          <Flatpickr
            value={toDate}
            className="form-control py-2"
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div className="flex items-end">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={loading}
            onClick={() =>
              getData(head?.value, formattedFromDate, formattedToDate)
            }
          >
            Load Data
          </Button>
        </div>
      </SearchFilterCard>
      {/*  */}
      <div className="my-2 flex justify-end">
        <Link
          onClick={(e) => {
            if (!head?.value || !formattedFromDate || !formattedToDate) {
              e.preventDefault();
              toast.error("Select ledger and valid dates first.");
            }
          }}
          to={`/_print/ws-del-ledger-print?selectedHeadId=${
            head?.value || ""
          }&fromDate=${formattedFromDate}&toDate=${formattedToDate}&categoryId=${typeOpt?.value ?? 7}&type=feed`}
        >
          <Button
            text="Print Dealer Ledger"
            icon="heroicons:printer"
            className={`btn-sm ${secondaryFilterButtonClass}`}
            textColor="text-black"
          />
        </Link>
      </div>

      {/*  */}
      {error && <p className="text-red-500">{error}</p>}
      <h6>Previous Balance: {ledgerData.previousBalance}</h6>
      <br />
      <div>
        {ledgerData.reportData.length > 0 ? (
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr className="">
                <th className="border border-gray-300 p-2">SN</th>
                <th className="border border-gray-300 p-2">ID</th>
                <th className="border border-gray-300 p-2">Company</th>
                <th className="border border-gray-300 p-2">D/B Name</th>
                <th className="border border-gray-300 p-2">Voucher No</th>
                <th className="border border-gray-300 p-2">Voucher Type</th>
                <th className="border border-gray-300 p-2">Voucher Date</th>
                <th className="border border-gray-300 p-2">Debit</th>
                <th className="border border-gray-300 p-2">Credit</th>
                <th className="border border-gray-300 p-2">Balance</th>
                <th className="border border-gray-300 p-2">Note</th>
                {/* <th className='border border-gray-300 p-2'>Status</th> */}
              </tr>
            </thead>
            <tbody>
              {(() => {
                let runningBalance = Number(ledgerData.previousBalance);
                let totalDebit = 0;
                let totalCredit = 0;

                const isDarkMode =
                  document.documentElement.classList.contains("dark");

                const rows = [];

                // Add BF row at the top
                rows.push(
                  <tr
                    key="bf-initial"
                    // className={`font-bold text-black${
                    //   isDarkMode
                    //     ? "text-black bg-gray-700"
                    //     : "text-black bg-blue-100"
                    // }`}
                  >
                    <td
                      className="border border-gray-300 p-2 text-center"
                      colSpan="7"
                    >
                      BF
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      0
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      0
                    </td>
                    <td className="border border-gray-300 p-2 text-center text-blue-600">
                      {runningBalance.toLocaleString()}
                    </td>
                    <td colSpan="2" className="border border-gray-300 p-2"></td>
                  </tr>,
                );

                // Process each transaction row
                ledgerData.reportData.forEach((item, index) => {
                  const debit = Number(item.debit) || 0;
                  const credit = Number(item.credit) || 0;

                  // Update running balance
                  runningBalance += debit - credit;

                  // Accumulate totals
                  totalDebit += debit;
                  totalCredit += credit;

                  rows.push(
                    <tr key={item.id}>
                      <td className="border border-gray-300 p-2 text-center">
                        {index + 1}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.chartOfHeadId}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.nameEn}
                      </td>
                      {/* <td className='border border-gray-300 p-2'>
                        {item.name}
                      </td> */}
                      <td className="border border-gray-300 p-2 text-center">
                        <span className="text-md text-center font-bold">
                          {item.name}
                        </span>{" "}
                        <br />
                        {item.salesOrderDetails &&
                        item.salesOrderDetails.length > 0 ? (
                          item.salesOrderDetails.map((detail, idx) => {
                            const qty = Number(detail.displayQty ?? 0);
                            const price = Number(detail.salePrice ?? 0);
                            const line = (qty * price).toLocaleString();

                            return (
                              <div key={idx} className="text-sm">
                                {detail.productName} - {qty} × {price} = {line}
                              </div>
                            );
                          })
                        ) : (
                          <span className="text-sm text-gray-500">null</span>
                        )}
                      </td>
                      <td className="border border-gray-300 p-2 text-center text-blue-600">
                        {item.voucherNo}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.voucherType}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.voucherDate}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {debit}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {credit}
                      </td>
                      <td className="border border-gray-300 p-2 text-center text-blue-600">
                        {runningBalance.toLocaleString()}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.note}
                      </td>
                      {/* <td className="border border-gray-300 p-2">{item.status}</td> */}
                    </tr>,
                  );
                });

                // Add Total row at the bottom
                rows.push(
                  <tr
                    key="total"
                    className={`font-bold text-black${
                      isDarkMode ? "bg-gray-800 text-gray-300" : "bg-gray-200"
                    }`}
                  >
                    <td
                      colSpan="7"
                      className="border border-gray-300 p-2 text-right"
                    >
                      Total
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {totalDebit}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {totalCredit}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {runningBalance}
                    </td>
                    <td colSpan="2" className="border border-gray-300 p-2"></td>
                  </tr>,
                );

                return rows;
              })()}
            </tbody>
          </table>
        ) : (
          <p>No data available.</p>
        )}
      </div>
    </div>
  );
};

export default WsDealerLedgerIndex;
