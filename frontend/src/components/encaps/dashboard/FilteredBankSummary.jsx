import React, { useEffect, useState } from "react";
import ReactSelect from "react-select";
import AccountDashboardService from "@/services/AccountDashboardService";
import PaymentTypeService from "@/services/PaymentTypeService";

const FilteredBankSummary = () => {
  const [paymentForOptions, setPaymentForOptions] = useState([]);
  const [selectedPaymentFor, setSelectedPaymentFor] = useState(null);
  const [summaryData, setSummaryData] = useState([]);
  const [paymentfor, setPaymentFor] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
  });

  const dashboardService = new AccountDashboardService();

  const fetchSummary = async (paymentforname = "", page = 1) => {
    try {
      const params = {
        paymentforname: paymentforname || undefined,
        page,
      };
      const res = await dashboardService.getFilteredCollectionSummary(params);

      // ✅ Laravel response is wrapped in { data: { data: [...], current_page, last_page } }
      setSummaryData(res.data);
      setPagination({
        current_page: res.current_page,
        last_page: res.last_page,
      });
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handlePageChange = (page) => {
    fetchSummary(selectedPaymentFor?.label || "", page);
  };

  const fetchInitialOptions = async () => {
    await fetchSummary();
  };

  useEffect(() => {
    fetchInitialOptions();
  }, []);

  useEffect(() => {
    const uniqueCategories = [
      ...new Set(summaryData.map((item) => item.category)),
    ];
    setPaymentForOptions(uniqueCategories);
  }, [summaryData]);

  const getSupp = async () => {
    try {
      const list = await new PaymentTypeService().getAll();
      const payData = list?.map((pay) => ({
        value: pay?.id,
        label: pay?.name,
      }));
      setPaymentFor(payData);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    getSupp();
  }, []);

  const handleSelectChange = (selectedOption) => {
    setSelectedPaymentFor(selectedOption);
    fetchSummary(selectedOption?.label || "", 1);
  };
  const totalAmount = summaryData.reduce(
    (sum, item) => sum + Number(item.totalamount),
    0,
  );

  return (
    <div className="p-4">
      <h2 className="mb-4 text-xl font-bold">Bank Summary</h2>

      <div className="mb-4">
        <label className="mr-2">Select Payment For:</label>
        <ReactSelect
          className="react-select z-[9999]"
          classNamePrefix="select"
          options={paymentfor}
          value={selectedPaymentFor}
          onChange={handleSelectChange}
          isClearable
          placeholder="Choose a PaymentFor"
          menuPortalTarget={document.body} // renders dropdown outside scroll area
          styles={{
            menuPortal: (base) => ({ ...base, zIndex: 9999 }),
          }}
        />
      </div>
      <div className="max-h-[400px] overflow-y-auto rounded border">
        <table className="w-full border-collapse border text-sm">
          <thead className="sticky top-0 z-10 bg-blue-500">
            <tr>
              <th className="border p-2">Company</th>
              <th className="border p-2">Category</th>
              <th className="border p-2">Bank</th>
              <th className="border p-2">Amount</th>
            </tr>
          </thead>
          <tbody>
            {summaryData.length === 0 ? (
              <tr>
                <td colSpan="4" className="p-4 text-center">
                  No data available.
                </td>
              </tr>
            ) : (
              <>
                {summaryData.map((item, idx) => (
                  <tr key={idx}>
                    <td className="border p-2 text-center">
                      {item.companyname}
                    </td>
                    <td className="border p-2 text-center">{item.category}</td>
                    <td className="border p-2 text-center">{item.bankname}</td>
                    <td className="border p-2 text-center">
                      {Number(item.totalamount).toLocaleString()}
                    </td>
                  </tr>
                ))}

                {/* ✅ Total Row */}
                <tr className="font-semibold">
                  <td className="border p-2 text-right" colSpan="3">
                    Total
                  </td>
                  <td className="border p-2 text-center">
                    {totalAmount.toLocaleString()}
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {/* Previous Button */}
        <button
          onClick={() => handlePageChange(pagination.current_page - 1)}
          disabled={pagination.current_page === 1}
          className={`rounded border px-2 py-1 text-sm ${
            pagination.current_page === 1
              ? "cursor-not-allowed bg-gray-300 text-gray-500"
              : "bg-white hover:bg-blue-100"
          }`}
        >
          Prev
        </button>

        {/* Page Numbers (max 5 buttons) */}
        {Array.from({ length: pagination.last_page }, (_, i) => i + 1)
          .filter((page) => {
            const current = pagination.current_page;
            if (pagination.last_page <= 5) return true;
            return (
              page === 1 ||
              page === pagination.last_page ||
              Math.abs(current - page) <= 1
            );
          })
          .map((page, idx, arr) => {
            const isCurrent = pagination.current_page === page;
            const prevPage = arr[idx - 1];
            const showDots = prevPage && page - prevPage > 1;

            return (
              <React.Fragment key={page}>
                {showDots && <span className="px-1">...</span>}
                <button
                  onClick={() => handlePageChange(page)}
                  className={`rounded border px-2 py-1 text-sm ${
                    isCurrent
                      ? "bg-blue-600 text-white"
                      : "bg-white hover:bg-blue-100"
                  }`}
                >
                  {page}
                </button>
              </React.Fragment>
            );
          })}

        {/* Next Button */}
        <button
          onClick={() => handlePageChange(pagination.current_page + 1)}
          disabled={pagination.current_page === pagination.last_page}
          className={`rounded border px-2 py-1 text-sm ${
            pagination.current_page === pagination.last_page
              ? "cursor-not-allowed bg-gray-300 text-gray-500"
              : "bg-white hover:bg-blue-100"
          }`}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default FilteredBankSummary;
