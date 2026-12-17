import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { useSearchParams } from "react-router-dom";
import { AccountsLink as Link } from "@/components/accounts/AccountsNavigation";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import dayjs from "dayjs";
import BankClosingBalanceService from "@/services/BankClosingBalanceService";

const PrintBankClosingBalance = () => {
  // bank closing list
  const [searchParams] = useSearchParams();
  const [banklists, setBankLists] = useState([]);

  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    shortName: "",
    companyId: "",
    bankaAccountType: "",
  });

  useEffect(() => {
    const shortName = searchParams.get("shortName") || "";
    const companyId = searchParams.get("companyId") || "";
    const bankaAccountType = searchParams.get("bankaAccountType") || "";

    setFilters({
      shortName,
      companyId,
      bankaAccountType,
    });
  }, [searchParams]);

  useEffect(() => {
    const fetchBankClosingBalance = async () => {
      setLoading(true);
      try {
        const service = new BankClosingBalanceService();
        const data = await service.getBankClosingBalanceReport(filters);
        setBankLists(data);
      } catch (err) {
        toast.error("Error fetching dealer closing balance data.");
      } finally {
        setLoading(false);
      }
    };

    fetchBankClosingBalance();
  }, [filters]);

  const handleFilterChange = (name, value) => {
    setFilters({
      ...filters,
      [name]: value,
    });
  };

  const totalAmount = banklists
    .filter((bankList) => bankList.current_balance > 0)
    .reduce((sum, bankList) => sum + Number(bankList.current_balance), 0);

  const dueTotalAmount = banklists
    .filter((bankList) => bankList.current_balance < 0)
    .reduce(
      (sum, bankList) => sum + Math.abs(Number(bankList.current_balance)),
      0,
    );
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
        <Link to="/bank-c-balances">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <br />
      <h5 className="print-black text-center">Bank Closing Balance Report</h5>
      <br />
      <div>
        {loading ? (
          <p>Loading...</p>
        ) : (
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr>
                <th className="border border-gray-300 p-2">Bank ID</th>
                <th className="border border-gray-300 p-2">Bank</th>
                <th className="border border-gray-300 p-2">Company</th>
                <th className="border border-gray-300 p-2">Acc Number</th>
                <th className="border border-gray-300 p-2">Acc Type</th>
                <th className="border border-gray-300 p-2">Current Balance</th>
                {/* <th className='border border-gray-300 p-2'>Chart of Head ID</th> */}
              </tr>
            </thead>
            <tbody>
              {banklists.length > 0 ? (
                banklists.map((bankList) => (
                  <tr key={bankList.bankListId}>
                    <td className="border border-gray-300 p-2 text-center">
                      {bankList.bankListId}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {bankList.shortName}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {bankList.companyNameEn}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {bankList.accountNo}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {bankList.bankaAccountType}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {bankList.current_balance}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7">No dealers found</td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <td
                  colSpan="5"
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
                  colSpan="5"
                  className="border border-gray-300 p-2 text-right font-bold"
                >
                  Total Due Amount
                </td>
                <td className="border border-gray-300 p-2 text-center font-bold text-red-600">
                  {dueTotalAmount.toFixed(2)}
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

export default PrintBankClosingBalance;
