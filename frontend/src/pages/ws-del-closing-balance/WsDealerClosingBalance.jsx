import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import Select from "@/components/ui/Select";
import ReactSelect from "react-select";
import DealerClosingBalanceService from "@/services/DealerClosingBalanceService";
import ZoneService from "@/services/ZoneService";
import Button from "@/components/ui/Button";
import { Link } from "react-router-dom";

const WsDealerClosingBalance = () => {
  const [dealers, setDealers] = useState([]);
  const [zones, setZones] = useState([]);
  const [zone, setZone] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    dealerType: "",
    zoneId: "",
  });

  async function getSupplements() {
    try {
      const zoneData = await new ZoneService().getAll();
      const zns = zoneData?.map((zno) => ({
        label: zno?.zoneName,
        value: zno?.id,
      }));
      setZones(zns);
    } catch (err) {
      toast.error("Failed to load Zones!");
      console.error(err);
    }
  }

  useEffect(() => {
    getSupplements();
  }, []);

  useEffect(() => {
    const fetchDealerClosingBalance = async () => {
      setLoading(true);
      try {
        const service = new DealerClosingBalanceService();
        const data = await service.getWsDealerClosingBalanceReport(filters);
        setDealers(data);
      } catch (err) {
        toast.error("Error fetching dealer closing balance data.");
      } finally {
        setLoading(false);
      }
    };

    fetchDealerClosingBalance();
  }, [filters]);

  const handleFilterChange = (name, value) => {
    setFilters({
      ...filters,
      [name]: value,
    });
  };

  const totalAmount = dealers
    .filter((dealer) => dealer.current_balance > 0)
    .reduce((sum, dealer) => sum + Number(dealer.current_balance), 0);

  const dueTotalAmount = dealers
    .filter((dealer) => dealer.current_balance < 0)
    .reduce((sum, dealer) => sum + Math.abs(Number(dealer.current_balance)), 0);

  return (
    <div>
      <h5>Ws Dealer Closing Balance Report</h5>

      {/* Filters */}
      {/* <div className='filter-section'> */}
      <div className="filter-section my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-2">
        <Select
          label="Dealer Type"
          value={filters.dealerType}
          onChange={(e) => handleFilterChange("dealerType", e.target.value)}
          options={[
            { label: "Regular", value: "Regular" },
            { label: "Irregular", value: "Irregular" },
            { label: "Others", value: "Others" },
          ]}
        />
        <div className="z-10">
          <label className="form-label">Zone</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={zones}
            value={zones.find((z) => z.value === filters.zoneId)}
            onChange={(option) => handleFilterChange("zoneId", option.value)}
          />
        </div>
      </div>
      <div className="my-2 flex justify-end">
        <Link
          to={`/_print/ws-del-c-balance-print${
            filters.dealerType || filters.zoneId
              ? `?dealerType=${filters.dealerType}&zoneId=${filters.zoneId}`
              : ""
          }`}
        >
          <Button
            text="Print Dealer Closing Balance"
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
            {dealers.length > 0 ? (
              dealers.map((dealer) => (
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
                  {/* <td className='border border-gray-300 p-2'>
                    {dealer.zoneId}
                  </td> */}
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
          </tfoot>
        </table>
      )}
    </div>
  );
};

export default WsDealerClosingBalance;
