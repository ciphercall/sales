import React, { useState, useEffect, useMemo } from "react";
import { toast } from "react-toastify";
import Select from "@/components/ui/Select";
import ReactSelect from "react-select";
import DealerClosingBalanceService from "@/services/DealerClosingBalanceService";
import ZoneService from "@/services/ZoneService";
import DealerService from "@/services/DealerService";
import Button from "@/components/ui/Button";
import { Link } from "react-router-dom";
// Redux...Auto Sidebar Collapsed
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

const ChicksDealerClosingBalance = () => {
  // Auto Sidebar Collapsed
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const dealerTypeOptions = [
    { label: "Regular", value: "Regular" },
    { label: "Irregular", value: "Irregular" },
    { label: "Others", value: "Others" },
  ];

  const [dealers, setDealers] = useState([]);
  const [zones, setZones] = useState([]);
  const [zone, setZone] = useState(null);
  const [dealerOptions, setDealerOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    dealerId: "",
    dealerType: "",
    zoneId: "",
  });
  //
  const [balanceView, setBalanceView] = useState("");
  // "" = all, "zero" | "positive" | "negative"

  const toNumber = (v) => {
    const n = Number(String(v ?? 0).replace(/,/g, ""));
    return Number.isFinite(n) ? n : 0;
  };

  const handleBalanceToggle = (mode) => {
    setBalanceView((prev) => (prev === mode ? "" : mode));
  };

  async function getSupplements() {
    try {
      const zoneData = await new ZoneService().getAll();
      const delData = await new DealerService().getFeedDealList();
      const zns = zoneData?.map((zno) => ({
        label: zno?.zoneName,
        value: zno?.id,
      }));
      const dls = delData?.map((dl) => ({
        label: `${dl?.tradeName} (${dl?.dealerCode})`,
        value: dl?.id,
      }));

      setZones(zns);
      setDealerOptions(dls);
    } catch (err) {
      toast.error("Failed to load Zones!");
      console.error(err);
    }
  }

  useEffect(() => {
    getSupplements();
  }, []);
  // --------------------------------------Auto Sidebar Collapsed--------------------------------------------
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  useEffect(() => {
    const fetchDealerClosingBalance = async () => {
      setLoading(true);
      try {
        const service = new DealerClosingBalanceService();
        const data = await service.getChicksDealerClosingBalanceReport(filters);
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
  const filteredDealers = useMemo(() => {
    if (!balanceView) return dealers;

    return (dealers || []).filter((d) => {
      const bal = toNumber(d.chicksCurrentBalance);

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
  //   .filter((dealer) => dealer.chicksCurrentBalance > 0)
  //   .reduce((sum, dealer) => sum + Number(dealer.chicksCurrentBalance), 0);

  // const dueTotalAmount = dealers
  //   .filter((dealer) => dealer.chicksCurrentBalance < 0)
  //   .reduce(
  //     (sum, dealer) => sum + Math.abs(Number(dealer.chicksCurrentBalance)),
  //     0,
  //   );

  const totalAmount = filteredDealers
    .filter((dealer) => toNumber(dealer.chicksCurrentBalance) > 0)
    .reduce((sum, dealer) => sum + toNumber(dealer.chicksCurrentBalance), 0);

  const dueTotalAmount = filteredDealers
    .filter((dealer) => toNumber(dealer.chicksCurrentBalance) < 0)
    .reduce(
      (sum, dealer) => sum + Math.abs(toNumber(dealer.chicksCurrentBalance)),
      0,
    );
  const netTotalAmount = filteredDealers.reduce(
    (sum, dealer) => sum + toNumber(dealer.chicksCurrentBalance),
    0,
  );

  return (
    <div>
      <h5>Chicks Dealer Closing Balance Report</h5>

      {/* Filters */}
      {/* <div className='filter-section'> */}
      <div className="filter-section my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-3">
        <div className="z-10">
          <label className="form-label">Dealer</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={dealerOptions}
            value={
              dealerOptions.find((d) => d.value === filters.dealerId) || null
            }
            onChange={(option) =>
              handleFilterChange("dealerId", option?.value ?? "")
            }
            isClearable={true}
          />
        </div>
        {/* <Select
          label="Dealer Type"
          value={filters.dealerType}
          onChange={(e) => handleFilterChange("dealerType", e.target.value)}
          options={[
            { label: "Regular", value: "Regular" },
            { label: "Irregular", value: "Irregular" },
            { label: "Others", value: "Others" },
          ]}
        /> */}
        <div className="z-10">
          <label className="form-label">Dealer Type</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={dealerTypeOptions}
            value={
              dealerTypeOptions.find((o) => o.value === filters.dealerType) ||
              null
            }
            onChange={(opt) =>
              handleFilterChange("dealerType", opt?.value ?? "")
            }
            isClearable
            placeholder="Select Option"
          />
        </div>
        <div className="z-10">
          <label className="form-label">Zone</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={zones}
            value={zones.find((z) => z.value === filters.zoneId) || null}
            onChange={(option) =>
              handleFilterChange("zoneId", option?.value ?? "")
            }
            isClearable
          />
        </div>
      </div>
      <div className="my-2 flex justify-end">
        <Link
          // to={`/_print/ch-del-c-balance-print?dealerId=${filters.dealerId || ""}&dealerType=${filters.dealerType || ""}&zoneId=${filters.zoneId || ""}`}
          to={`/_print/ch-del-c-balance-print?dealerId=${filters.dealerId || ""}&dealerType=${filters.dealerType || ""}&zoneId=${filters.zoneId || ""}&balanceView=${balanceView || ""}`}
        >
          <Button
            text="Print Dealer Closing Balance"
            icon="heroicons:printer"
            className="btn-sm bg-success-500"
            textColor="text-black"
          />
        </Link>
      </div>
      <div className="my-3 flex flex-wrap items-center gap-6">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={balanceView === "zero"}
            onChange={() => handleBalanceToggle("zero")}
          />
          <span>Zero</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={balanceView === "positive"}
            onChange={() => handleBalanceToggle("positive")}
          />
          <span>Plus</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={balanceView === "negative"}
            onChange={() => handleBalanceToggle("negative")}
          />
          <span>Minus</span>
        </label>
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
                    {dealer.chicksCurrentBalance}
                  </td>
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
  );
};

export default ChicksDealerClosingBalance;
