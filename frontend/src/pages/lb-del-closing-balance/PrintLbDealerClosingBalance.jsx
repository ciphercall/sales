import { useState, useEffect, useMemo } from "react";
import { toast } from "react-toastify";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import CompanyLedgerService from "@/services/CompanyLedgerService";

import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import dayjs from "dayjs";
import DealerClosingBalanceService from "@/services/DealerClosingBalanceService";

const PrintLbDealerClosingBalance = () => {
  // dealer ledger list
  const [searchParams] = useSearchParams();
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    dealerId: "",
    dealerType: "",
    zoneId: "",
    categoryId: "",
  });
  const [balanceView, setBalanceView] = useState("");

  useEffect(() => {
    const dealerId = searchParams.get("dealerId") || "";
    const dealerType = searchParams.get("dealerType") || "";
    const zoneId = searchParams.get("zoneId") || "";
    const categoryId = searchParams.get("categoryId") || "";
    const bv = searchParams.get("balanceView") || "";

    setFilters({
      dealerId,
      dealerType,
      zoneId,
      categoryId,
    });
    setBalanceView(bv);
  }, [searchParams]);

  useEffect(() => {
    const fetchDealerClosingBalance = async () => {
      setLoading(true);
      try {
        const service = new DealerClosingBalanceService();
        const data = await service.getLbDealerClosingBalanceReport(filters);
        setDealers(data);
      } catch (err) {
        toast.error("Error fetching dealer closing balance data.");
      } finally {
        setLoading(false);
      }
    };

    fetchDealerClosingBalance();
  }, [filters]);

  //
  const toNumber = (v) => {
    const n = Number(String(v ?? 0).replace(/,/g, ""));
    return Number.isFinite(n) ? n : 0;
  };

  const filteredDealers = useMemo(() => {
    if (!balanceView) return dealers;

    return (dealers || []).filter((d) => {
      const bal = toNumber(d.current_balance);

      if (balanceView === "zero") return bal === 0;
      if (balanceView === "positive") return bal > 0;
      if (balanceView === "negative") return bal < 0;

      return true;
    });
  }, [dealers, balanceView]);

  const handleFilterChange = (name, value) => {
    setFilters({
      ...filters,
      [name]: value,
    });
  };

  // const totalAmount = dealers
  //   .filter((dealer) => dealer.current_balance > 0)
  //   .reduce((sum, dealer) => sum + Number(dealer.current_balance), 0);

  // const dueTotalAmount = dealers
  //   .filter((dealer) => dealer.current_balance < 0)
  //   .reduce((sum, dealer) => sum + Math.abs(Number(dealer.current_balance)), 0);

  const totalAmount = filteredDealers
    .filter((dealer) => toNumber(dealer.current_balance) > 0)
    .reduce((sum, dealer) => sum + toNumber(dealer.current_balance), 0);

  const dueTotalAmount = filteredDealers
    .filter((dealer) => toNumber(dealer.current_balance) < 0)
    .reduce(
      (sum, dealer) => sum + Math.abs(toNumber(dealer.current_balance)),
      0,
    );

  const netTotalAmount = filteredDealers.reduce(
    (sum, dealer) => sum + toNumber(dealer.current_balance),
    0,
  );

  //
  const reportTitle = useMemo(() => {
    if (String(filters.categoryId) === "2") {
      return "Live Bird Dealer Closing Balance Report";
    }

    if (String(filters.categoryId) === "3") {
      return "Cull Bird Dealer Closing Balance Report";
    }

    return "Live & Cull Bird Dealer Closing Balance Report";
  }, [filters.categoryId]);

  return (
    // <div>
    <div className="print-black">
      {/* Inline CSS for Print-Specific Styles */}
      <style>
        {`
            @media print {
      body {
        color: black !important;
        background: white !important;
      }
      .print-black {
        color: black !important;
      }
      table, th, td {
        color: black !important;
        border-color: black !important;
      }

      /* ✅ KEEP HEADER FIXED ONCE ONLY */
      thead {
        display: table-header-group;
      }

      /* ✅ SHOW FOOTER ONCE (not repeated) */
      tfoot {
        display: table-row-group;
      }

      /* ✅ Prevent splitting of rows */
      tr, td, th {
        page-break-inside: avoid;
      }

      /* ✅ Prevent total rows from breaking */
      tfoot tr {
        page-break-inside: avoid;
        page-break-after: auto;
      }

      /* ✅ Hide buttons */
      .no-print {
        display: none !important;
      }
    }

  `}
      </style>

      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/lb-del-c-balances">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <br />
      {/* <h5 className="print-black text-center">
        Live Bird Dealer Closing Balance Report
      </h5> */}
      <h5 className="print-black text-center">{reportTitle}</h5>
      <br />
      <div>
        {loading ? (
          <p>Loading...</p>
        ) : (
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr>
                <th className="border border-gray-300 p-2">Dealer ID</th>
                <th className="border border-gray-300 p-2">Trade Name</th>
                <th className="border border-gray-300 p-2">Dealer Code</th>
                <th className="border border-gray-300 p-2">Dealer Type</th>
                <th className="border border-gray-300 p-2">Zone</th>
                <th className="border border-gray-300 p-2">Dealer Group</th>
                <th className="border border-gray-300 p-2">Current Balance</th>
                {/* <th className='border border-gray-300 p-2'>Chart of Head ID</th> */}
              </tr>
            </thead>
            <tbody>
              {/* {dealers.length > 0 ? (
                dealers.map((dealer) => ( */}
              {filteredDealers.length > 0 ? (
                filteredDealers.map((dealer) => (
                  <tr key={dealer.dealerId}>
                    <td className="border border-gray-300 p-2 text-center">
                      {dealer.dealerId}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {dealer.tradeName}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {dealer.dealerCode}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {dealer.dealerType}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {dealer.zoneName}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {dealer.dealerGroup}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {dealer.current_balance}
                    </td>
                    {/* <td className='border border-gray-300 p-2'>
                      {dealer.chartOfHeadId}
                    </td> */}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8">No dealers found</td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td
                  colSpan="6"
                  className="border border-gray-300 p-2 text-right font-bold"
                >
                  Total Amount
                </td>
                <td className="border border-gray-300 p-2 text-center font-bold">
                  {totalAmount.toFixed(2)}
                </td>
              </tr>
              <tr>
                <td
                  colSpan="6"
                  className="border border-gray-300 p-2 text-right font-bold"
                >
                  Total Due Amount
                </td>
                <td className="border border-gray-300 p-2 text-center font-bold text-red-600">
                  {dueTotalAmount.toFixed(2)}
                </td>
              </tr>
              <tr>
                <td
                  colSpan="6"
                  className="border border-gray-300 p-2 text-right font-bold"
                >
                  Net Total Amount
                </td>

                <td
                  className={`border border-gray-300 p-2 text-center font-bold ${
                    netTotalAmount < 0 ? "text-red-600" : "text-green-600"
                  }`}
                >
                  {netTotalAmount.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {/* Signature Section */}
      <div className="print-black mt-6 grid grid-cols-3 gap-6">
        <div>
          <Signature name="Prepared By" />
        </div>
        <div>
          <Signature name="Authorized By" />
        </div>
        <div>
          <Signature name="Approved By" />
        </div>
      </div>
    </div>
  );
};

export default PrintLbDealerClosingBalance;
