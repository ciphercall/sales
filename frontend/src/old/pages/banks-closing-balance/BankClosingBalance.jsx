import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import Select from "@/old/components/ui/Select.jsx";
import ReactSelect from "react-select";
import BankClosingBalanceService from "@/services/BankClosingBalanceService.js";
import CompanyService from "@/services/CompanyService.js";
import BankListService from "@/services/BankListService.js";
import Button from "@/old/components/ui/Button.jsx";
import { Link } from "react-router-dom";
// Redux...Auto Sidebar Collapsed
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";

const BankClosingBalance = () => {
  // Auto Sidebar Collapsed
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const accTypeOptions = [
    {
      label: "Cash",
      value: "Cash",
    },
    { label: "Savings Account", value: "Savings Account" },
    {
      label: "Current Account",
      value: "Current Account",
    },
    { label: "Loan Account", value: "Loan Account" },
  ];

  const [banklists, setBankLists] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [company, setCompany] = useState(null);
  const [bankOptions, setBankOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    shortName: "",
    companyId: "",
    bankaAccountType: "",
  });

  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();
      const bListData = await new BankListService().getBankList();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      const bls = bListData?.map((bl) => ({
        label: bl?.shortName,
        value: bl?.shortName,
      }));

      setCompanies(coms);
      setBankOptions(bls);
    } catch (err) {
      toast.error("Failed to load Companies!");
      console.error(err);
    }
  }

  useEffect(() => {
    getSupplements();
  }, []);

  useEffect(() => {
    const fetchBankClosingBalance = async () => {
      setLoading(true);
      try {
        const service = new BankClosingBalanceService();
        const data = await service.getBankClosingBalanceReport(filters);
        setBankLists(data);
      } catch (err) {
        toast.error("Error fetching bank closing balance data.");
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

  useEffect(() => {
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
    <div>
      <h5>Bank Closing Balance Report</h5>

      {/* Filters */}
      <div className="filter-section my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-3">
        <div className="z-10">
          <label className="form-label">Bank</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={bankOptions}
            value={
              bankOptions.find((d) => d.value === filters.shortName) || null
            }
            onChange={(option) =>
              handleFilterChange("shortName", option?.value ?? "")
            }
            isClearable={true}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Company</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={companies}
            value={companies.find((c) => c.value === filters.companyId) || null}
            onChange={(option) =>
              handleFilterChange("companyId", option?.value ?? "")
            }
            isClearable
          />
        </div>
        <div className="z-10">
          <label className="form-label">Account Type</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={accTypeOptions}
            value={
              accTypeOptions.find(
                (o) => o.value === filters.bankaAccountType,
              ) || null
            }
            onChange={(opt) =>
              handleFilterChange("bankaAccountType", opt?.value ?? "")
            }
            isClearable
            placeholder="Select Option"
          />
        </div>
      </div>
      <div className="my-2 flex justify-end">
        <Link
          to={`/_print/old-accounts/bank-c-balance-print?shortName=${filters.shortName || ""}&companyId=${filters.companyId || ""}&bankaAccountType=${filters.bankaAccountType || ""}`}
        >
          <Button
            text="Print Bank Closing Balance"
            icon="heroicons:printer"
            className="btn-sm bg-success-500"
            textColor="text-black"
          />
        </Link>
      </div>
      <br></br>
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
                <td colSpan="7">No Bank found</td>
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
  );
};

export default BankClosingBalance;
