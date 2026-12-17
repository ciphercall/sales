import React, { useState, useEffect, useMemo } from "react";
import { toast } from "react-toastify";
import Select from "@/components/ui/Select";
import ReactSelect from "react-select";
import DealerClosingBalanceService from "@/services/DealerClosingBalanceService";
import ZoneService from "@/services/ZoneService";
import Button from "@/components/ui/Button";
import { Link } from "react-router-dom";
// Redux...Auto Sidebar Collapsed
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import DealerService from "@/services/DealerService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";

const BIRD_OPTION_ALL = { value: "all", label: "All", order: 1 };
const BIRD_OPTION_LIVE = { value: 2, label: "Live Bird", order: 2 };
const BIRD_OPTION_CULL = { value: 3, label: "Cull Bird", order: 3 };

const PermissionOptionRegister = ({ option, setOptions }) => {
  useEffect(() => {
    setOptions((prev) => {
      const exists = prev.some((item) => item.value === option.value);

      if (exists) return prev;

      return [...prev, option].sort((a, b) => a.order - b.order);
    });

    return () => {
      setOptions((prev) => prev.filter((item) => item.value !== option.value));
    };
  }, [option, setOptions]);

  return null;
};
const LbDealerClosingBalance = () => {
  // Auto Sidebar Collapsed
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const [birdCategoryOptions, setBirdCategoryOptions] = useState([]);
  const [categoryOpt, setCategoryOpt] = useState(null);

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

  async function getSupplements(selectedCategoryId = "all") {
    try {
      const sendCategoryId =
        selectedCategoryId && selectedCategoryId !== "all"
          ? selectedCategoryId
          : "";

      const zoneData = await new ZoneService().getAll();

      const delData = await new DealerService().getLiveBirdDealList(
        sendCategoryId,
      );

      const zns = zoneData?.map((zno) => ({
        label: zno?.zoneName,
        value: zno?.id,
      }));

      const dls = delData?.map((dl) => ({
        label: `${dl?.tradeName} (${dl?.dealerCode})`,
        value: dl?.id,
        dealerGroup: dl?.dealerGroup,
      }));

      setZones(zns || []);
      setDealerOptions(dls || []);
    } catch (err) {
      toast.error("Failed to load Zones!");
      console.error(err);
    }
  }

  useEffect(() => {
    if (!birdCategoryOptions.length) {
      setCategoryOpt(null);
      setDealerOptions([]);
      setFilters((prev) => ({
        ...prev,
        dealerId: "",
      }));
      return;
    }

    const selectedExists = birdCategoryOptions.some(
      (item) => item.value === categoryOpt?.value,
    );

    if (!selectedExists) {
      setCategoryOpt(birdCategoryOptions[0]);
    }
  }, [birdCategoryOptions, categoryOpt?.value]);

  useEffect(() => {
    if (!categoryOpt) return;

    getSupplements(categoryOpt?.value);

    setFilters((prev) => ({
      ...prev,
      dealerId: "",
    }));
  }, [categoryOpt?.value]);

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
      if (!categoryOpt) {
        setDealers([]);
        return;
      }

      setLoading(true);

      try {
        const service = new DealerClosingBalanceService();

        const reportFilters = {
          ...filters,
          categoryId:
            categoryOpt?.value && categoryOpt?.value !== "all"
              ? categoryOpt?.value
              : "",
        };

        const data =
          await service.getLbDealerClosingBalanceReport(reportFilters);

        setDealers(data);
      } catch (err) {
        toast.error("Error fetching dealer closing balance data.");
      } finally {
        setLoading(false);
      }
    };

    fetchDealerClosingBalance();
  }, [filters, categoryOpt?.value]);

  //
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
  return (
    <div>
      {/* Permission wise dropdown option register */}
      <Renderer permissions={[permissions.liveBirdDelClosingBalance.all]}>
        <PermissionOptionRegister
          option={BIRD_OPTION_ALL}
          setOptions={setBirdCategoryOptions}
        />
      </Renderer>

      <Renderer permissions={[permissions.liveBirdDelClosingBalance.live]}>
        <PermissionOptionRegister
          option={BIRD_OPTION_LIVE}
          setOptions={setBirdCategoryOptions}
        />
      </Renderer>

      <Renderer permissions={[permissions.liveBirdDelClosingBalance.cull]}>
        <PermissionOptionRegister
          option={BIRD_OPTION_CULL}
          setOptions={setBirdCategoryOptions}
        />
      </Renderer>
      <h5>Live & Cull Bird Dealer Closing Balance Report</h5>
      {/* Filters */}
      {/* <div className='filter-section'> */}
      <div className="filter-section my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-4">
        <div className="z-10">
          <label className="form-label">Bird Type</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            value={categoryOpt}
            options={birdCategoryOptions}
            onChange={(selected) =>
              setCategoryOpt(selected || birdCategoryOptions[0] || null)
            }
            placeholder="Select Bird Type"
            isDisabled={!birdCategoryOptions.length}
          />

          {!birdCategoryOptions.length && (
            <p className="mt-1 text-xs text-red-500">
              You do not have permission for this report.
            </p>
          )}
        </div>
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
          // to={`/_print/lb-del-c-balance-print?dealerId=${filters.dealerId || ""}&dealerType=${filters.dealerType || ""}&zoneId=${filters.zoneId || ""}&balanceView=${balanceView || ""}`}
          to={`/_print/lb-del-c-balance-print?dealerId=${
            filters.dealerId || ""
          }&dealerType=${filters.dealerType || ""}&zoneId=${
            filters.zoneId || ""
          }&balanceView=${balanceView || ""}&categoryId=${
            categoryOpt?.value === "all" ? "" : categoryOpt?.value || ""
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

export default LbDealerClosingBalance;
